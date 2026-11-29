# Create engine — guide for working in `engine/`

The Python engine behind Create: it blends 2–3 uploaded images through a
**natural system** using SDXL + IP-Adapter. The website never runs it
directly. It talks to the engine over HTTP, so the engine can change and
deploy on its own.

Moved here from `SLWLRNR Local/slwlrnr-create/inference` (now an archive).
Product decisions and naming are in `../docs/` and the root `CLAUDE.md`.

## Layout

```
engine/
├── slwlrnr_blend/   the engine library: pipeline, natural systems, tier rules
├── service.py       THE CONTRACT — the HTTP API both deployments serve
├── server.py        local deployment (your Mac, MPS)
├── modal_app.py     production deployment (Modal, CUDA GPU)
├── docs/SYSTEMS.md  the ten systems and how to tune/add them
└── notebooks/       Colab notebook for quick GPU experiments
```

## The contract (service.py)

`/health`, `/systems`, `POST /jobs`, `GET /jobs/{id}`, with bearer-key auth.
The site depends on exactly this. If you change it, change
`src/lib/create/inference.ts` and `src/app/api/create/` in the same commit.
Prefer adding optional fields over changing existing ones.

## Rules

- **Natural systems live only in `slwlrnr_blend/systems.py`.** The site
  fetches display metadata from `/systems`. Prompts never leave Python.
- **Tier rules are enforced twice**: in the site (`src/app/api/create/route.ts`)
  and here (`slwlrnr_blend/_shared.py`). Change both together.
- **The tier comes from the site, never from the user.** The engine trusts
  the `tier` field only because the bearer key proves the site sent it.
- **`service.py` must not import torch or FastAPI at module level.** The Modal
  GPU image has no FastAPI, and the web image has no torch.
- **Content rules** live in `slwlrnr_blend/moderation.py`: no nudity
  (uploads + results), no photographs of people (uploads). Decided with
  Michael; don't loosen them without asking.
- **No retention.** Images never go into Modal function arguments or return
  values (kept 7 days). They go through the `slwlrnr-jobs` Dict and are
  deleted on pickup or collection. Keep it that way.
- **Library versions** are pinned in `modal_app.py`. Keep `requirements.txt`
  (local) in step.

## Run locally

```bash
cd ~/Documents/slwlrnr-web/engine
source .venv/bin/activate
python -m uvicorn server:app --port 8010
```

The port opens immediately. `curl localhost:8010/health` shows
`"ready": true` once the model has loaded. The site's `.env.local` has
`INFERENCE_URL=http://127.0.0.1:8010`.

## Deploy

See `../docs/ENGINE.md`. For experiments, deploy under another name so
production is untouched:

```bash
SLWLRNR_MODAL_APP=slwlrnr-engine-dev modal deploy modal_app.py
```

## Known gotchas

- `ModuleNotFoundError: diffusers` means a global `uvicorn` shadowed the venv.
  Use `python -m uvicorn` and `python -m pip`.
- `Could not import module "server"` means uvicorn was run outside `engine/`.
- `ip_adapter_image must have same length as the number of IP Adapters`:
  multiple images for one adapter must be nested, `ip_adapter_image=[images]`.
- Port 8000 is taken on Michael's Mac; Create uses **8010**.
