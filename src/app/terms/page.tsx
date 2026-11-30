import type { Metadata } from "next";
import { A, Fill, Inquire, LegalPage, Mail, Section } from "@/components/legal";
import { PLANS, TRIAL_DAYS } from "@/lib/billing/plans";
import { FREE_TIER } from "@/lib/create/config";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of Service" };

const { learn, studio, bundle } = PLANS;

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      intro="The agreement between you and SLWLRNR for using slwlrnr.art: the Gallery, Learn and Create. Written to be read, not skimmed past."
    >
      <Section n="01" title="Who we are and this agreement">
        <p>
          SLWLRNR is operated by <strong>{LEGAL.entity}</strong>, {LEGAL.entityDescription} (“SLWLRNR”,
          “we”, “us”). These terms apply when you use slwlrnr.art, create an account, subscribe,
          buy a print or use Create. By doing any of those, you agree to them, along with
          our <A href="/privacy">Privacy Policy</A> and the <A href="/guidelines">Create guidelines</A>.
        </p>
        <p>
          You must be at least <strong>{LEGAL.minimumAge}</strong> to create an account or make a
          purchase.
        </p>
      </Section>

      <Section n="02" title="Your account">
        <ul>
          <li>You sign in with Google or with a link we email you. There is no password to keep.</li>
          <li>One account per person. Keep your email account secure, since access to it gives access to SLWLRNR.</li>
          <li>Give accurate information, and tell us if you think someone else has used your account.</li>
          <li>
            You can delete your account at any time from your Account page. Deleting it ends any
            membership immediately and removes your account data, as described in the Privacy Policy.
          </li>
        </ul>
      </Section>

      <Section n="03" title="Memberships, trials and cancelling">
        <p>We offer three monthly memberships:</p>
        <ul>
          <li><strong>{learn.name}</strong>: ${learn.amount} a month, the full lesson-card library and printable PDFs.</li>
          <li><strong>{studio.name}</strong>: ${studio.amount} a month, every natural system in Create, more variations and full resolution.</li>
          <li><strong>{bundle.name}</strong>: ${bundle.amount} a month, both.</li>
        </ul>
        <p>
          <strong>Automatic renewal.</strong> Memberships renew automatically each month and your
          card is charged the then-current price until you cancel. Prices are shown before you
          subscribe and exclude any applicable tax.
        </p>
        <p>
          <strong>Free trial.</strong> New members get {TRIAL_DAYS} days free, once per person.
          A card is required to start. If you don’t cancel before the trial ends, the membership
          begins and you are charged the monthly price.
        </p>
        <p>
          <strong>Cancelling.</strong> Cancel any time online: Account → Manage billing → Cancel.
          Cancelling stops the next renewal. You keep access until the end of the period you have
          paid for (or the end of your trial).
        </p>
        <p>
          <strong>Refunds.</strong> Payments are non-refundable and we don’t refund partial months,
          except where the law requires it. If something has gone wrong, tell us
          through <Inquire topic="support" /> and we’ll look at it.
        </p>
        <p>
          <strong>Changes and payments.</strong> You can switch plans in billing; the change and any
          price difference are shown before you confirm. If we change a price, we’ll tell you by
          email at least 30 days before it applies to you. If a payment fails we’ll retry it, and
          your membership may end if it can’t be collected.
        </p>
        <p>Payments are processed by Stripe. We never see or store your full card details.</p>
      </Section>

      <Section n="04" title="Prints">
        <p>
          Prints of SLWLRNR artworks are sold through our Shopify store’s checkout, so Shopify’s
          checkout terms also apply to those purchases. Shipping, returns and damaged-in-transit
          claims are covered by our <Fill>[Shipping & Returns policy]</Fill>.
        </p>
        <ul>
          <li>Editions are limited as stated on each work. Edition numbers are assigned in order of sale.</li>
          <li>Prints are made to order. Production times are estimates, not guarantees.</li>
          <li>Colours on screen vary by device, so a print may differ slightly from what you see.</li>
          <li>Buying a print gives you the physical object, not the copyright in the artwork.</li>
        </ul>
      </Section>

      <Section n="05" title="Learn">
        <p>
          Lesson cards and their PDFs are licensed to you, not sold. While your membership is
          active (or for free cards, any time), you may read them and print them
          for <strong>your own study or for teaching your own students</strong>.
        </p>
        <p>
          You may not resell them, publish or post them online, share your account, or
          redistribute the PDFs. Images of third-party artworks on the cards belong to their
          rights-holders and are credited on each card.
        </p>
        <p>The cards are educational material, not professional, conservation or safety advice.</p>
      </Section>

      <Section n="06" title="Create">
        <p>
          Create blends two or three of your images through a natural system. Free accounts
          get {FREE_TIER.dailyCap} blends a day using the Signature process. Studio members
          get every system and more. We may adjust allowances and rate limits to keep the
          service fair and running.
        </p>
        <p>
          <strong>Your uploads.</strong> Only upload images you own or have permission to use. You
          give us a limited licence to process them for the blend you asked for, and nothing
          more. We delete them once the blend is done (see the Privacy Policy). Uploads must follow
          the <A href="/guidelines">Create guidelines</A>, which our automated checks enforce.
        </p>
        <p>
          <strong>Your blends.</strong> As between you and us, you own what you make, to the
          extent the law allows, and you may print, sell and share it. We claim no ownership.
          Two things to know:
        </p>
        <ul>
          <li>Images made largely by a machine may get limited or no copyright protection, depending on the law where you are and how much of your own creative input they contain.</li>
          <li>Others may make similar-looking blends. We can’t guarantee that yours is unique.</li>
        </ul>
        <p>
          <strong>The model’s licence.</strong> Create runs on Stable Diffusion XL, licensed
          under the <A href={LEGAL.modelLicence.url}>{LEGAL.modelLicence.name}</A>. That licence
          forbids certain uses of the model and what it makes, and you agree to follow those
          restrictions. In short: nothing illegal; nothing that harms, exploits, harasses,
          defames or discriminates against people; no misinformation meant to deceive; no
          impersonating real people; and no use in medical, legal or automated decisions about
          people.
        </p>
        <p>You are responsible for how you use what you make.</p>
      </Section>

      <Section n="07" title="Using the site fairly">
        <p>Don’t:</p>
        <ul>
          <li>break the law, or infringe anyone’s rights, using SLWLRNR;</li>
          <li>get around paywalls, limits, rate limits or content checks, or help others to;</li>
          <li>scrape, copy in bulk, or use automated tools to access the site or Create;</li>
          <li>probe, overload or reverse-engineer our systems; or</li>
          <li>resell or share access to a membership.</li>
        </ul>
        <p>We may suspend or close accounts that do, and report illegal material to the authorities.</p>
      </Section>

      <Section n="08" title="Our work">
        <p>
          The artworks, lesson cards, writing, natural-systems designs, software and the SLWLRNR
          name and marks belong to {LEGAL.entity} or its licensors. Except as these terms allow,
          please don’t copy or use them without permission.
        </p>
      </Section>

      <Section n="09" title="Copyright complaints">
        <p>
          If you believe something on SLWLRNR infringes your copyright, send a notice to our
          designated agent: <Fill>{LEGAL.dmcaAgent.name}</Fill>, <Fill>{LEGAL.dmcaAgent.address}</Fill>,
          phone <Fill>{LEGAL.dmcaAgent.phone}</Fill>, email <Mail to={LEGAL.dmcaAgent.email} />. Include:
        </p>
        <ul>
          <li>your signature (typed is fine) and contact details;</li>
          <li>the work you say is infringed, and where the infringing material is;</li>
          <li>a statement that you believe in good faith the use isn’t authorised; and</li>
          <li>a statement, under penalty of perjury, that your notice is accurate and you are the owner or authorised to act for them.</li>
        </ul>
        <p>
          If your material was removed and you believe it was a mistake, you can send a
          counter-notice to the same address. We close the accounts of repeat infringers.
        </p>
      </Section>

      <Section n="10" title="Disclaimers">
        <p>
          SLWLRNR is provided <strong>“as is” and “as available”</strong>. Create is generative:
          results are unpredictable, and the service may sometimes be slow or unavailable. To
          the extent the law allows, we disclaim all warranties, express or implied, including
          merchantability, fitness for a particular purpose and non-infringement. None of this
          limits rights you have under consumer law that can’t be excluded.
        </p>
      </Section>

      <Section n="11" title="Limits on liability">
        <p>
          To the extent the law allows, {LEGAL.entity} isn’t liable for indirect, incidental,
          special, consequential or punitive damages, or for lost profits, data or goodwill. Our
          total liability for any claim relating to SLWLRNR is limited to the greater of what you
          paid us in the 12 months before the claim, or $50.
        </p>
        <p>
          You agree to cover our reasonable costs if a claim is brought against us because of
          material you uploaded or your breach of these terms.
        </p>
      </Section>

      <Section n="12" title="Ending this agreement">
        <p>
          You can stop using SLWLRNR and delete your account at any time. We may suspend or end
          your access if you seriously or repeatedly break these terms, or if we have to for
          legal reasons. If we close the service, we’ll refund any membership time you’ve paid
          for and not used. Sections 05–11 continue to apply after the agreement ends.
        </p>
      </Section>

      <Section n="13" title="Law and disputes">
        <p>
          These terms are governed by the laws of the State of {LEGAL.state}. Please contact us
          first, through <Inquire topic="dispute" />. Most things can be sorted out that way. Disputes that can’t be resolved go to
          the state or federal courts in <Fill>{LEGAL.venueCounty}</Fill>, {LEGAL.state}, or to
          small-claims court where eligible.
        </p>
        <p>
          <strong>California users:</strong> the Complaint Assistance Unit of the Division of
          Consumer Services of the California Department of Consumer Affairs can be contacted in
          writing at 1625 North Market Blvd., Suite N 112, Sacramento, CA 95834, or by phone at
          (800) 952-5210.
        </p>
      </Section>

      <Section n="14" title="Changes and contact">
        <p>
          We may update these terms. If a change matters, we’ll tell you by email or on the site
          before it takes effect. Continuing to use SLWLRNR after that means you accept it.
        </p>
        <p>
          Questions: <Inquire topic="general" />. Legal notices: <Inquire topic="dispute" />,
          or by post to {LEGAL.entity}, {LEGAL.postalAddress}.
        </p>
      </Section>
    </LegalPage>
  );
}
