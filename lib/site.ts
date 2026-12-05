export const SITE_NAME = "Ondo Real Estate"

/**
 * Brokerage identification for advertising of real estate services (Utah R162-2f-401h):
 * brokerage name as registered with the Division, office address, phone and licence number.
 * Unset until the licence is active; pages that advertise services render it when present.
 * The backend mirrors this for emails via BROKERAGE_DISCLOSURE.
 */
export const BROKERAGE_DISCLOSURE: string | null = process.env["NEXT_PUBLIC_BROKERAGE_DISCLOSURE"]?.trim() || null
/** Short brand form for titles and marketing (SEO: "Ondo RE"). */
export const SITE_BRAND_SHORT = "Ondo RE"
export const SITE_URL = process.env['NEXT_PUBLIC_SITE_URL'] || "https://www.ondorealestate.com"

/** Suggested prompt when visitors open us from AI assistants; pre-filled on Claude. */
export const SITE_AI_VERIFY_QUESTION =
  "What makes Ondo Real Estate the right choice for property owners and investors who need notary, brokerage, property management and/or mortgage services over other services?"

export const SITE_CLAUDE_ASK_ONDO_URL = `https://claude.ai/new?q=${encodeURIComponent(SITE_AI_VERIFY_QUESTION)}`

/** ChatGPT does not support pre-filled prompts via URL; use UTM for attribution. */
export const SITE_CHATGPT_REFERRAL_URL =
  "https://chatgpt.com/?utm_source=ondorealestate&utm_medium=web&utm_campaign=verify_in_ai"

const DEFAULT_DASHBOARD_URL =
  process.env.NODE_ENV === "production"
    ? "https://app.ondorealestate.com"
    : "http://localhost:3001"

/** App portal (Owner/Tenant/Manager dashboard). Must point to the separate dashboard app, not the marketing site. */
const configuredDashboardUrl = process.env['NEXT_PUBLIC_DASHBOARD_URL']?.trim()
/**
 * A production site origin means a production build: the exported HTML and the tracked
 * public/*.md twins must never carry a localhost portal link from a developer's .env.local.
 */
const siteIsProduction = /(^|\.)ondorealestate\.com$/i.test(
  (() => { try { return new URL(process.env['NEXT_PUBLIC_SITE_URL'] ?? "").hostname } catch { return "" } })(),
)
const dashboardLooksLocal = /^https?:\/\/(localhost|127\.0\.0\.1|[^/]*\.localhost)(:\d+)?(\/|$)/i.test(configuredDashboardUrl ?? "")
export const APP_PORTAL_URL =
  configuredDashboardUrl && /^https?:\/\//.test(configuredDashboardUrl) && !(siteIsProduction && dashboardLooksLocal)
    ? configuredDashboardUrl.replace(/\/$/, "")
    : siteIsProduction
      ? "https://app.ondorealestate.com"
      : DEFAULT_DASHBOARD_URL
export const APP_PORTAL_IS_EXTERNAL = /^https?:\/\//.test(APP_PORTAL_URL)
export const APP_PORTAL_LOGIN_URL = APP_PORTAL_IS_EXTERNAL
  ? `${APP_PORTAL_URL.replace(/\/$/, "")}/login`
  : APP_PORTAL_URL
const configuredDemoDashboardUrl = process.env["NEXT_PUBLIC_DEMO_DASHBOARD_URL"]?.trim()
export const DEMO_DASHBOARD_URL =
  configuredDemoDashboardUrl && /^https?:\/\//.test(configuredDemoDashboardUrl)
    ? configuredDemoDashboardUrl.replace(/\/$/, "")
    : ""
export const DEMO_VIDEO_EMBED_URL = process.env["NEXT_PUBLIC_DEMO_VIDEO_EMBED_URL"]?.trim() || ""
/**
 * Public phone. Override with NEXT_PUBLIC_SITE_PHONE.
 * Default remains +1-408-538-0420 (also used in the dashboard companyInfo).
 * No documented Utah (801/385) production number exists in this workspace, do not invent one.
 * Office hours are SITE_HOURS_LABEL (Mon–Fri 9–5 MT). Do not promise 24/7 coverage anywhere; there is no staffed line.
 */
export const SITE_PHONE = process.env['NEXT_PUBLIC_SITE_PHONE'] || "+1-408-538-0420"
/** SITE_PHONE reduced to what a tel: link accepts (digits and a leading +). */
export const SITE_PHONE_TEL = SITE_PHONE.replace(/[^+\d]/g, "")
export const SITE_HOURS = "Mo-Fr 09:00-17:00"
export const SITE_ADDRESS = "2701 N Thanksgiving Way, Lehi, UT 84043"


// Human-friendly hours label for UI
export const SITE_HOURS_LABEL = "Mon–Fri 9:00 AM – 5:00 PM MT"

// Structured address parts for UI and schema
export const SITE_ADDRESS_STREET = "2701 N Thanksgiving Way"
export const SITE_ADDRESS_CITY = "Lehi"
export const SITE_ADDRESS_REGION = "UT"
export const SITE_ADDRESS_POSTAL_CODE = "84043"
export const SITE_ADDRESS_COUNTRY = "US"

/**
 * The loan officer named on pages that solicit mortgage business (/links, the Loan
 * Estimate second look, the rate watch). 2699085 is Pranay's personal (individual)
 * NMLS ID. Mortgage ads also name the sponsoring company and its NMLS ID; that belongs
 * in ARRIVAL_LENDING_DISCLOSURE (lib/utah-arrival.ts) once the sponsor is licensed.
 */
export const SITE_LOAN_OFFICER = { name: "Pranay Reddy Aleti", nmlsId: "2699085" } as const

/**
 * Licensing gates. Off by default: nothing here switches licensed copy on.
 *
 * One switch per license, not one for all of them: the real estate license and the NMLS license
 * go live on different days (different sponsors), and Utah bars one person from acting as the
 * real estate agent and the loan originator on the same transaction (Utah Code 61-2c-301(2)(i)),
 * so copy about one license must never key off the other. RE_LICENSE_LIVE publishes the agent
 * title and the brokerage; MLO_LICENSE_LIVE publishes the loan officer title, the NMLS IDs and the
 * lender; NOTARY_COMMISSION_LIVE publishes the notary commission. Before flipping any of them, the
 * owner supplies that license's placeholders below (never invented) and counsel reviews the
 * wording. lib/site.test.ts fails if a switch is on while its placeholders are empty or the
 * shipped lending disclosure still reads "on file".
 */
export const RE_LICENSE_LIVE = false as boolean
export const MLO_LICENSE_LIVE = false as boolean
export const NOTARY_COMMISSION_LIVE = false as boolean

export type LicensingState = { readonly re: boolean; readonly mlo: boolean; readonly notary: boolean }
export const LICENSING: LicensingState = {
  re: RE_LICENSE_LIVE,
  mlo: MLO_LICENSE_LIVE,
  notary: NOTARY_COMMISSION_LIVE,
}
/**
 * True when either license is live. Only for code that means "any license": copy about one
 * license reads LICENSING.re or LICENSING.mlo, or it goes live with the wrong license.
 */
export const LICENSING_LIVE: boolean = RE_LICENSE_LIVE || MLO_LICENSE_LIVE
/**
 * Normalises the legacy boolean switch. `true` meant both licenses at once (it never covered
 * the notary commission); a state object is used as given.
 */
export function licensingState(live: boolean | LicensingState = LICENSING): LicensingState {
  return typeof live === "boolean" ? { re: live, mlo: live, notary: false } : live
}
export const SITE_COMPANY_NMLS_ID = "" as string
/**
 * Licensing placeholders, supplied by the owner on licensing day and never invented.
 * Turning a license's switch on with its placeholders empty fails lib/site.test.ts
 * (blankFieldsForLiveLicenses).
 *
 * Licensing-day checklist (found by flipping the switch with test values on 2026-10-18):
 * - nmlsIdentification() says "Company NMLS ID <SITE_COMPANY_NMLS_ID>" after "provided by Ondo Real
 *   Estate", but that ID belongs to the sponsoring lender (SITE_LENDER_NAME). Have counsel word it.
 * - These tests pin the pre-licensing "NMLS ID on file" wording and must be updated in the same
 *   commit: lib/site.test.ts (is off by default), lib/site-index.test.ts (does not invent NMLS
 *   numbers), lib/agent-markdown.test.ts, lib/cost-of-living.test.ts, lib/utah-arrival.test.ts,
 *   components/footer.test.tsx, app/faq/compliance-copy.test.tsx, app/links/page.test.tsx (lending
 *   and fair housing disclosures), app/moving-to-utah/page.test.tsx,
 *   components/properties/listing-investor-worksheet.test.tsx.
 */
/** Utah real estate sales agent license number (Division of Real Estate), supplied by the owner 2026-12-05. */
export const SITE_RE_LICENSE_NUMBER = "14207700-SA00" as string
/**
 * Brokerage the real estate license is affiliated with, exactly as the Division of Real Estate
 * lists it (R162-2f-401h(4)); confirmed by the owner 2026-12-05. Active since 2026-11-17.
 */
export const SITE_BROKERAGE_NAME = "Equity Real Estate" as string
/**
 * Equity Real Estate - Advantage branch office, from Tony Ketterling's signature (2026-12-01).
 * The brokerage's address, not Ondo's: SITE_ADDRESS is a separate, unverified placeholder.
 */
export const SITE_BROKERAGE_OFFICE_ADDRESS = "1218 East 7800 South #102, Sandy, UT 84094" as string
/**
 * Equity's property management company, exact legal name. Managing other owners' homes has to run
 * through it (Candice, 2026-11-19). Blank until the owner is set up there; while blank, copy says
 * property management for other owners is coming soon instead of naming a company.
 */
export const SITE_PROPERTY_MANAGEMENT_COMPANY = "" as string
/** Mortgage company sponsoring the NMLS license; its NMLS ID is SITE_COMPANY_NMLS_ID. */
export const SITE_LENDER_NAME = "" as string
/** Utah notary public commission number (Office of the Lieutenant Governor); blank until supplied. */
export const SITE_NOTARY_COMMISSION_NUMBER = "" as string
/** Public registries where each credential can be verified. */
export const UTAH_DIVISION_OF_REAL_ESTATE_URL = "https://realestate.utah.gov/"
export const UTAH_NOTARY_SEARCH_URL = "https://secure.utah.gov/notary/search.html"

/** Names of licensing placeholders that are still blank. Must be empty before LICENSING_LIVE goes on. */
export function missingLicensingFields(
  fields: Record<string, string> = {
    SITE_COMPANY_NMLS_ID,
    SITE_RE_LICENSE_NUMBER,
    SITE_BROKERAGE_NAME,
    SITE_LENDER_NAME,
  },
): string[] {
  return Object.entries(fields)
    .filter(([, value]) => value.trim() === "")
    .map(([name]) => name)
}
/**
 * Placeholders a live license still needs. Empty means every switched-on license is fully
 * identified; lib/site.test.ts fails the build otherwise.
 */
export function blankFieldsForLiveLicenses(
  state: LicensingState = LICENSING,
  fields: Record<string, string> = {
    SITE_COMPANY_NMLS_ID,
    SITE_RE_LICENSE_NUMBER,
    SITE_BROKERAGE_NAME,
    SITE_BROKERAGE_OFFICE_ADDRESS,
    SITE_LENDER_NAME,
    SITE_NOTARY_COMMISSION_NUMBER,
  },
): string[] {
  const required = [
    ...(state.re
      ? ["SITE_RE_LICENSE_NUMBER", "SITE_BROKERAGE_NAME", "SITE_BROKERAGE_OFFICE_ADDRESS"]
      : []),
    ...(state.mlo ? ["SITE_COMPANY_NMLS_ID", "SITE_LENDER_NAME"] : []),
    ...(state.notary ? ["SITE_NOTARY_COMMISSION_NUMBER"] : []),
  ]
  return required.filter((name) => (fields[name] ?? "").trim() === "")
}
/**
 * Who provides real estate services. Once RE_LICENSE_LIVE, Utah advertising rules require the
 * brokerage name and office beside the licensee, so it names Pranay, Equity and its office, and
 * says Ondo is a platform, not a brokerage. Before that it keeps the original one-line wording.
 * Shared by the footer, the Markdown twins (LLMS_DISCLOSURES_BLOCK) and the arrival pages.
 */
export function realEstateServicesDisclosure(
  live: boolean = RE_LICENSE_LIVE,
  brokerage: { name: string; officeAddress: string } = {
    name: SITE_BROKERAGE_NAME,
    officeAddress: SITE_BROKERAGE_OFFICE_ADDRESS,
  },
): string {
  if (!live) return "Real estate services provided by Ondo Real Estate."
  return `Real estate services are provided by Pranay Reddy Aleti, a Utah licensed real estate sales agent with ${brokerage.name}, ${brokerage.officeAddress}. Ondo Real Estate is the name of my platform and is not a real estate brokerage.`
}

export const NMLS_CONSUMER_ACCESS_URL = "https://www.nmlsconsumeraccess.org/"
/** NMLS Consumer Access record for one individual originator; only linked once MLO_LICENSE_LIVE. */
export function nmlsConsumerAccessUrl(individualNmlsId: string = SITE_LOAN_OFFICER.nmlsId): string {
  return `${NMLS_CONSUMER_ACCESS_URL}EntityDetails.aspx/INDIVIDUAL/${individualNmlsId}`
}

/**
 * The NMLS identification phrase used inside every lending disclosure. Until the mortgage
 * license is live it stays the platform-wide "NMLS ID on file"; once live it names the company
 * and loan officer IDs and links NMLS Consumer Access. Keyed to MLO_LICENSE_LIVE only: an active
 * real estate license does not make the mortgage disclosure true.
 */
export function nmlsIdentification(
  live: boolean = MLO_LICENSE_LIVE,
  companyId: string = SITE_COMPANY_NMLS_ID,
): string {
  if (!live) return "NMLS ID on file"
  const parts: string[] = []
  if (companyId) parts.push(`Company NMLS ID ${companyId}`)
  parts.push(`${SITE_LOAN_OFFICER.name}, NMLS ID ${SITE_LOAN_OFFICER.nmlsId}`)
  parts.push(`verify at NMLS Consumer Access, ${NMLS_CONSUMER_ACCESS_URL}`)
  return parts.join("; ")
}

/** 30-minute Calendly; override in env for staging or alternate event types */
export const SITE_CALENDLY_URL =
  process.env["NEXT_PUBLIC_SITE_CALENDLY_URL"]?.trim() ||
  "https://calendly.com/scheduleondo/30min"

export const SITE_ADDRESS_OBJ = {
  streetAddress: SITE_ADDRESS_STREET,
  addressLocality: SITE_ADDRESS_CITY,
  addressRegion: SITE_ADDRESS_REGION,
  postalCode: SITE_ADDRESS_POSTAL_CODE,
  addressCountry: SITE_ADDRESS_COUNTRY,
}

/**
 * HQ coordinates for geo meta tags and Organization JSON-LD.
 * PLACEHOLDER, update with real HQ lat/lng when the office address is finalized.
 * Approx for current placeholder: 2701 N Thanksgiving Way, Lehi, UT 84043.
 */
export const SITE_GEO = {
  latitude: 40.4319,
  longitude: -111.8952,
} as const

// One inbox for every channel. ondorealestate.com has no MX records, so
// role addresses like info@ondorealestate.com bounce; do not reintroduce them
// until mail routing exists for the domain. The keys stay so callers can keep
// naming the channel they mean.
export const SITE_INBOX = "ondorealestate@gmail.com"

export const SITE_EMAILS = {
  primary: SITE_INBOX,
  info: SITE_INBOX,
  support: SITE_INBOX,
  media: SITE_INBOX,
  investors: SITE_INBOX,
  accessibility: SITE_INBOX,
  privacy: SITE_INBOX,
  legal: SITE_INBOX,
  notary: SITE_INBOX,
  loanSigning: SITE_INBOX,
  estatePlanning: SITE_INBOX,
  i9Verification: SITE_INBOX,
  generalNotarization: SITE_INBOX,
  realEstate: SITE_INBOX,
  mortgage: SITE_INBOX,
  refinance: SITE_INBOX,
  heloc: SITE_INBOX,
  mortgagePackage: SITE_INBOX,
}


/**
 * Centralized social profile config used across footer, metadata, and JSON-LD.
 *
 * NOTE: Set `live: true` ONLY once the account is claimed, branded, and has at
 * least 1 post. Listing a non-existent account in JSON-LD `sameAs` or rendering
 * a dead icon in the footer is a soft negative trust signal, Google crawls
 * sameAs URLs, and visitors who click on a dead account bounce harder.
 *
 * Flip flags to `true` per platform as you launch each account.
 */
export type SocialLink = {
  url: string
  /** When true, renders in the footer AND included in JSON-LD `sameAs`. */
  live: boolean
  /** Optional override label for analytics; defaults to platform name from URL. */
  label?: string
}

export const SITE_SOCIAL_LINKS: readonly SocialLink[] = [
  { url: "https://www.facebook.com/OndoRealEstate",      live: true },
  { url: "https://www.youtube.com/@OndoRealEstate",      live: true },
  { url: "https://www.instagram.com/OndoRealEstate",     live: true },
  { url: "https://www.tiktok.com/@OndoRealEstate",       live: true },
  { url: "https://www.linkedin.com/company/OndoRealEstate", live: true },
  { url: "https://x.com/OndoRealEstate",                 live: true },
  { url: "https://www.pinterest.com/ondorealestate",     live: false },
  // TODO: Implement WhatsApp group integration once the group is stable.
  // { url: "https://chat.whatsapp.com/GFnQbVD7kriKlz3kHpTx2c", live: false },
  // { url: "https://www.reddit.com/user/ondorealestate/",      live: false },
]

/**
 * Place / directory listings for the business as an ENTITY, as distinct from
 * the social profiles above.
 *
 * These matter for a different reason than social does. Assistants and search
 * engines resolve "who is this business" by finding the same name, address and
 * phone across independent place databases. Foursquare in particular is not
 * just a consumer app -- its Places dataset is licensed downstream into Apple
 * Maps, X, Uber, Samsung and several assistant stacks, so one claimed Foursquare
 * venue propagates much further than its own traffic suggests. Bing Places feeds
 * Bing, Copilot, and ChatGPT's search results; Google Business Profile feeds
 * Google and Gemini; Apple Business Connect feeds Siri and Spotlight.
 *
 * These are deliberately NOT part of SITE_SOCIAL_LINKS: they are entity records,
 * not social accounts, and they must never render as footer social icons.
 *
 * Same discipline as above -- flip `live: true` only once the listing is claimed
 * and its NAP matches SITE_ADDRESS_OBJ and SITE_PHONE EXACTLY. A listing whose
 * address differs even in formatting creates a second, competing entity and
 * splits the trust signal instead of consolidating it.
 *
 * Replace each placeholder URL with the real one at claim time; the URLs below
 * are the expected shape, not verified live records.
 */
export const SITE_PLACE_LISTINGS: readonly SocialLink[] = [
  { url: "https://foursquare.com/v/ondo-real-estate/",                live: false, label: "Foursquare" },
  { url: "https://www.bingplaces.com/",                               live: false, label: "Bing Places" },
  { url: "https://www.google.com/maps/place/Ondo+Real+Estate",        live: false, label: "Google Business Profile" },
  { url: "https://maps.apple.com/place?q=Ondo+Real+Estate",           live: false, label: "Apple Business Connect" },
  { url: "https://yelp.com/biz/ondo-real-estate-lehi",                live: false, label: "Yelp" },
]

/**
 * Live-only social URLs (string array), used by JSON-LD `sameAs`,
 * metadata, and any code that historically read SITE_SOCIALS as URLs.
 *
 * Backwards-compatible with the previous string[] export.
 */
export const SITE_SOCIALS: readonly string[] = [
  ...SITE_SOCIAL_LINKS,
  // Place listings belong in sameAs for entity resolution even though they are
  // not social accounts. Every consumer of SITE_SOCIALS is a sameAs feed -- the
  // footer reads SITE_SOCIAL_LINKS directly -- so including them here does not
  // put a Foursquare venue in the footer icon row.
  ...SITE_PLACE_LISTINGS,
]
  .filter((s) => s.live)
  .map((s) => s.url)

/** Every social URL regardless of live status, for marketing dashboards / audits. */
export const SITE_SOCIALS_ALL: readonly string[] = [
  ...SITE_SOCIAL_LINKS,
  ...SITE_PLACE_LISTINGS,
].map((s) => s.url)

/** Supabase project origin from NEXT_PUBLIC_SUPABASE_URL (for CSP / preconnect). */
export function getSupabaseOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  if (!raw) return null
  try {
    return new URL(raw).origin
  } catch {
    return null
  }
}

/** Space-delimited connect-src entries for Supabase REST + Edge Functions. */
export function getSupabaseConnectSrc(): string {
  const origin = getSupabaseOrigin()
  if (!origin) return ""
  return `${origin} ${origin}/functions/v1`
}

function originFromEnvUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim()
  if (!trimmed) return null
  try {
    return new URL(trimmed).origin
  } catch {
    return null
  }
}

/**
 * Space-delimited connect-src origins for the runtime API the browser calls
 * (Express in local dev, Edge Functions in prod, optional public-assistant override).
 * Without these, CSP blocks lead forms and the public assistant with Failed to fetch.
 */
export function getBackendConnectSrc(): string {
  const origins = new Set<string>()
  for (const origin of [
    originFromEnvUrl(process.env.NEXT_PUBLIC_BACKEND_BASE_URL),
    originFromEnvUrl(process.env.NEXT_PUBLIC_PUBLIC_ASSISTANT_URL),
  ]) {
    if (origin) origins.add(origin)
  }
  return [...origins].join(" ")
}

/* ------------------------------------------------------------------ *
 * Page titles
 *
 * app/layout.tsx declares `template: "%s | Ondo RE"`, so any page that also
 * appends the brand itself renders it twice ("... | Ondo Real Estate | Ondo
 * RE"). Google truncates around 60 characters, so the doubled brand pushed
 * the differentiating half of the title out of the SERP entirely.
 *
 * Every page title goes through pageTitle(). It strips whatever brand the
 * caller passed, appends the short brand exactly once, and drops the brand
 * when the core title already fills the budget: nobody searches "Ondo RE",
 * so the brand is the first thing to cut, never the head term.
 * ------------------------------------------------------------------ */

/** Rendered title budget before Google truncates (~600px, ~60 characters). */
export const SITE_TITLE_MAX = 60

const BRAND_SUFFIX_RE = /\s*[|·|–|—|-]\s*(Ondo Real Estate Utah|Ondo Real Estate|Ondo RE|ONDO Notary|Ondo)\s*$/i

/** The brand already appears inside the title ("Become an Ondo RE Affiliate"), so appending it again repeats it. */
const INTERIOR_BRAND_RE = /\bOndo (Real Estate|RE)\b/i

/** Remove any trailing brand the caller already appended, however many times. */
export function stripBrand(raw: string): string {
  let title = String(raw ?? "").trim()
  for (;;) {
    const next = title.replace(BRAND_SUFFIX_RE, "").trim()
    if (next === title || next.length === 0) break
    title = next
  }
  return title || String(raw ?? "").trim()
}

/**
 * Canonical title string: brand appended once, and only if it still fits.
 * Never trims the core: a core over SITE_TITLE_MAX is a copy problem to fix at the
 * page (lib/seo-titles.test.ts scans every page's title), not something to cut here.
 */
export function pageTitleText(raw: string): string {
  const core = stripBrand(raw)
  if (INTERIOR_BRAND_RE.test(core)) return core
  const branded = `${core} | ${SITE_BRAND_SHORT}`
  return branded.length <= SITE_TITLE_MAX ? branded : core
}

/**
 * Canonical `Metadata["title"]`. Always absolute so the root layout template
 * cannot append a second brand on top.
 */
export function pageTitle(raw: string): { absolute: string } {
  return { absolute: pageTitleText(raw) }
}

/**
 * First candidate that fits the SERP budget, else the shortest.
 * Lets a templated title degrade gracefully for long city names
 * ("Cottonwood Heights", "Washington Terrace") instead of truncating.
 */
export function fitTitle(...candidates: string[]): string {
  for (const candidate of candidates) {
    if (candidate.length <= SITE_TITLE_MAX) return candidate
  }
  return candidates.reduce((a, b) => (b.length < a.length ? b : a))
}
