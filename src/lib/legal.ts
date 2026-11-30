/**
 * Facts the legal pages depend on. One place to change them.
 *
 * Values in [brackets] are placeholders: they render highlighted on the
 * pages so they can't be missed. Fill them in, then have a lawyer review the
 * pages and set REVIEWED to true (which removes the "draft" notice).
 */
export const LEGAL = {
  REVIEWED: false,

  entity: "MYKLE LLC",
  entityDescription: "a California limited liability company",
  state: "California",
  venueCounty: "[County]", // courts for disputes, e.g. "Los Angeles County"
  effectiveDate: "[Effective date]",

  contactEmail: "[hello@slwlrnr.art]",
  privacyEmail: "[privacy@slwlrnr.art]",
  reportEmail: "[report@slwlrnr.art]", // content reports
  postalAddress: "[Postal address for legal notices]",

  dmcaAgent: {
    name: "[Designated agent name]",
    email: "[copyright@slwlrnr.art]",
    address: "[Agent postal address]",
    // Register at https://www.copyright.gov/dmca-directory/ ($6, renew every 3 years).
  },

  minimumAge: 18,

  modelLicence: {
    name: "CreativeML Open RAIL++-M",
    url: "https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0/blob/main/LICENSE.md",
  },
} as const;

export const isPlaceholder = (v: string) => v.startsWith("[") && v.endsWith("]");
