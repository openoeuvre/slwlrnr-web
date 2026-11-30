import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/ui";
import type { InquireTopic } from "@/lib/inquire";
import { LEGAL, isPlaceholder } from "@/lib/legal";

/** Shared layout for /terms, /privacy and /guidelines. */
export function LegalPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <Container>
      <PageHeader eyebrow={eyebrow} title={title} intro={intro} />
      {!LEGAL.REVIEWED && (
        <p className="measure -mt-4 mb-12 border-l border-ink pl-4 text-xs leading-relaxed text-ink">
          Draft — under legal review. Highlighted items are still to be filled in.
        </p>
      )}
      <div className="grid gap-12 pb-24 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <p className="label text-faint">Effective</p>
          <p className="mt-2 text-sm">
            <Fill>{LEGAL.effectiveDate}</Fill>
          </p>
          <nav className="mt-8 space-y-2.5">
            <p className="label text-faint">Also</p>
            <LegalLink href="/terms">Terms of Service</LegalLink>
            <LegalLink href="/privacy">Privacy Policy</LegalLink>
            <LegalLink href="/guidelines">Create guidelines</LegalLink>
            <LegalLink href="/inquire">Inquire</LegalLink>
          </nav>
        </aside>
        <article className="legal measure lg:col-span-8 lg:col-start-5">{children}</article>
      </div>
    </Container>
  );
}

function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="block text-sm text-muted transition-colors hover:text-ink">
      {children}
    </Link>
  );
}

/** A numbered section. */
export function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-rule pt-8 pb-10 first:border-t-0 first:pt-0">
      <h2 className="flex items-baseline gap-4 text-lg">
        <span className="label text-faint tabular-nums">{n}</span>
        {title}
      </h2>
      <div className="mt-5 space-y-4 text-[0.9375rem] leading-[1.7] text-muted [&_strong]:font-normal [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

/** Renders a value; placeholders get a visible marker. */
export function Fill({ children }: { children: string }) {
  if (!isPlaceholder(children)) return <>{children}</>;
  return <mark className="bg-wash px-1 text-ink underline decoration-dotted underline-offset-4">{children}</mark>;
}

/** A mailto link that still shows placeholders clearly (DMCA agent only). */
export function Mail({ to }: { to: string }) {
  if (isPlaceholder(to)) return <Fill>{to}</Fill>;
  return (
    <a href={`mailto:${to}`} className="text-ink underline underline-offset-4">
      {to}
    </a>
  );
}

/** Link to the Inquire form, preset to a topic. */
export function Inquire({ topic, children = "the Inquire form" }: { topic: InquireTopic; children?: ReactNode }) {
  return (
    <Link href={`/inquire?topic=${topic}`} className="text-ink underline underline-offset-4">
      {children}
    </Link>
  );
}

export function A({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith("http");
  return external ? (
    <a href={href} className="text-ink underline underline-offset-4" target="_blank" rel="noreferrer">
      {children}
    </a>
  ) : (
    <Link href={href} className="text-ink underline underline-offset-4">
      {children}
    </Link>
  );
}
