import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getViewer } from "@/lib/entitlements-server";
import { INQUIRE_LIMITS as L, isInquireTopic } from "@/lib/inquire";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Save an Inquire message. Spam protection, lightest first:
 *  - a hidden "website" field that people never fill in (bots do);
 *  - a minimum time on the page;
 *  - at most a few messages an hour from one visitor (by hashed IP).
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 400 });

  // Bots: pretend success so they don't retry.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }
  const openedAt = Number(body.openedAt);
  if (Number.isFinite(openedAt) && Date.now() - openedAt < L.minSecondsOnPage * 1000) {
    return NextResponse.json({ ok: true });
  }

  const topic = body.topic;
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();

  if (!isInquireTopic(topic)) return bad("Choose what your message is about.");
  if (!name || name.length > L.name) return bad("Please add your name.");
  if (!EMAIL.test(email) || email.length > L.email) return bad("Please add an email address we can reply to.");
  if (message.length < L.minMessage) return bad("Please say a little more.");
  if (message.length > L.message) return bad(`Please keep it under ${L.message.toLocaleString()} characters.`);

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = createHash("sha256").update(`slwlrnr-inquire:${ip}`).digest("hex").slice(0, 32);

  const admin = createAdminClient();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("inquiries")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if ((count ?? 0) >= L.perHourPerVisitor) {
    return NextResponse.json(
      { error: "You've sent several messages recently. Please try again in a little while." },
      { status: 429 },
    );
  }

  const { user } = await getViewer();
  const { error } = await admin.from("inquiries").insert({
    topic,
    name,
    email,
    message,
    user_id: user?.id ?? null,
    ip_hash: ipHash,
  });
  if (error) {
    console.error("[inquire] insert failed:", error.message);
    return NextResponse.json({ error: "Your message couldn't be sent. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

function bad(error: string) {
  return NextResponse.json({ error }, { status: 422 });
}
