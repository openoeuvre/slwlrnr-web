import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { RATE_LIMITS, type Tier } from "./config";

/**
 * Create jobs, as recorded in Supabase (create_jobs). The engine holds the
 * work; this table holds who it belongs to, so that:
 *   - only the person who started a job can read its result;
 *   - every tier is rate-limited before any GPU time is spent.
 */

export type JobRow = {
  id: string;
  user_id: string;
  tier: Tier;
  status: "pending" | "done" | "error" | "expired";
  created_at: string;
};

/** Null if the user may start a job now; otherwise a message saying why not. */
export async function rateLimitMessage(userId: string, tier: Tier): Promise<string | null> {
  const admin = createAdminClient();
  const now = Date.now();
  const hourAgo = new Date(now - 60 * 60 * 1000).toISOString();
  const runningSince = new Date(now - RATE_LIMITS.runningWindowMin * 60 * 1000).toISOString();

  const [{ count: running, error: e1 }, { count: lastHour, error: e2 }] = await Promise.all([
    admin
      .from("create_jobs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "pending")
      .gte("created_at", runningSince),
    admin
      .from("create_jobs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", hourAgo),
  ]);
  if (e1 || e2) throw new Error(`rate-limit check failed: ${(e1 ?? e2)!.message}`);

  if ((running ?? 0) >= RATE_LIMITS.concurrent[tier]) {
    return RATE_LIMITS.concurrent[tier] === 1
      ? "Your last blend is still developing. Wait for it to finish, then start the next."
      : `You already have ${running} blends developing. Wait for one to finish.`;
  }
  if ((lastHour ?? 0) >= RATE_LIMITS.perHour[tier]) {
    return `That's ${RATE_LIMITS.perHour[tier]} blends in the last hour, the most allowed. Try again a little later.`;
  }
  return null;
}

export async function recordJob(row: {
  id: string;
  userId: string;
  tier: Tier;
  system: string;
  numImages: number;
}): Promise<void> {
  const { error } = await createAdminClient().from("create_jobs").insert({
    id: row.id,
    user_id: row.userId,
    tier: row.tier,
    system: row.system,
    num_images: row.numImages,
  });
  if (error) throw new Error(`couldn't record job: ${error.message}`);
}

export async function getOwnJob(id: string, userId: string): Promise<JobRow | null> {
  const { data } = await createAdminClient()
    .from("create_jobs")
    .select("id, user_id, tier, status, created_at")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  return (data as JobRow | null) ?? null;
}

/** Mark a job finished. Returns true only for the call that made the change,
 *  so side effects (like refunding a free blend) happen exactly once. */
export async function finishJob(
  id: string,
  status: "done" | "error" | "expired",
  error?: string,
): Promise<boolean> {
  const { data } = await createAdminClient()
    .from("create_jobs")
    .update({ status, error: error ?? null, finished_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");
  return (data?.length ?? 0) > 0;
}
