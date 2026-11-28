import { engineFetch } from "@/lib/create/inference";

export const runtime = "nodejs";

/** Proxies the engine's systems catalogue. */
export async function GET() {
  try {
    const r = await engineFetch("/systems", { cache: "no-store" });
    if (!r.ok) {
      return Response.json({ error: "Catalogue unavailable." }, { status: r.status });
    }
    return Response.json(await r.json());
  } catch {
    return Response.json({ error: "The Create engine isn't reachable." }, { status: 502 });
  }
}
