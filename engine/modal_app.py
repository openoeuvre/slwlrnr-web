"""SLWLRNR Create — the engine on Modal (production).

Two pieces:

  Engine   a GPU class. Loads SDXL + IP-Adapter once per container and runs
           blends. Shuts down after SCALEDOWN_SECONDS idle, so you pay only
           while it works (the first blend after a quiet spell waits for a
           cold start).
  api      a small CPU web app with the same contract as the local server
           (service.py). POST /jobs spawns an Engine call and returns its id
           at once; GET /jobs/{id} checks for the result. No request is ever
           held open for the length of a blend.

Privacy: uploads and results never travel as function arguments or return
values — Modal keeps those for up to 7 days. They go through a Modal Dict
(`slwlrnr-jobs`) instead: the upload is deleted the moment the GPU picks it
up, the result the moment the site collects it, and `sweep` removes anything
left behind (e.g. an abandoned page) after JOB_TTL_SECONDS.

One-time setup (from this directory):

    modal secret create slwlrnr-engine SLWLRNR_ENGINE_KEY=<long random string>
    modal run modal_app.py::download_weights     # ~7 GB into a Modal Volume
    modal deploy modal_app.py

The deploy prints the api URL. Put it in Vercel as INFERENCE_URL, and the same
key as INFERENCE_KEY. See docs/ENGINE.md.

Settings read at deploy time (environment variables on your Mac):
    SLWLRNR_MODAL_APP      app name (default slwlrnr-engine; use
                           slwlrnr-engine-dev for experiments)
    SLWLRNR_GPU            GPU type (default A10G)
    SLWLRNR_MAX_GPUS       most GPU containers at once (default 2) — a cost cap
    SLWLRNR_SCALEDOWN      idle seconds before a GPU shuts down (default 300)
"""
from __future__ import annotations

import os
import re
import time
import uuid

import modal

APP_NAME = os.environ.get("SLWLRNR_MODAL_APP", "slwlrnr-engine")
GPU = os.environ.get("SLWLRNR_GPU", "A10G")
MAX_GPUS = int(os.environ.get("SLWLRNR_MAX_GPUS", "2"))
SCALEDOWN_SECONDS = int(os.environ.get("SLWLRNR_SCALEDOWN", "300"))
JOB_TTL_SECONDS = 60 * 60  # nothing in the job store outlives an hour

app = modal.App(APP_NAME)

# Model weights live in a Volume, downloaded once, not on every cold start.
weights = modal.Volume.from_name("slwlrnr-weights", create_if_missing=True)
WEIGHTS_DIR = "/weights"
secret = modal.Secret.from_name("slwlrnr-engine")

# Short-lived job store. Keys: in:<job> (upload), out:<job> (result),
# call:<job> (the GPU call's id). Each value carries a timestamp "t".
jobs = modal.Dict.from_name("slwlrnr-jobs", create_if_missing=True)

# Same library versions as the tested local setup.
gpu_image = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install(
        "torch==2.13.0",
        "diffusers==0.40.0",
        "transformers==5.15.1",
        "accelerate==1.14.0",
        "safetensors==0.8.0",
        "huggingface_hub==1.28.0",
        "Pillow==12.3.0",
    )
    .env(
        {
            "SLWLRNR_DEVICE": "cuda",
            "HF_HOME": f"{WEIGHTS_DIR}/hf",
            "HF_HUB_DISABLE_TELEMETRY": "1",
        }
    )
    .add_local_python_source("slwlrnr_blend", "service")
)

web_image = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install("fastapi[standard]==0.141.1", "python-multipart==0.0.32", "Pillow==12.3.0")
    .add_local_python_source("slwlrnr_blend", "service")
)


@app.function(image=gpu_image, volumes={WEIGHTS_DIR: weights}, timeout=3600)
def download_weights():
    """Fetch the SDXL base (fp16) and IP-Adapter files into the Volume.
    Runs on a CPU container. Safe to re-run: existing files are skipped."""
    from diffusers import StableDiffusionXLPipeline
    from huggingface_hub import snapshot_download

    from slwlrnr_blend import MODEL

    print(f"[weights] {MODEL.base_model} (fp16) …")
    StableDiffusionXLPipeline.download(MODEL.base_model, variant="fp16", use_safetensors=True)
    print(f"[weights] {MODEL.ip_adapter_repo} …")
    snapshot_download(
        MODEL.ip_adapter_repo,
        allow_patterns=[
            f"{MODEL.ip_adapter_subfolder}/{MODEL.ip_adapter_weight}",
            f"{MODEL.image_encoder_subfolder}/*",
        ],
    )
    from slwlrnr_blend.moderation import MODEL_ID as MOD_ID
    from transformers import CLIPModel, CLIPProcessor

    print(f"[weights] {MOD_ID} (content check) …")
    CLIPModel.from_pretrained(MOD_ID)
    CLIPProcessor.from_pretrained(MOD_ID)
    weights.commit()
    print("[weights] done")


@app.cls(
    image=gpu_image,
    gpu=GPU,
    volumes={WEIGHTS_DIR: weights},
    timeout=600,                      # one blend, worst case
    scaledown_window=SCALEDOWN_SECONDS,
    max_containers=MAX_GPUS,          # extra jobs queue rather than add GPUs
)
class Engine:
    @modal.enter()
    def load(self):
        from slwlrnr_blend import MODEL, LocalDiffusersProvider
        from slwlrnr_blend.moderation import Moderator

        self.moderator = Moderator(MODEL.device)
        self.provider = LocalDiffusersProvider()

    @modal.method()
    def blend(self, job: str) -> dict:
        """Takes only a job id. The upload is read from the job store and
        deleted in the same step; the result goes back into the store. What
        this returns (and Modal retains) is a one-word status."""
        from service import run_blend

        entry = _take(f"in:{job}")
        if entry is None:
            return {"status": "missing"}
        result = run_blend(self.provider, entry["payload"], self.moderator)
        del entry
        jobs[f"out:{job}"] = {"t": time.time(), "result": result}
        return {"status": "stored"}


_JOB_ID = re.compile(r"^j-[0-9a-f]{32}$")


def _take(key: str):
    """Read and delete one entry; None if it isn't there."""
    value = jobs.get(key)
    if value is not None:
        try:
            jobs.pop(key)
        except KeyError:
            pass
    return value


def _forget(job: str) -> None:
    for k in (f"in:{job}", f"out:{job}", f"call:{job}"):
        _take(k)


@app.function(image=web_image, schedule=modal.Period(minutes=15))
def sweep():
    """Delete anything in the job store older than JOB_TTL_SECONDS —
    uploads and results from abandoned or failed jobs."""
    cutoff = time.time() - JOB_TTL_SECONDS
    stale = [k for k, v in jobs.items() if isinstance(v, dict) and v.get("t", 0) < cutoff]
    for k in stale:
        _take(k)
    if stale:
        print(f"[sweep] removed {len(stale)} stale entries")


@app.function(image=web_image, secrets=[secret], scaledown_window=120)
@modal.concurrent(max_inputs=50)
@modal.asgi_app()
def api():
    from service import build_app

    engine = Engine()

    def submit(payload: dict) -> str:
        job = "j-" + uuid.uuid4().hex
        now = time.time()
        jobs[f"in:{job}"] = {"t": now, "payload": payload}
        call = engine.blend.spawn(job)
        jobs[f"call:{job}"] = {"t": now, "id": call.object_id}
        return job

    def poll(job: str):
        if not _JOB_ID.match(job):
            return ("expired", None)
        ref = jobs.get(f"call:{job}")
        if ref is None:
            return ("expired", None)
        try:
            modal.FunctionCall.from_id(ref["id"]).get(timeout=0)
        except TimeoutError:
            return ("pending", None)
        except modal.exception.OutputExpiredError:
            return ("expired", None)
        except Exception as e:  # noqa: BLE001 — the blend itself failed
            print(f"[engine] job {job} failed: {e!r}")
            _forget(job)
            return ("error", "The engine hit an error. Please try again.")
        out = _take(f"out:{job}")  # collected once, then gone
        _forget(job)
        if out is None:
            return ("expired", None)
        return ("done", out["result"])

    return build_app(
        submit=submit,
        poll=poll,
        key=os.environ["SLWLRNR_ENGINE_KEY"],
        backend=f"modal ({GPU})",
    )
