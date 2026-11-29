import "server-only";

import { INFERENCE_URL } from "./config";
import type { SystemsResponse } from "./types";

/**
 * Every call to the engine goes through here, so the key is always sent.
 * INFERENCE_KEY is server-only: it's what stops anyone but this site from
 * spending GPU time. Locally it can be unset (the local engine then has no key).
 */
export function engineFetch(path: string, init: RequestInit & { next?: { revalidate: number } } = {}) {
  const headers = new Headers(init.headers);
  const key = process.env.INFERENCE_KEY;
  if (key) headers.set("authorization", `Bearer ${key}`);
  return fetch(`${INFERENCE_URL}${path}`, { ...init, headers });
}

export type EngineStatus =
  | { ok: true; catalogue: SystemsResponse }
  | { ok: false; url: string; reason: string; hint: string };

/**
 * The systems catalogue, straight from the engine. Display metadata only —
 * prompts never leave Python.
 *
 * On failure, says WHY, because "unreachable" has three different causes
 * with three different fixes:
 *
 *  - refused   nothing is listening: the local engine isn't running.
 *  - timeout   listening but slow to answer (e.g. a Modal cold start).
 *  - HTTP      it answered with an error (401 = wrong key).
 */
export async function getEngineStatus(): Promise<EngineStatus> {
  try {
    const r = await engineFetch("/systems", {
      next: { revalidate: 300 },
      // Generous: a warm engine answers in milliseconds, but one mid-blend
      // may take several seconds to get back to us.
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) {
      return {
        ok: false,
        url: INFERENCE_URL,
        reason: `The engine answered with HTTP ${r.status}.`,
        hint:
          r.status === 401
            ? "The engine rejected the key. INFERENCE_KEY must match the engine's SLWLRNR_ENGINE_KEY."
            : "Check the engine’s logs for an error.",
      };
    }
    return { ok: true, catalogue: (await r.json()) as SystemsResponse };
  } catch (e) {
    const msg = String((e as { cause?: { code?: string } })?.cause?.code ?? (e as Error)?.name ?? e);
    if (msg.includes("ECONNREFUSED")) {
      return {
        ok: false,
        url: INFERENCE_URL,
        reason: "Nothing is listening there.",
        hint: "Start the engine: in engine/, run python -m uvicorn server:app --port 8010.",
      };
    }
    if (msg.includes("Timeout") || msg.includes("Abort")) {
      return {
        ok: false,
        url: INFERENCE_URL,
        reason: "The engine is running but didn’t answer within 10 seconds.",
        hint: "If it's on Modal, it may be starting up; reload in a moment.",
      };
    }
    return {
      ok: false,
      url: INFERENCE_URL,
      reason: `Connection failed (${msg}).`,
      hint: msg.includes("SyntaxError")
        ? "Something answered, but it isn't the engine. INFERENCE_URL should be the API address ending in .modal.run (or http://127.0.0.1:8010 locally)."
        : "Check INFERENCE_URL (.env.local locally, Vercel's environment variables in production).",
    };
  }
}

/** Convenience for pages that just want the list or nothing. */
export async function getSystems(): Promise<SystemsResponse | null> {
  const s = await getEngineStatus();
  return s.ok ? s.catalogue : null;
}
