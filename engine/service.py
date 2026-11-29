"""The engine's HTTP contract — shared by the local server and Modal.

The website talks to the engine through exactly these endpoints, wherever the
engine runs. Locally (server.py) jobs run in a background thread on your Mac;
on Modal (modal_app.py) each job is a GPU function call. Only `submit` and
`poll` differ — everything the site sees is defined here.

    GET  /health            -> {"status": "ok", "ready": bool, "backend": ...}
    GET  /systems           -> the catalogue (display metadata only)
    POST /jobs              -> multipart images + fields -> 202 {"id": ...}
    GET  /jobs/{id}         -> 202 {"status": "pending"}
                               200 {"status": "done", "images": [...], ...}
                               422 {"status": "error", "error": "..."}  (bad input)
                               500 {"status": "error", "error": "..."}  (engine failure)
                               404 {"status": "expired"}                (unknown/expired id)

Auth: every endpoint except /health requires `Authorization: Bearer <key>`
when SLWLRNR_ENGINE_KEY is set. On Modal it is always set (from the
`slwlrnr-engine` secret), so the GPU can't be used by anyone but the site.
Locally it can be left unset.

Keep this module free of torch and FastAPI at import time: the GPU image has
no FastAPI and the web image has no torch.
"""
# No `from __future__ import annotations` here: FastAPI reads the endpoint
# annotations at runtime, and UploadFile is imported inside build_app(), so
# string annotations can't be resolved ("TypeAdapter ... is not fully defined").

import base64
import hmac
import io
from typing import Callable, Optional

# Inputs are downscaled in the browser; these are backstops.
MAX_UPLOAD_BYTES = 12 * 1024 * 1024  # per image
MAX_SOURCE_PX = 2048                 # IP-Adapter sees 224 px anyway
LOWRES_PX = 640
JPEG_QUALITY = 95

# poll() returns one of:
#   ("pending", None) | ("done", result_dict) | ("error", message) | ("expired", None)
PollResult = tuple[str, Optional[object]]


# ---------------------------------------------------------------- the work

def run_blend(provider, payload: dict, moderator=None) -> dict:
    """Run one blend. Called on the GPU (Modal) or in the local worker thread.

    Returns a JSON-safe dict. Bad input comes back as {"error": "..."} rather
    than raising, so it reaches the user as a message instead of a crash.

    With a moderator, uploads are checked before any GPU time is spent on the
    blend, and results are checked before they're returned. A blocked result
    is discarded, never sent.
    """
    from PIL import Image

    from slwlrnr_blend import BlendRequest, SourceImage, Tier
    from slwlrnr_blend.moderation import message

    sources = []
    for i, data in enumerate(payload.get("images", [])):
        try:
            img = Image.open(io.BytesIO(data))
            img.load()
        except Exception:  # noqa: BLE001
            return {"error": f"Image {i + 1} couldn't be read. Try a JPEG or PNG."}
        img = _fit(img.convert("RGB"), MAX_SOURCE_PX)
        if moderator is not None:
            v = moderator.check(img, "upload")
            if v.blocked:
                return {"error": message("upload", v.rule), "blocked": v.rule}
        sources.append(SourceImage(img))

    req = BlendRequest(
        sources=sources,
        system=payload.get("system") or "signature",
        tier=Tier.PREMIUM if payload.get("tier") == "premium" else Tier.FREE,
        num_images=int(payload.get("num_images") or 1),
        seed=payload.get("seed"),
        prompt=payload.get("extra_prompt"),
    )

    # The engine enforces tier rules itself (_shared.py), whatever was sent.
    try:
        result = provider.blend(req)
    except ValueError as e:
        return {"error": str(e)}

    if moderator is not None:
        for im in result.images:
            v = moderator.check(im, "result")
            if v.blocked:
                return {"error": message("result", v.rule), "blocked": v.rule}

    lowres = bool(payload.get("lowres", True))
    images = [_fit(im, LOWRES_PX) if lowres else im for im in result.images]

    return {
        "images": [_to_jpeg_data_uri(im) for im in images],
        "system": result.system,
        "seed": result.seed,
        "lowres": lowres,
        "meta": result.meta,
    }


def _fit(img, max_px: int):
    from PIL import Image

    w, h = img.size
    if max(w, h) <= max_px:
        return img
    s = max_px / max(w, h)
    return img.resize((round(w * s), round(h * s)), Image.LANCZOS)


def _to_jpeg_data_uri(img) -> str:
    # JPEG, not PNG: four 1024 px PNGs exceed Vercel's 4.5 MB response limit.
    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="JPEG", quality=JPEG_QUALITY, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


# ---------------------------------------------------------------- the API

def build_app(
    *,
    submit: Callable[[dict], str],
    poll: Callable[[str], PollResult],
    key: Optional[str],
    backend: str,
    is_ready: Callable[[], bool] = lambda: True,
    cors_origins: Optional[list[str]] = None,
):
    """The FastAPI app. Endpoints are plain `def`, so FastAPI runs them in a
    thread pool and a slow call never blocks the others."""
    from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
    from fastapi.responses import JSONResponse

    from slwlrnr_blend import MAX_SOURCES, MIN_SOURCES, get_system, list_systems
    from slwlrnr_blend.systems import SIGNATURE_KEY

    app = FastAPI(title="SLWLRNR Create — engine")

    if cors_origins:
        from fastapi.middleware.cors import CORSMiddleware

        app.add_middleware(
            CORSMiddleware, allow_origins=cors_origins, allow_methods=["*"], allow_headers=["*"]
        )

    def authorized(authorization: Optional[str] = Header(default=None)) -> None:
        if not key:
            return
        supplied = (authorization or "").removeprefix("Bearer ").strip()
        if not hmac.compare_digest(supplied.encode(), key.encode()):
            raise HTTPException(401, "Unauthorized.")

    import hashlib

    # A short one-way fingerprint of the key, so the site and engine can be
    # compared without either revealing the key itself.
    fingerprint = hashlib.sha256(key.encode()).hexdigest()[:8] if key else None

    @app.get("/health")
    def health():
        return {"status": "ok", "ready": is_ready(), "backend": backend, "key": fingerprint}

    @app.get("/systems", dependencies=[Depends(authorized)])
    def systems():
        sig = get_system(SIGNATURE_KEY)
        out = [{"key": sig.key, "name": sig.name, "description": sig.description, "premium": False}]
        for s in list_systems(include_signature=False):
            out.append({"key": s.key, "name": s.name, "description": s.description, "premium": True})
        return {"systems": out, "min_sources": MIN_SOURCES, "max_sources": MAX_SOURCES}

    @app.post("/jobs", status_code=202, dependencies=[Depends(authorized)])
    def create_job(
        images: list[UploadFile] = File(...),
        system: str = Form("signature"),
        tier: str = Form("free"),
        num_images: int = Form(1),
        seed: Optional[int] = Form(None),
        extra_prompt: Optional[str] = Form(None),
        lowres: bool = Form(True),
    ):
        if not (MIN_SOURCES <= len(images) <= MAX_SOURCES):
            raise HTTPException(422, f"Provide {MIN_SOURCES}–{MAX_SOURCES} images; got {len(images)}.")
        blobs = []
        for uf in images:
            data = uf.file.read(MAX_UPLOAD_BYTES + 1)
            if len(data) > MAX_UPLOAD_BYTES:
                raise HTTPException(413, "Each image must be under 12 MB.")
            blobs.append(data)
        job_id = submit(
            {
                "images": blobs,
                "system": system,
                "tier": "premium" if tier == "premium" else "free",
                "num_images": max(1, min(int(num_images), 4)),
                "seed": seed,
                "extra_prompt": (extra_prompt or "")[:200] or None,
                "lowres": lowres,
            }
        )
        return {"id": job_id}

    @app.get("/jobs/{job_id}", dependencies=[Depends(authorized)])
    def get_job(job_id: str):
        status, value = poll(job_id)
        if status == "pending":
            return JSONResponse({"status": "pending"}, status_code=202)
        if status == "expired":
            return JSONResponse({"status": "expired"}, status_code=404)
        if status == "error":
            return JSONResponse({"status": "error", "error": str(value)}, status_code=500)
        result = dict(value)  # type: ignore[arg-type]
        if "error" in result:
            return JSONResponse({"status": "error", "error": result["error"]}, status_code=422)
        return {"status": "done", **result}

    return app
