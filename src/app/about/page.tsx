import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/container";
import { Rule } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
  description: "SLWLRNR (“Slow Learner”) is an ongoing study of nature, art and computation, based in Los Angeles.",
};

/** One titled passage: heading on the left, text on the right. */
function Passage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-rule py-14 lg:grid-cols-12 lg:gap-12 lg:py-20">
      <h2 className="display text-[1.75rem] leading-tight sm:text-[2rem] lg:col-span-4">{title}</h2>
      <div className="measure space-y-5 text-[1.0625rem] leading-[1.7] text-muted lg:col-span-7 lg:col-start-6 [&_strong]:font-normal [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}

/** A square plate in the process figure. Plain <img>: these are local files,
 *  and the site's image loader is set up for Shopify's CDN. */
function Plate({ src, alt, index, caption }: { src: string; alt: string; index: string; caption: string }) {
  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={1024} height={1024} loading="lazy" className="aspect-square w-full object-cover" />
      <figcaption className="mt-3 flex items-baseline gap-3">
        <span className="label text-faint">{index}</span>
        <span className="text-xs text-muted">{caption}</span>
      </figcaption>
    </figure>
  );
}

function Operator({ children }: { children: string }) {
  return (
    <div aria-hidden className="flex items-center justify-center py-1 text-lg text-faint sm:pb-8">
      {children}
    </div>
  );
}

export default function AboutPage() {
  return (
    <Container>
      {/* Opening */}
      <header className="pt-14 pb-16 sm:pt-20 sm:pb-20">
        <p className="label text-faint">About</p>
        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h1 className="display text-[2.5rem] sm:text-[3.5rem] lg:text-[4rem]">
              SLWLRNR
              <span className="mt-2 block text-[1rem] tracking-normal text-faint sm:text-[1.125rem]">
                (“Slow Learner”)
              </span>
            </h1>
            <p className="mt-6 text-[1.25rem] leading-snug sm:text-[1.5rem]">
              An ongoing study of nature, art and computation.
            </p>
          </div>
          <div className="lg:col-span-5 lg:pt-3">
            <p className="label text-faint">Los Angeles, California · Est. 2023</p>
            <p className="measure mt-6 text-[0.9375rem] leading-[1.65] text-muted">
              Nature has been composing for billions of years. The branching of a river, the
              architecture of a dragonfly’s wing, the spiraling of a seed head, the turbulence of
              smoke. Beneath these seemingly disparate forms lies a vocabulary of patterns,
              processes and relationships that continually gives rise to new expressions of beauty.
            </p>
          </div>
        </div>
      </header>

      <Passage title="Computational collage.">
        <p>
          SLWLRNR began in 2023 as an independent artistic experiment in exploring that vocabulary
          through emerging computational tools.
        </p>
        <p>
          The earliest works began with fragments of the visible world: photographs of weathered
          street posters, layers of paper and pigment slowly decomposing on city walls, magnified
          brushstrokes from paintings, and landscapes so extraordinary they appeared almost alien.
          These fragments became the raw materials for a new form of collage, brought together
          through diffusion models and generative algorithms inspired by the organizing principles
          of nature.
        </p>
        <p>
          The results were often unexpected. Familiar materials became unfamiliar. New textures,
          structures and landscapes emerged somewhere between the organic and the artificial, the
          recognizable and the imagined.
        </p>
        <p>
          We call this practice <strong>computational collage</strong>.
        </p>
      </Passage>

      {/* The process, shown */}
      <section className="border-t border-rule py-14 lg:py-20" aria-labelledby="process">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="process" className="label text-faint">The process</h2>
          <p className="text-xs text-faint">Two sources, one natural system</p>
        </div>
        <div className="mt-8 grid items-center gap-3 sm:grid-cols-[1fr_2.5rem_1fr_2.5rem_1fr] sm:gap-4">
          <Plate
            src="/about/source-flowers.jpg"
            alt="A dense pattern of chrysanthemum-like flowers in navy, deep red and white"
            index="i"
            caption="Source — a floral pattern"
          />
          <Operator>+</Operator>
          <Plate
            src="/about/source-street.jpg"
            alt="Layers of torn and weathered posters on a wall in Mexico City"
            index="ii"
            caption="Source — street posters, Mexico City"
          />
          <Operator>→</Operator>
          <Plate
            src="/about/result-dendritic.jpg"
            alt="White branching, coral-like forms spreading across a dark navy and plum ground"
            index="iii"
            caption="Blend — Dendritic Growth"
          />
        </div>
        <p className="measure mt-8 text-sm leading-relaxed text-muted">
          The flowers’ palette and density and the posters’ torn, layered surface are fused, then
          reorganized by dendritic growth, the branching logic of rivers, lightning and crystals.
        </p>
      </section>

      <Passage title="Nature as a collaborator.">
        <p>
          Rather than simply depicting nature, SLWLRNR draws inspiration from the processes
          through which nature creates.
        </p>
        <p>
          Reaction–diffusion, fluid dynamics, dendritic growth, phyllotaxis, cellular structures,
          mycelial networks and magnetic fields offer different ways of organizing visual
          information. Each introduces its own tendencies toward order, complexity, movement and
          chance.
        </p>
        <p>
          These systems are particularly interesting for their capacity to produce extraordinary
          complexity from relatively simple underlying principles. We may understand the rules
          without being able to anticipate the outcome.
        </p>
        <p>
          The artistic act lies in the selection of materials, the design of these processes, the
          decisions made along the way, and the recognition of something compelling when it
          emerges.
        </p>
      </Passage>

      <Passage title="Between intention and uncertainty.">
        <p>
          We find ourselves at a peculiar moment in the history of creative expression. We are
          learning to work with machines capable of producing images of extraordinary complexity
          and beauty through processes that remain, even to their architects, only partially
          understood.
        </p>
        <p>
          There is something at once familiar and foreign about these new instruments. They are
          informed by the accumulated visual culture of humanity, yet capable of assembling its
          fragments in ways that surprise us.
        </p>
        <p>
          The works of SLWLRNR are deliberate in their conception but indeterminate in their
          realization. They embrace the whimsy of diffusion models, the emergent behavior of
          generative systems and the unexpected consequences of their interaction.
        </p>
        <p>Rather than attempting to eliminate this uncertainty, we cultivate it.</p>
      </Passage>

      <section className="border-t border-rule py-14 lg:py-20">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-12">
          <h2 className="display text-[1.75rem] leading-tight sm:text-[2rem] lg:col-span-4">
            A studio, a laboratory, an invitation.
          </h2>
          <p className="measure text-[1.0625rem] leading-[1.7] text-muted lg:col-span-7 lg:col-start-6">
            What began as a personal artistic practice has evolved into a broader creative project,
            organized around three connected pursuits.
          </p>
        </div>
        <div className="mt-12 grid gap-px bg-rule sm:grid-cols-3">
          {[
            {
              href: "/gallery",
              name: "Gallery",
              text: "An evolving collection of original artworks exploring the expressive possibilities of computational collage.",
            },
            {
              href: "/learn",
              name: "Learn",
              text: "An exploration of art history, natural phenomena, materials and ways of seeing. Drawing upon centuries of artistic experimentation, our lessons invite people to engage with art through the act of making it.",
            },
            {
              href: "/create",
              name: "Create",
              text: "An invitation to experiment with the tools developed through our own artistic practice. Bring your own images, explore different natural systems and discover what emerges when familiar materials are transformed through unfamiliar processes.",
            },
          ].map((p) => (
            <Link key={p.name} href={p.href} className="group bg-paper p-7 transition-colors hover:bg-wash">
              <h3 className="text-lg">{p.name}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{p.text}</p>
              <span className="label link-underline mt-6 inline-block text-ink">Enter {p.name}</span>
            </Link>
          ))}
        </div>
        <p className="measure mt-10 text-[1.0625rem] leading-[1.7] text-muted">
          Each is an extension of the same curiosity: how things are formed, how we perceive them,
          and what happens when we begin to see them differently.
        </p>
      </section>

      <Passage title="On being a slow learner.">
        <p>The name SLWLRNR is an acknowledgment of how much remains unknown.</p>
        <p>
          We are working with new forms of machine intelligence while continuing to discover the
          intricacies of natural systems that long preceded us. Both challenge our understanding
          of creativity, complexity and the relationship between process and form.
        </p>
        <p>
          SLWLRNR is an ongoing experiment in navigating this unfamiliar territory, informed by the
          history of art, the phenomena of nature and the peculiar possibilities of our present
          technological moment.
        </p>
        <p className="text-ink">There is always more to learn.</p>
      </Passage>

      <Rule />
      <p className="label py-10 text-faint">Los Angeles, California</p>
    </Container>
  );
}
