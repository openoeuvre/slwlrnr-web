import type { Metadata } from "next";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/ui";
import { getViewer } from "@/lib/entitlements-server";
import { isInquireTopic } from "@/lib/inquire";
import { InquireForm } from "./inquire-form";

export const metadata: Metadata = { title: "Inquire" };
export const dynamic = "force-dynamic";

export default async function InquirePage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  const { user } = await getViewer();

  return (
    <Container>
      <PageHeader
        eyebrow="Inquire"
        title="Write to SLWLRNR"
        intro="Questions, help with an order or membership, feedback, press and collaboration, privacy requests, reports, and disputes or legal notices all come here. We reply by email."
      />
      <div className="grid gap-12 pb-24 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <InquireForm
            initialTopic={isInquireTopic(topic) ? topic : "general"}
            initialEmail={user?.email ?? ""}
          />
        </div>
        <aside className="text-sm leading-relaxed text-muted lg:col-span-4 lg:col-start-9">
          <p className="label text-faint">Before you write</p>
          <ul className="mt-4 space-y-3">
            <li>Memberships can be changed or cancelled any time in Account → Manage billing.</li>
            <li>Print orders are confirmed by email from the shop, with tracking once they ship.</li>
            <li>Copyright notices have their own route; see section 09 of the Terms.</li>
          </ul>
        </aside>
      </div>
    </Container>
  );
}
