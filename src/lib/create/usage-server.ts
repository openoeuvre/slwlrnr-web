import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { FREE_TIER } from "./config";

const today = () => new Date().toISOString().slice(0, 10); // UTC, matches the SQL

/** Free blends used today by the signed-in user. */
export async function freeBlendsUsedToday(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("create_usage")
    .select("count")
    .eq("day", today())
    .maybeSingle();
  return data?.count ?? 0;
}

/**
 * Take one free blend from today's allowance, BEFORE the job starts.
 * Check and count happen in one database step (consume_free_blend refuses
 * past the cap), so two blends started at once can't both slip under it.
 * Returns false when the cap is reached. A blend that then fails is given
 * back with refundFreeBlend().
 */
export async function consumeFreeBlend(): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("consume_free_blend", { p_cap: freeCap() });
  if (!error) return true;
  if (/daily limit reached/i.test(error.message)) return false;
  throw new Error(`consume_free_blend failed: ${error.message}`);
}

/** Give back a free blend whose job failed. Best-effort. */
export async function refundFreeBlend(userId: string, day: string = today()): Promise<void> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("create_usage")
    .select("count")
    .eq("user_id", userId)
    .eq("day", day)
    .maybeSingle();
  if (!data || data.count <= 0) return;
  await admin
    .from("create_usage")
    .update({ count: data.count - 1 })
    .eq("user_id", userId)
    .eq("day", day);
}

export function freeCapApplies(): boolean {
  return FREE_TIER.mode === "daily_cap" || FREE_TIER.mode === "one_blend";
}

export function freeCap(): number {
  return FREE_TIER.mode === "one_blend" ? 1 : FREE_TIER.dailyCap;
}
