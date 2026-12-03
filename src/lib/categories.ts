export type CategoryDef = { slug: string; name: string; blurb: string };

/** The eight launch divisions. Slugs match rows in the `categories` table. */
export const CATEGORIES: CategoryDef[] = [
  { slug: "education-scholarships", name: "Education and Scholarships", blurb: "Scholarships, fellowships, bursaries and admissions." },
  { slug: "global-jobs", name: "Global Jobs", blurb: "International, remote and visa-sponsored employment." },
  { slug: "grants-funding", name: "Grants and Funding", blurb: "NGO, business, research and community funding." },
  { slug: "travel-programmes", name: "Travel and International Programmes", blurb: "Conferences, exchanges, fellowships and volunteering." },
  { slug: "government-benefits", name: "Government Benefits", blurb: "Publicly documented social support programmes." },
  { slug: "tax-entitlements", name: "Tax and Financial Entitlements", blurb: "Refunds, credits, rebates and unclaimed funds." },
  { slug: "ngos-international-orgs", name: "NGOs and International Organisations", blurb: "UN, NGO and humanitarian opportunities." },
  { slug: "business-entrepreneurship", name: "Business and Entrepreneurship", blurb: "Accelerators, incubators and competitions." },
];
