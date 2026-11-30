import type { Metadata } from "next";
import { A, LegalPage, Mail, Section } from "@/components/legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Create guidelines" };

export default function GuidelinesPage() {
  return (
    <LegalPage
      eyebrow="Create"
      title="Create guidelines"
      intro="Create is for computational collage: textures, places, objects, paintings and drawings, dissolved through natural systems into something new. A few rules keep it that way."
    >
      <Section n="01" title="The two rules">
        <ul>
          <li>
            <strong>No nudity or sexual content</strong>, in what you upload or what you make.
            This includes artistic and classical nudes.
          </li>
          <li>
            <strong>No photographs of people.</strong> Create isn’t for altering real people’s
            likenesses. <strong>Paintings and drawings with figures are welcome</strong>, and
            art history is a fine place to start.
          </li>
        </ul>
      </Section>

      <Section n="02" title="And, as anywhere">
        <ul>
          <li>Only upload images you own or have permission to use.</li>
          <li>Nothing illegal, hateful, violent or meant to harass or deceive.</li>
          <li>Don’t try to get around the checks, for example by disguising an image.</li>
          <li>
            Follow the use restrictions of the model’s licence
            (<A href={LEGAL.modelLicence.url}>{LEGAL.modelLicence.name}</A>), summarised in
            the <A href="/terms">Terms</A>.
          </li>
        </ul>
      </Section>

      <Section n="03" title="How the checks work">
        <p>
          Each upload is checked automatically before your blend starts, and each blend is checked
          before it’s shown. If something is refused, you’ll see a short message saying why, and
          the image is discarded. A refused free blend doesn’t count against your daily
          allowance.
        </p>
        <p>
          The checks are automated and occasionally wrong, in either direction. If you think an
          image was refused by mistake, tell us at <Mail to={LEGAL.contactEmail} />. We can’t
          see the image, since we don’t keep it, but your report helps us tune the checks.
        </p>
      </Section>

      <Section n="04" title="What happens if the rules are broken">
        <p>
          Repeatedly trying to get around the checks can lead to your account being suspended
          or closed. Child sexual abuse material is reported to the National Center for Missing
          &amp; Exploited Children and to law enforcement, as the law requires.
        </p>
      </Section>

      <Section n="05" title="Report something">
        <p>
          To report a concern about Create, or anything else on SLWLRNR, write
          to <Mail to={LEGAL.reportEmail} />. Copyright complaints go to our designated agent;
          see section 09 of the <A href="/terms">Terms</A>.
        </p>
      </Section>
    </LegalPage>
  );
}
