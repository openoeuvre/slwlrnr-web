"""Hosted-API blend providers.

These implement the same `BlendProvider.blend` interface as the local
diffusers pipeline, but run inference on a hosted GPU platform (fal.ai or
Replicate). That means:

  - You can test the full pipeline from a laptop with no local GPU.
  - It doubles as your MVP backend: start hosted (pay per image), self-host
    later when volume makes owning GPUs cheaper.

The natural-systems registry, prompt building, and tier gating are shared
with the local path via `_shared`, so the *look* and the rules stay
consistent across backends.

IMPORTANT — endpoints move fast. The model slugs and their exact input field
names change over time and differ between endpoints. Everything endpoint-
specific is centralized in the `*Config` dataclasses and the `arg_map` below
so you can point these at a current IP-Adapter / image-blend endpoint by
editing config, not code. Validate the slug and field names against the
provider's current docs before relying on this.

A note on weighting: most hosted IP-Adapter endpoints do a single global
reference strength, not true per-image weighting. So on the hosted path the
blend is effectively equal-weight (images are still all passed as reference).
For per-image weighted control, use the local pipeline. This is called out in
the result meta as `weighting="equal"`.
"""
from __future__ import annotations

import io
import os
from dataclasses import dataclass, field

from PIL import Image

from . import _shared
from .types import BlendRequest, BlendResult


# --------------------------------------------------------------------------
# image helpers
# --------------------------------------------------------------------------

def _pil_to_png_bytes(img: Image.Image) -> bytes:
    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="PNG")
    return buf.getvalue()


def _pil_to_data_uri(img: Image.Image) -> str:
    import base64
    b64 = base64.b64encode(_pil_to_png_bytes(img)).decode("ascii")
    return f"data:image/png;base64,{b64}"


def _download_image(url: str) -> Image.Image:
    import requests
    resp = requests.get(url, timeout=120)
    resp.raise_for_status()
    return Image.open(io.BytesIO(resp.content)).convert("RGB")


def _first_urls(obj) -> list[str]:
    """Pull image URLs out of the many shapes a hosted response can take:
    a plain string, a list of strings, or dicts with a 'url' key."""
    out: list[str] = []

    def walk(x):
        if x is None:
            return
        if isinstance(x, str) and x.startswith("http"):
            out.append(x)
        elif isinstance(x, dict):
            if isinstance(x.get("url"), str):
                out.append(x["url"])
            else:
                for v in x.values():
                    walk(v)
        elif isinstance(x, (list, tuple)):
            for v in x:
                walk(v)

    walk(obj)
    return out


# --------------------------------------------------------------------------
# fal.ai
# --------------------------------------------------------------------------

@dataclass
class FalConfig:
    # Point this at a current IP-Adapter / image-blend SDXL endpoint on fal.
    # Verify against https://fal.ai/models before relying on it.
    model: str = os.getenv("SLWLRNR_FAL_MODEL", "fal-ai/ip-adapter")
    # Map our canonical fields -> this endpoint's field names. Edit here if
    # the endpoint you choose names things differently.
    arg_map: dict = field(default_factory=lambda: {
        "prompt": "prompt",
        "negative_prompt": "negative_prompt",
        "num_images": "num_images",
        "seed": "seed",
        "guidance": "guidance_scale",
        "steps": "num_inference_steps",
        "ip_scale": "ip_adapter_scale",
        # The reference-images field. Many endpoints take a single image_url;
        # some take a list. We pass a list and fall back to the first image.
        "images": "image_url",
        "images_is_list": False,
    })


class FalBlendProvider:
    """Runs the blend on fal.ai. Requires FAL_KEY in the environment and
    `pip install fal-client`."""

    def __init__(self, config: FalConfig | None = None):
        self.config = config or FalConfig()
        if not os.getenv("FAL_KEY"):
            raise RuntimeError("Set FAL_KEY in your environment (fal.ai API key).")

    def blend(self, request: BlendRequest) -> BlendResult:
        import fal_client

        _shared.validate_sources(request.sources)
        system = _shared.resolve_system(request)
        num_images = _shared.resolve_num_images(request)
        prompt = _shared.build_prompt(system, request.prompt)
        m = self.config.arg_map

        image_uris = [_pil_to_data_uri(s.image) for s in request.sources]
        args = {
            m["prompt"]: prompt,
            m["negative_prompt"]: system.full_negative(),
            m["num_images"]: num_images,
            m["guidance"]: system.guidance,
            m["steps"]: system.steps,
            m["ip_scale"]: system.ip_scale,
        }
        if request.seed is not None:
            args[m["seed"]] = request.seed
        args[m["images"]] = image_uris if m["images_is_list"] else image_uris[0]

        result = fal_client.subscribe(self.config.model, arguments=args)
        urls = _first_urls(result)
        if not urls:
            raise RuntimeError(f"No images in fal response: {result!r}")
        images = [_download_image(u) for u in urls[:num_images]]

        return _result(images, system, request, prompt, backend="fal",
                       model=self.config.model, seed=request.seed)


# --------------------------------------------------------------------------
# Replicate
# --------------------------------------------------------------------------

@dataclass
class ReplicateConfig:
    # owner/model or owner/model:version. Point at a current IP-Adapter SDXL
    # model; verify against https://replicate.com/explore.
    model: str = os.getenv("SLWLRNR_REPLICATE_MODEL", "")
    arg_map: dict = field(default_factory=lambda: {
        "prompt": "prompt",
        "negative_prompt": "negative_prompt",
        "num_images": "num_outputs",
        "seed": "seed",
        "guidance": "guidance_scale",
        "steps": "num_inference_steps",
        "ip_scale": "ip_adapter_scale",
        "images": "image",       # primary reference-image field name
        "images_is_list": False,
    })


class ReplicateBlendProvider:
    """Runs the blend on Replicate. Requires REPLICATE_API_TOKEN and
    `pip install replicate`. Set SLWLRNR_REPLICATE_MODEL to a current
    IP-Adapter SDXL model reference."""

    def __init__(self, config: ReplicateConfig | None = None):
        self.config = config or ReplicateConfig()
        if not os.getenv("REPLICATE_API_TOKEN"):
            raise RuntimeError("Set REPLICATE_API_TOKEN in your environment.")
        if not self.config.model:
            raise RuntimeError(
                "Set SLWLRNR_REPLICATE_MODEL to an IP-Adapter SDXL model "
                "reference (owner/model:version)."
            )

    def blend(self, request: BlendRequest) -> BlendResult:
        import replicate

        _shared.validate_sources(request.sources)
        system = _shared.resolve_system(request)
        num_images = _shared.resolve_num_images(request)
        prompt = _shared.build_prompt(system, request.prompt)
        m = self.config.arg_map

        # Replicate accepts file-like objects for image inputs.
        files = [io.BytesIO(_pil_to_png_bytes(s.image)) for s in request.sources]
        payload = {
            m["prompt"]: prompt,
            m["negative_prompt"]: system.full_negative(),
            m["num_images"]: num_images,
            m["guidance"]: system.guidance,
            m["steps"]: system.steps,
            m["ip_scale"]: system.ip_scale,
        }
        if request.seed is not None:
            payload[m["seed"]] = request.seed
        payload[m["images"]] = files if m["images_is_list"] else files[0]

        output = replicate.run(self.config.model, input=payload)
        urls = _first_urls(output)
        if not urls:
            raise RuntimeError(f"No images in Replicate output: {output!r}")
        images = [_download_image(u) for u in urls[:num_images]]

        return _result(images, system, request, prompt, backend="replicate",
                       model=self.config.model, seed=request.seed)


# --------------------------------------------------------------------------
# shared result builder
# --------------------------------------------------------------------------

def _result(images, system, request, prompt, *, backend, model, seed) -> BlendResult:
    return BlendResult(
        images=images,
        system=system.key,
        seed=seed if seed is not None else -1,
        prompt_used=prompt,
        upscaled=False,  # hosted upscale would be a separate endpoint call
        meta={
            "backend": backend,
            "model": model,
            "ip_scale": system.ip_scale,
            "tier": request.tier.value,
            "weighting": "equal",  # hosted path does not do per-image weights
            "n": len(images),
        },
    )
