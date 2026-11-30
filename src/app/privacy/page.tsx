import type { Metadata } from "next";
import { A, Inquire, LegalPage, Section } from "@/components/legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      intro="What we collect, why, who helps us process it, and how long we keep it. The short version: as little as we can, no advertising, no selling, and your Create images are deleted as soon as your blend is done."
    >
      <Section n="01" title="Who we are">
        <p>
          SLWLRNR is run by {LEGAL.entity}, {LEGAL.entityDescription}. We decide how your
          information is used. Reach us through <Inquire topic="privacy" />, or by post
          at {LEGAL.postalAddress}.
        </p>
      </Section>

      <Section n="02" title="What we collect">
        <ul>
          <li>
            <strong>Account:</strong> your email address. If you sign in with Google, also your name
            and Google account ID, as provided by Google.
          </li>
          <li>
            <strong>Memberships:</strong> which plan you have, its status and renewal dates. Stripe
            handles payment details. We see only basics such as the card brand and last four
            digits, never the full number.
          </li>
          <li>
            <strong>Print orders:</strong> your name, shipping address, email and order details,
            collected by Shopify at checkout.
          </li>
          <li>
            <strong>Create:</strong> the images you upload and the blends made from them, held
            only while your blend is being made (see section 05). We also keep a record of each
            blend (when, which system, which plan, whether it finished), but never the images, and
            a daily count of free blends.
          </li>
          <li>
            <strong>Technical:</strong> essential cookies that keep you signed in and remember your
            cart, and standard server logs (such as IP address and browser type) kept by our
            hosting providers for security and troubleshooting.
          </li>
          <li><strong>Messages</strong> you send us through the Inquire form: your name, email and message, kept so we can reply and follow up.</li>
        </ul>
      </Section>

      <Section n="03" title="How we use it">
        <ul>
          <li>To run your account, membership and orders, and to send the emails those need (sign-in links, receipts, billing notices).</li>
          <li>To make your blends, and to keep Create safe and fair: content checks, daily allowances and rate limits.</li>
          <li>To answer you, fix problems and protect the service from abuse.</li>
          <li>To meet legal and tax obligations.</li>
        </ul>
        <p>
          We <strong>don’t sell</strong> or rent your information, don’t use it for advertising,
          and <strong>don’t use your uploads or blends to train models</strong>.
        </p>
      </Section>

      <Section n="04" title="Automated content checks">
        <p>
          Every image you upload to Create, and every blend before it’s shown to you, is checked
          automatically against the <A href="/guidelines">Create guidelines</A>: no nudity and no
          photographs of people. The check happens in memory while your blend is made. We don’t
          keep the images or their scores. If an image is refused, it is discarded straight away.
          We keep only a count of how often each rule is triggered.
        </p>
      </Section>

      <Section n="05" title="How long we keep it">
        <ul>
          <li>
            <strong>Create uploads and results:</strong> the upload is deleted the moment
            processing starts, and the result the moment it has been delivered to your browser.
            Anything left over, for example if you close the page mid-blend, is deleted within
            about an hour. Download any blend you want to keep. We don’t store it for you.
          </li>
          <li><strong>Account and blend records:</strong> until you delete your account.</li>
          <li>
            <strong>Billing and order records:</strong> kept by Stripe and Shopify for as long as tax
            and accounting law requires, even after you delete your account.
          </li>
          <li><strong>Server logs:</strong> for the short periods our hosting providers keep them.</li>
        </ul>
      </Section>

      <Section n="06" title="Who processes it for us">
        <p>We use a small number of service providers, each only for its part of the work:</p>
        <ul>
          <li><strong>Supabase:</strong> accounts, sign-in and our database.</li>
          <li><strong>Stripe:</strong> membership payments and billing.</li>
          <li><strong>Shopify:</strong> print orders and checkout.</li>
          <li><strong>Modal:</strong> the GPUs that make your blends.</li>
          <li><strong>Vercel:</strong> hosting for the website.</li>
          <li><strong>Google:</strong> sign-in, if you choose it.</li>
        </ul>
        <p>
          We may also disclose information if the law requires it, to protect people from harm,
          or as part of a sale or transfer of the business, in which case this policy continues
          to apply. Your information is processed mainly in the United States.
        </p>
      </Section>

      <Section n="07" title="Your choices and rights">
        <ul>
          <li><strong>Delete:</strong> use Delete account on your Account page, or ask us.</li>
          <li><strong>See or correct:</strong> ask us, through <Inquire topic="privacy" />, for a copy of what we hold about you, or to correct it.</li>
          <li><strong>Emails:</strong> we send only the emails the service needs. If we ever add a newsletter, it will be opt-in.</li>
        </ul>
        <p>
          Depending on where you live, including California, the EU and the UK, you may have
          further rights, such as to object to or restrict how we use your information. Send a
          request through <Inquire topic="privacy" /> and we’ll respond within the time the
          law requires. We won’t treat you differently for using these rights.
        </p>
      </Section>

      <Section n="08" title="Cookies and tracking">
        <p>
          We use only essential cookies: the ones that keep you signed in and hold your cart. We
          don’t use advertising or cross-site tracking cookies, so there is nothing to opt out of.
          We don’t track you across other sites, and don’t respond differently to browser
          “Do Not Track” signals. If we add privacy-friendly analytics, we’ll update this policy
          first.
        </p>
      </Section>

      <Section n="09" title="Age">
        <p>
          SLWLRNR is for people aged {LEGAL.minimumAge} and over. We don’t knowingly collect
          information from anyone younger. If we learn we have, we delete it.
        </p>
      </Section>

      <Section n="10" title="Security">
        <p>
          Information travels encrypted over HTTPS. Each person can read only their own account
          data, and only our servers can change it. No system is perfectly secure. If we discover
          a breach affecting you, we’ll tell you as the law requires.
        </p>
      </Section>

      <Section n="11" title="Changes">
        <p>
          We’ll post any changes here with a new effective date, and email you about important
          ones before they apply.
        </p>
      </Section>
    </LegalPage>
  );
}
