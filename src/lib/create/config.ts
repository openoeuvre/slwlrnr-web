/**
 * Create — configuration.
 *
 * Ported from slwlrnr-create/web/lib/config.ts. The natural systems
 * themselves are NOT here and must never be: they live only in Python
 * (engine/slwlrnr_blend/systems.py) and are fetched from /systems.
 */

/** The Create engine: local on your Mac (MPS) in development, the Modal URL in production. */
export const INFERENCE_URL = process.env.INFERENCE_URL ?? "http://127.0.0.1:8010";

// --- The open free-tier decision, as one switch ------------------------------
// Decided: daily cap. Counted per user per UTC day in Supabase
// (create_usage, consume_free_blend). Only this object changes if the
// policy does — the route and interface read from it.
export type FreeTierMode = "one_blend" | "daily_cap" | "unlimited_lowres";

export const FREE_TIER = {
  mode: "daily_cap" as FreeTierMode, // decided — see docs/LAUNCH.md
  dailyCap: 5, // placeholder number; change freely
  system: "signature", // free is locked to the Signature process
  numImages: 1, // one output per blend on free
  lowres: true, // free outputs are delivered low-resolution (640 px)
};

export const STUDIO = {
  maxImages: 4,
};

/**
 * Rate limits for every tier — GPU time is the one cost that scales with
 * abuse. "Running" means started in the last RUNNING_WINDOW_MIN minutes and
 * not finished. Free is also bound by FREE_TIER.dailyCap.
 */
export const RATE_LIMITS = {
  concurrent: { free: 1, premium: 2 },
  perHour: { free: 10, premium: 40 },
  runningWindowMin: 10,
};

/** Uploads are shrunk in the browser to this long edge before sending. */
export const UPLOAD = {
  maxPx: 1536,
  jpegQuality: 0.9,
  maxBytesPerImage: 4 * 1024 * 1024, // server backstop; Vercel caps bodies at ~4.5 MB total
  maxBytesTotal: 4.2 * 1024 * 1024,
};

export const SOURCES = { min: 2, max: 3 };

/** The engine's tier names. Studio membership maps to "premium". */
export type Tier = "free" | "premium";
