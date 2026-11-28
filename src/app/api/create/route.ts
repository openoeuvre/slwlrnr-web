import { FREE_TIER, SOURCES, STUDIO, UPLOAD, type Tier } from "@/lib/create/config";
import { engineFetch } from "@/lib/create/inference";
import { rateLimitMessage, recordJob } from "@/lib/create/jobs-server";
import { consumeFreeBlend, freeCap, freeCapApplies, refundFreeBlend } from "@/lib/create/usage-server";
import { getViewer } from "@/lib/entitlements-server";

export const runtime = "nodejs";
export const maxDuration = 30; // only starts the job; the blend runs on the engine

/**
 * Start a blend. Returns 202 { jobId } at once; the browser then polls
 * /api/create/jobs/{jobId}. No request is held open for the blend itself,
 * which can take a minute or more on a cold GPU.
 *
 * The tier comes from the SERVER-SIDE session, never the request. The engine
 * re-enforces the same rules (engine/slwlrnr_blend/_shared.py) as a backstop;
 * change both together.
 */
export async function POST(req: Request) {
  const { user, entitlements } = await getViewer();
  if (!user) {
    return Response.json({ error: "Create a free account to make your first blend." }, { status: 401 });
  }
  const tier: Tier = entitlements.create ? "premium" : "free";

  const form = await req.formData();
  const files = form.getAll("images").filter((f): f is File => f instanceof File);
  if (files.length < SOURCES.min || files.length > SOURCES.max) {
    return Response.json({ error: "Add two or three images." }, { status: 422 });
  }
  if (files.some((f) => f.size > UPLOAD.maxBytesPerImage)) {
    return Response.json({ error: "One of the images is too large. Try a smaller file." }, { status: 413 });
  }

  let system = (form.get("system") as string) || FREE_TIER.system;
  let numImages = parseInt((form.get("num_images") as string) || "1", 10) || 1;
  let lowres = true;
  const seed = form.get("seed") as string | null;
  const extra = form.get("extra_prompt") as string | null;

  if (tier === "free") {
    system = FREE_TIER.system;
    numImages = FREE_TIER.numImages;
    lowres = FREE_TIER.lowres;
  } else {
    numImages = Math.max(1, Math.min(numImages, STUDIO.maxImages));
    lowres = false;
  }

  // Rate limits, every tier, before any GPU time is spent.
  try {
    const limited = await rateLimitMessage(user.id, tier);
    if (limited) return Response.json({ error: limited }, { status: 429 });
  } catch (e) {
    console.error("[create]", e);
    return Response.json({ error: "Couldn't start the blend. Please try again." }, { status: 500 });
  }

  // Free daily cap: counted now, atomically; refunded if the job fails.
  const capped = tier === "free" && freeCapApplies();
  if (capped && !(await consumeFreeBlend())) {
    return Response.json(
      {
        error: `That's today's ${freeCap()} free blends. They reset at midnight UTC — or Studio removes the limit.`,
      },
      { status: 429 },
    );
  }

  const out = new FormData();
  for (const f of files) out.append("images", f, f.name || "source.jpg");
  out.append("system", system);
  out.append("tier", tier);
  out.append("num_images", String(numImages));
  out.append("lowres", String(lowres));
  if (seed && /^\d{1,10}$/.test(seed) && tier === "premium") out.append("seed", seed);
  if (extra && tier === "premium") out.append("extra_prompt", extra.slice(0, 200));

  try {
    const r = await engineFetch("/jobs", {
      method: "POST",
      body: out,
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) {
      console.error("[create] engine refused job", r.status, await r.text());
      if (capped) await refundFreeBlend(user.id);
      return Response.json(
        { error: r.status === 401 ? "The Create engine isn't configured correctly." : "The engine couldn't start the blend." },
        { status: 502 },
      );
    }
    const { id } = (await r.json()) as { id: string };
    await recordJob({ id, userId: user.id, tier, system, numImages });
    return Response.json({ jobId: id }, { status: 202 });
  } catch (e) {
    console.error("[create] couldn't reach engine", e);
    if (capped) await refundFreeBlend(user.id);
    return Response.json({ error: "The Create engine isn't reachable right now." }, { status: 502 });
  }
}
