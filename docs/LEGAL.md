# Legal pages — review sheet

Drafts written by Claude for review by a lawyer. **Not legal advice.** The
pages are live at `/terms`, `/privacy` and `/guidelines`. They show a "Draft
— under legal review" notice until `REVIEWED` is set to `true` in
`src/lib/legal.ts`.

## 1. Placeholders to fill in (`src/lib/legal.ts`)

They render highlighted on the pages.

- [x] Effective date: November 29, 2026
- [x] Contact: **no public email.** General contact, support, disputes and
      legal notices, privacy requests and reports all go through `/inquire`
      (saved to Supabase → `inquiries`). Postal address for legal notices:
      777 Alameda Street, Los Angeles, CA 90021
- [x] Courts: Los Angeles County
- [ ] **DMCA designated agent:** registered at copyright.gov. The law requires
      the agent's name, address, **phone and email** to appear on the site
      exactly as registered. Enter them in `dmcaAgent`. A copyright-only
      address is fine.
- [ ] Link to a Shipping & Returns policy (the page doesn't exist yet)

## 2. Decisions taken by default (confirm or change)

Entity confirmed by Michael: **MYKLE LLC, California**, described on the
pages as "a California limited liability company".

Michael confirmed these defaults:

- **Refunds:** none and no partial months; access to the end of the paid period.
- **Minimum age:** 18.
- **Create outputs:** owned by the member; SLWLRNR takes only the licence to
  process uploads.
- **Learn licence:** personal study, plus printing for teaching your own
  students. No resale, posting or redistribution.
- **If the service closes:** unused paid membership time is refunded (Terms §12).
- **Price changes:** at least 30 days' notice by email.
- **Liability cap:** the greater of 12 months' payments or $50.
- **Disputes:** California law, courts in the chosen county, small claims
  allowed. **No arbitration clause or class-action waiver.** Ask the lawyer
  whether one is wanted.

## 3. Questions for the lawyer

- Is the California Automatic Renewal Law covered? What's in place:
  - disclosure on the subscribe button and on Stripe Checkout;
  - online cancellation through the Stripe Customer Portal;
  - the acknowledgment email needs Stripe's customer emails switched on (see §4).
- CCPA/CPRA thresholds: almost certainly not met yet. Is the privacy wording
  right for a small business that may grow?
- EU and UK visitors: is the GDPR wording enough, or is a fuller section wanted
  (lawful bases, representative)?
- The SDXL licence (CreativeML Open RAIL++-M) pass-through: does the summary in
  Terms §06, plus the link, satisfy the licence's requirement to pass on its
  use restrictions?
- Copyright of machine-generated images: is the wording in Terms §06 right?
- CSAM reporting duty (18 U.S.C. § 2258A): should SLWLRNR register with
  NCMEC's CyberTipline now, and is the internal procedure adequate?
- Prints: do Shopify's own store policies duplicate or conflict with Terms §04?

## 4. Settings outside the code

- [ ] **Stripe:** Settings → Business → Public details: add the Terms and
      Privacy URLs.
- [ ] **Stripe:** Settings → Billing → Subscriptions and emails: turn on
      receipts and trial-ending reminders (the renewal acknowledgment).
- [ ] **Google Cloud:** OAuth consent screen: add the Privacy Policy and Terms
      URLs (required for branding verification).
- [ ] **Shopify:** Settings → Policies: refund, shipping, privacy and terms.
      Make them consistent with these pages, or link to them.
- [ ] **Inquire notifications:** messages are saved to Supabase but don't email
      anyone yet. Add an email notification when transactional email is set up
      (see LAUNCH.md). Until then, check Supabase → Table Editor → `inquiries`.

**Michael has asked to be reminded of §4, with step-by-step instructions,
when we get to these settings.**

## Where things live

| | |
|---|---|
| Facts and placeholders | `src/lib/legal.ts` |
| Page layout | `src/components/legal.tsx` |
| Pages | `src/app/terms`, `src/app/privacy`, `src/app/guidelines` |
| Renewal disclosure | `src/components/paywall.tsx`, `custom_text` in `src/app/api/billing/checkout/route.ts` |
| Consent line | `src/app/signin/signin-form.tsx` |
