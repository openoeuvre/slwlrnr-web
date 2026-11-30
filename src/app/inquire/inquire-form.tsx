"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui";
import { INQUIRE_LIMITS, INQUIRE_TOPICS, type InquireTopic } from "@/lib/inquire";

const field = "mt-2 w-full border border-rule bg-paper px-3 text-sm outline-none focus:border-ink";

export function InquireForm({
  initialTopic,
  initialEmail,
}: {
  initialTopic: InquireTopic;
  initialEmail: string;
}) {
  const [topic, setTopic] = useState<InquireTopic>(initialTopic);
  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const openedAt = useRef(Date.now());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/inquire", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic, name, email, message, website, openedAt: openedAt.current }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "Your message couldn't be sent.");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your message couldn't be sent.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="border border-rule p-8">
        <p className="label text-faint">Sent</p>
        <p className="mt-3 text-[0.9375rem] leading-relaxed">
          Thank you. Your message has reached us, and we’ll reply to {email}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <label className="block">
        <span className="label text-faint">About</span>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value as InquireTopic)}
          className={`${field} h-11`}
        >
          {INQUIRE_TOPICS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block">
          <span className="label text-faint">Name</span>
          <input
            required
            autoComplete="name"
            maxLength={INQUIRE_LIMITS.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`${field} h-11`}
          />
        </label>
        <label className="block">
          <span className="label text-faint">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            maxLength={INQUIRE_LIMITS.email}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={`${field} h-11`}
          />
        </label>
      </div>

      <label className="block">
        <span className="label text-faint">Message</span>
        <textarea
          required
          rows={8}
          minLength={INQUIRE_LIMITS.minMessage}
          maxLength={INQUIRE_LIMITS.message}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            topic === "dispute"
              ? "What happened, when, and what outcome you're looking for. Include any order or account details."
              : topic === "privacy"
                ? "Tell us what you'd like: a copy of your data, a correction, or deletion. Use the email address on your account."
                : ""
          }
          className={`${field} py-3 leading-relaxed`}
        />
      </label>

      {/* Hidden from people; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      {error && <p className="border-l border-ink pl-3 text-xs leading-relaxed text-ink">{error}</p>}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Sending…" : "Send"}
        </Button>
        <p className="text-xs leading-relaxed text-faint">
          We use your details only to reply. See the{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">Privacy Policy</Link>.
        </p>
      </div>
    </form>
  );
}
