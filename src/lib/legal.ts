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
  venueCounty: "Los Angeles County",
  effectiveDate: "November 29, 2026",

  // No public email: general contact, disputes, privacy requests and reports
  // all go through the Inquire form (/inquire?topic=…).
  postalAddress: "777 Alameda Street, Los Angeles, CA 90021",

  // The DMCA requires the designated agent's name, postal address, phone
  // AND email to be shown publicly, exactly as registered at copyright.gov.
  dmcaAgent: {
    name: "[Agent name, as registered]",
    address: "777 Alameda Street, Los Angeles, CA 90021", // confirm it matches the registration
    phone: "[Agent phone, as registered]",
    email: "[Agent email, as registered]",
  },

  minimumAge: 18,

  modelLicence: {
    name: "CreativeML Open RAIL++-M",
    url: "https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0/blob/main/LICENSE.md",
  },
} as const;

export const isPlaceholder = (v: string) => v.startsWith("[") && v.endsWith("]");
