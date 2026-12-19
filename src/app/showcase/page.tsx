import type { Metadata } from "next";
import { Container } from "@/components/container";
import { ButtonLink, PageHeader } from "@/components/ui";
import { SHOWCASE, type ShowcaseWork } from "@/data/showcase";
import { ShowcaseWall } from "./showcase-wall";

export const metadata: Metadata = {
  title: "Showcase",
  description: "Works made with Create, SLWLRNR's computational-collage tool.",
};

// Shuffled on the server for every request, so each visit is a new hang
// (and server and browser agree on the order — no flash of re-sorting).
export const dynamic = "force-dynamic";

function shuffled(items: ShowcaseWork[]): ShowcaseWork[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function ShowcasePage() {
  return (
    <Container>
      <PageHeader
        eyebrow="Create"
        title="Showcase"
        intro="Works made with Create: familiar materials, transformed through natural systems. The order changes every visit."
        aside={<ButtonLink href="/create">Make your own</ButtonLink>}
      />
      <ShowcaseWall works={shuffled(SHOWCASE)} />
      <div className="h-24" />
    </Container>
  );
}
