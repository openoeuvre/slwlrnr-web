# Create engine — running and deploying

The engine (`engine/`) is the Python service that makes blends. The website
talks to it over HTTP using the contract in `engine/service.py`:

```
browser ──► /api/create (Vercel) ──► POST /jobs  ─┐
browser ◄── /api/create/jobs/{id} ◄── GET /jobs/{id} ◄┘   engine (Mac or Modal)
```

A blend is a **job**. The site starts one and gets an id back straight away.
The browser then checks every 2 seconds until the result is ready. No request
is held open for the blend itself, so Vercel's time limits and Modal's cold
starts don't matter.

## Where it runs

| | Local (development) | Modal (production) |
|---|---|---|
| Entry point | `engine/server.py` | `engine/modal_app.py` |
| Hardware | Your Mac, MPS | NVIDIA A10G (configurable) |
| Site setting | `INFERENCE_URL=http://127.0.0.1:8010` | `INFERENCE_URL=https://…modal.run` + `INFERENCE_KEY` |
| Idle cost | — | $0. The GPU shuts down after 5 minutes idle |

## Local setup (once)

```bash
cd ~/Documents/slwlrnr-web/engine
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

The model weights are already cached in `~/.cache/huggingface` from the old
`slwlrnr-create` setup, so nothing re-downloads.

## Run locally

```bash
cd ~/Documents/slwlrnr-web/engine
source .venv/bin/activate
python -m uvicorn server:app --port 8010
```

The port opens immediately and the model loads in the background
(`[engine] provider ready` in the terminal). Then open
http://localhost:3000/create.

## Deploy to Modal (first time)

All commands run from `engine/` with the venv active.

1. **Make a key**, a long random string shared by the site and the engine:
   ```bash
   python3 -c "import secrets; print(secrets.token_urlsafe(32))"
   ```
   Keep it in your password manager. Don't paste it into chat.

2. **Store it in Modal:**
   ```bash
   modal secret create slwlrnr-engine SLWLRNR_ENGINE_KEY=<the key>
   ```

3. **Download the model weights into Modal** (~8 GB, about 5–10 minutes, once;
   re-run whenever a new model is added, e.g. the content check):
   ```bash
   modal run modal_app.py::download_weights
   ```

4. **Deploy:**
   ```bash
   modal deploy modal_app.py
   ```
   It prints the API's address, something like
   `https://<workspace>--slwlrnr-engine-api.modal.run`.

5. **Check it:**
   ```bash
   curl https://<that address>/health
   ```
   You should see `{"status":"ok","ready":true,"backend":"modal (A10G)"}`.

6. **Point Vercel at it.** Project → Settings → Environment Variables:
   - `INFERENCE_URL` = the address from step 4 (Production + Preview)
   - `INFERENCE_KEY` = the key from step 1 (**Sensitive**)

   Then redeploy.

7. **Set a spending cap in Modal:** Settings → Usage / Budgets.

## Redeploying after changes

```bash
modal deploy modal_app.py
```

The address and key stay the same.

For experiments, deploy a second copy without touching production:

```bash
SLWLRNR_MODAL_APP=slwlrnr-engine-dev modal deploy modal_app.py
```

## Settings (environment variables at deploy time)

| Variable | Default | What it does |
|---|---|---|
| `SLWLRNR_GPU` | `A10G` | GPU type: `L4` is cheaper and slower, `L40S` faster and dearer |
| `SLWLRNR_MAX_GPUS` | `2` | Most GPUs at once; extra jobs wait their turn. A cost cap |
| `SLWLRNR_SCALEDOWN` | `300` | Idle seconds before a GPU shuts down. `0`-ish = cheapest, longer = fewer cold starts |
| `SLWLRNR_MODAL_APP` | `slwlrnr-engine` | App name |

## Content rules and data retention

**Rules** (`engine/slwlrnr_blend/moderation.py`), decided with Michael:

- No nudity or sexual content in uploads or results. This is strict and
  includes artistic nudes.
- No photographs of people in uploads. Paintings and drawings of figures are
  allowed.

These run on one CLIP model on the GPU: uploads are checked before the blend,
results before they're returned. A blocked image gets a plain message and
nothing is kept. A blocked free blend doesn't count against the daily
allowance.

The thresholds are first estimates. To tune them, run the local engine with
`SLWLRNR_MODERATION_DEBUG=1`, which prints each image's scores, and adjust
`SLWLRNR_NUDITY_THRESHOLD` (default 0.30) and `SLWLRNR_PERSON_THRESHOLD`
(0.45). Images are never logged.

**Retention:**

- *Site and Supabase:* uploads and results are never stored. They pass
  through memory only. `create_jobs` records who ran what, never the images.
- *Local engine:* memory only; a job is dropped once its result is collected.
- *Modal:* images never travel as function arguments or results, which Modal
  retains for up to 7 days. They go through the `slwlrnr-jobs` Dict. The
  upload is deleted when the GPU picks it up, the result when the site
  collects it, and `sweep` (every 15 minutes) deletes anything over an hour
  old.

Not yet in place: matching against databases of known abuse imagery
(PhotoDNA / Thorn Safer). Revisit before adding anything public or stored,
such as saved blends or sharing.

## Limits enforced by the site

In `src/lib/create/config.ts`:

- **Free:** 5 blends per UTC day. Counted when the job starts and given back
  if it fails. One blend running at a time, 10 an hour.
- **Studio:** two at a time, 40 an hour.
- **Uploads:** shrunk in the browser to 1536 px JPEG. The server refuses
  anything over 4 MB per image (Vercel's request limit is 4.5 MB).
- **Results:** JPEG, quality 95. Free is 640 px; Studio is 1024 px, up to four
  images.

## Troubleshooting

- **Create says the engine isn't reachable:** check `INFERENCE_URL`. On Modal,
  `curl …/health` should answer within a few seconds.
- **HTTP 401:** the /create page compares key fingerprints and says which
  side is wrong. Also, the `-dev` address printed by `modal run` is temporary;
  use the one from `modal deploy`.
- **"The Create engine isn't configured correctly":**
  `INFERENCE_KEY` in Vercel doesn't match `SLWLRNR_ENGINE_KEY` in the Modal
  secret.
- **The first blend takes a minute or two:** that's a cold start. The GPU was
  idle and shut down. Later blends within 5 minutes start straight away.
- **Logs:** Modal dashboard → Apps → slwlrnr-engine → `Engine` (blends) or
  `api` (requests).
