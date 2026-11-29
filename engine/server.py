"""SLWLRNR Create — the engine, running locally (Apple Silicon / MPS).

Same HTTP contract as production (see service.py); only where the work runs
differs. Run from this directory:

    source .venv/bin/activate
    python -m uvicorn server:app --port 8010

The port opens straight away; the model loads in the background. /health
shows `"ready": false` until it's loaded, and jobs submitted before then just
wait their turn.

Blends run one at a time in a worker thread, so /systems and /health keep
answering while a blend is in progress. Jobs live only in memory and are
dropped as soon as their result is collected.
"""
from __future__ import annotations

import os
import threading
import uuid
from concurrent.futures import Future, ThreadPoolExecutor

# Default to Apple Silicon before the engine reads its config.
os.environ.setdefault("SLWLRNR_DEVICE", "mps")

from service import build_app, run_blend  # noqa: E402

_provider = None
_moderator = None
_ready = threading.Event()
_load_error: list[str] = []


def _load() -> None:
    global _provider, _moderator
    try:
        from slwlrnr_blend import MODEL, LocalDiffusersProvider
        from slwlrnr_blend.moderation import Moderator

        print(f"[engine] loading pipeline on device={MODEL.device} …")
        _moderator = Moderator(MODEL.device)
        _provider = LocalDiffusersProvider()
        print("[engine] provider ready")
    except Exception as e:  # noqa: BLE001
        _load_error.append(str(e))
        print(f"[engine] FAILED to load: {e}")
    finally:
        _ready.set()


threading.Thread(target=_load, daemon=True).start()

# One worker: the GPU does one blend at a time anyway.
_pool = ThreadPoolExecutor(max_workers=1)
_jobs: dict[str, Future] = {}
_MAX_KEPT = 200  # finished jobs kept in memory for polling


def _work(payload: dict) -> dict:
    _ready.wait()
    if _provider is None:
        raise RuntimeError(f"Engine failed to load: {_load_error[0] if _load_error else 'unknown'}")
    return run_blend(_provider, payload, _moderator)


def submit(payload: dict) -> str:
    if len(_jobs) > _MAX_KEPT:
        for k in [k for k, f in _jobs.items() if f.done()][: len(_jobs) - _MAX_KEPT]:
            _jobs.pop(k, None)
    job_id = "local-" + uuid.uuid4().hex
    _jobs[job_id] = _pool.submit(_work, payload)
    return job_id


def poll(job_id: str):
    f = _jobs.get(job_id)
    if f is None:
        return ("expired", None)
    if not f.done():
        return ("pending", None)
    _jobs.pop(job_id, None)  # collected once, then gone — nothing is kept
    exc = f.exception()
    if exc is not None:
        print(f"[engine] job {job_id} failed: {exc}")
        return ("error", "The engine hit an error. Check its terminal.")
    return ("done", f.result())


app = build_app(
    submit=submit,
    poll=poll,
    key=os.getenv("SLWLRNR_ENGINE_KEY"),
    backend=f"local ({os.environ['SLWLRNR_DEVICE']})",
    is_ready=lambda: _provider is not None,
    cors_origins=["http://localhost:3000"],
)
