import { engineFetch } from "@/lib/create/inference";
import { finishJob, getOwnJob } from "@/lib/create/jobs-server";
import { refundFreeBlend } from "@/lib/create/usage-server";
import { getViewer } from "@/lib/entitlements-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Check on a blend. 202 { status: "pending" } until it's done, then
 * 200 { status: "done", images, ... }. Only the person who started the job
 * can read it.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getViewer();
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 });

  const job = await getOwnJob(id, user.id);
  if (!job) return Response.json({ error: "Blend not found." }, { status: 404 });

  let r: Response;
  try {
    r = await engineFetch(`/jobs/${encodeURIComponent(id)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    // Transient — the browser keeps polling.
    return Response.json({ status: "pending" }, { status: 202 });
  }

  if (r.status === 202) return Response.json({ status: "pending" }, { status: 202 });

  const body = (await r.json().catch(() => ({}))) as { status?: string; error?: string };

  if (r.ok && body.status === "done") {
    await finishJob(id, "done");
    return Response.json(body);
  }

  const status = r.status === 404 ? "expired" : "error";
  const message =
    status === "expired"
      ? "This blend has expired. Please start it again."
      : body.error || "The blend didn't complete.";
  const changed = await finishJob(id, status, message);
  if (changed && job.tier === "free") {
    await refundFreeBlend(user.id, job.created_at.slice(0, 10));
  }
  return Response.json({ status: "error", error: message }, { status: r.status === 422 ? 422 : 500 });
}
