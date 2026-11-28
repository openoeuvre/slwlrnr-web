"""The core blend pipeline (local diffusers).

Given 2-3 uploaded images, this fuses them in concept-space with an
IP-Adapter (so the sources genuinely blend rather than ghosting on top of
each other), steered by a natural-systems style layer, and returns one or
more abstractions. Optionally hands off to the upscaler for a high-res pass.

Runs on:
  - CUDA GPU (fastest)
  - Apple Silicon via MPS (set SLWLRNR_DEVICE=mps) — workable on an M-series
    Mac, slower than CUDA but no cloud needed
  - CPU (technically; minutes per image — for testing only)

This is a library to run on whatever device you point it at; it is not meant
to run in a CPU-only sandbox at interactive speed.
"""
from __future__ import annotations

import random
from typing import Optional

from . import _shared
from .config import MODEL, ModelConfig
from .types import BlendRequest, BlendResult
from .upscale import Upscaler


class LocalDiffusersProvider:
    """Reference blend provider running diffusers on an attached device.

    Heavy models load once at construction and are reused across requests,
    so instantiate per-worker, not per-request.
    """

    def __init__(
        self,
        config: ModelConfig = MODEL,
        upscaler: Optional[Upscaler] = None,
        _eager: bool = True,
    ):
        self.config = config
        self._upscaler = upscaler
        self.pipe = None
        self._torch = None
        if _eager:
            self._load()

    # ---- model loading -------------------------------------------------

    def _dtype(self):
        import torch
        # fp16 on GPU-like backends, fp32 on CPU.
        if self.config.device.startswith("cuda") or self.config.device == "mps":
            return torch.float16
        return torch.float32

    def _load(self) -> None:
        # Local imports so importing this module doesn't require torch in the
        # web tier (which only needs the types + registry).
        import torch
        from diffusers import DPMSolverMultistepScheduler, StableDiffusionXLPipeline

        dtype = self._dtype()
        pipe = StableDiffusionXLPipeline.from_pretrained(
            self.config.base_model,
            torch_dtype=dtype,
            use_safetensors=True,
            variant="fp16" if dtype == torch.float16 else None,
        )
        pipe.scheduler = DPMSolverMultistepScheduler.from_config(
            pipe.scheduler.config, use_karras_sigmas=True
        )
        # Loading the IP-Adapter with an image_encoder_folder also wires up
        # the CLIP image encoder we need for embedding the uploads.
        pipe.load_ip_adapter(
            self.config.ip_adapter_repo,
            subfolder=self.config.ip_adapter_subfolder,
            weight_name=self.config.ip_adapter_weight,
            image_encoder_folder=self.config.image_encoder_subfolder,
        )
        pipe = pipe.to(self.config.device)
        pipe.set_progress_bar_config(disable=True)
        self._torch = torch
        self.pipe = pipe

    # ---- public API ----------------------------------------------------

    def blend(self, request: BlendRequest) -> BlendResult:
        if self.pipe is None:
            self._load()

        _shared.validate_sources(request.sources)
        system = _shared.resolve_system(request)
        num_images = _shared.resolve_num_images(request)
        seed = request.seed if request.seed is not None else random.randint(0, 2**31 - 1)

        prompt = _shared.build_prompt(system, request.prompt)
        negative = system.full_negative()

        generator = self._torch.Generator(device=self.config.device).manual_seed(seed)
        self.pipe.set_ip_adapter_scale(system.ip_scale)

        images = [s.image for s in request.sources]
        weights = _shared.normalize_weights([s.weight for s in request.sources])
        ip_embeds = self._weighted_ip_embeds(images, weights, num_images)

        call_kwargs = dict(
            prompt=prompt,
            negative_prompt=negative,
            num_inference_steps=system.steps,
            guidance_scale=system.guidance,
            width=self.config.width,
            height=self.config.height,
            num_images_per_prompt=num_images,
            generator=generator,
        )
        if ip_embeds is not None:
            call_kwargs["ip_adapter_image_embeds"] = ip_embeds
        else:
            # Fallback: hand all images to the single loaded IP-Adapter for it
            # to fuse. Recent diffusers reads a flat list as one-image-per-
            # adapter, so we nest: [images] means "these images -> one adapter".
            call_kwargs["ip_adapter_image"] = [images]

        out = self.pipe(**call_kwargs).images

        upscaled = False
        if _shared.can_upscale(request):
            out = [self._upscale(img) for img in out]
            upscaled = True

        return BlendResult(
            images=out,
            system=system.key,
            seed=seed,
            prompt_used=prompt,
            upscaled=upscaled,
            meta={
                "weights": weights,
                "ip_scale": system.ip_scale,
                "steps": system.steps,
                "guidance": system.guidance,
                "tier": request.tier.value,
                "backend": "local",
                "device": self.config.device,
            },
        )

    # ---- internals -----------------------------------------------------

    def _weighted_ip_embeds(self, images, weights, num_images):
        """Blend the source images at the embedding level with per-image
        weights. Returns a list (one tensor per loaded IP-Adapter) for the
        pipeline's `ip_adapter_image_embeds` argument, or None to signal the
        caller should fall back to plain equal-weight image averaging.

        Each image is encoded on its own, then weighted-summed. Because every
        per-image embedding has an identical shape, the weighted sum is
        well-defined without depending on diffusers' internal tensor layout,
        which makes this robust across versions. If the embedding API differs
        in your installed version, we return None and let the pipeline average
        the images the built-in way.
        """
        try:
            torch = self._torch
            per_image = []
            for img in images:
                e = self.pipe.prepare_ip_adapter_image_embeds(
                    ip_adapter_image=img,
                    ip_adapter_image_embeds=None,
                    device=torch.device(self.config.device),
                    num_images_per_prompt=num_images,
                    do_classifier_free_guidance=True,
                )
                per_image.append(e[0])  # single adapter loaded -> one entry

            blended = per_image[0] * float(weights[0])
            for tensor, w in zip(per_image[1:], weights[1:]):
                blended = blended + tensor * float(w)
            return [blended]
        except Exception as exc:  # noqa: BLE001 - intentional graceful fallback
            print(f"[blend] weighted embed path unavailable ({exc}); "
                  f"falling back to equal-weight averaging.")
            return None

    def _upscale(self, image):
        if self._upscaler is None:
            self._upscaler = Upscaler(self.config)
        return self._upscaler.upscale(image)
