/**
 * Instagram comment-to-lead funnel: /go/ hub and /go/<code>/ landing pages.
 *
 * The site is a static export, so post data and every write go through the lead-capture
 * Edge Function (OndoREBackend supabase/functions/lead-capture). No Supabase key ships in
 * the browser. Setup: OndoREBackend docs/instagram-lead-engine.md.
 */
import { edgeFunctionUrl } from "@/lib/backend"
import { QR_PLACEMENTS } from "@/lib/qr-placements"
import { LICENSING, SITE_BROKERAGE_NAME, SITE_NAME, type LicensingState } from "@/lib/site"
import { LISTING_STEERING_RE } from "@/lib/fair-housing-steering"

export type Funnel = "buyer" | "tenant" | "owner" | "general"
export type Brand = "equity_agent" | "ondo_pm"

export type GoPost = {
  short_code: string
  funnel: Funnel
  brand: Brand
  keyword: string
  title: string | null
  caption: string | null
  permalink: string | null
  thumbnail_url: string | null
  target_url: string
  created_at: string
}

export type NextStep = { kind: "booking" | "application" | "estimate"; url: string; bookingUrl: string }

/**
 * Short codes that can never be a post: the printed QR placements (app/go/[placement]) and the
 * landing shell route. Mirrors the ig_posts_short_code_format CHECK in OndoREBackend migration
 * 20261207055420_instagram_lead_funnel.sql; lib/go-funnel.test.ts pins both lists.
 */
export const RESERVED_GO_CODES: readonly string[] = [...QR_PLACEMENTS.map(({ id }) => id), "post"]

export const SHORT_CODE_RE = /^[a-z0-9][a-z0-9-]{2,31}$/

/** Hub filter chips, in display order. */
export const GO_FILTERS = [
  { id: "all", label: "All", funnels: null },
  { id: "buy", label: "Buy", funnels: ["buyer"] },
  { id: "rent", label: "Rent", funnels: ["tenant"] },
  { id: "own", label: "Own", funnels: ["owner"] },
] as const satisfies ReadonlyArray<{ id: string; label: string; funnels: readonly Funnel[] | null }>
export type GoFilterId = (typeof GO_FILTERS)[number]["id"]

/**
 * Who a post's page is from. equity_agent pages advertise Pranay's real estate services, so
 * Utah R162-2f-401h requires the brokerage name on them. ondo_pm is Ondo's own rentals; its
 * display name is kept here so the property management branding can change in one place.
 */
export const BRAND_DISPLAY: Record<Brand, { name: string; brokerage: string | null }> = {
  equity_agent: { name: "Pranay Reddy Aleti", brokerage: SITE_BROKERAGE_NAME },
  ondo_pm: { name: SITE_NAME, brokerage: null },
}

/**
 * Buyer and agent-branded posts advertise real estate services, which stays off until
 * RE_LICENSE_LIVE (lib/site.ts). Their content is fetched at runtime, so the post-build
 * license scanner never sees it: this gate is what keeps them off the site.
 */
export function isPostLive(post: Pick<GoPost, "funnel" | "brand">, licensing: LicensingState = LICENSING): boolean {
  if (post.funnel === "buyer" || post.brand === "equity_agent") return licensing.re
  return true
}

/** Caption shown on the page only when it passes the fair housing steering screen. */
export function displayCaption(caption: string | null | undefined): string | null {
  const text = caption?.trim()
  if (!text) return null
  return LISTING_STEERING_RE.test(text) ? null : text
}

/** Text consent topic per funnel; mirrors OndoREBackend lead-capture-logic.ts FUNNEL_CONSENT_TOPIC. */
export const FUNNEL_CONSENT_TOPIC: Record<Funnel, string> = {
  buyer: "your home search",
  tenant: "finding a rental",
  owner: "your rent estimate request",
  general: "your request",
}

/** The hot action a booking (or the direct button) records, per funnel. */
export function hotActionFor(funnel: Funnel): "showing_request" | "call_request" {
  return funnel === "owner" || funnel === "general" ? "call_request" : "showing_request"
}

/** The post code from /go/<code>/ (via the Cloudflare rewrite) or /go/post/?c=<code>. */
export function codeFromLocation(pathname: string, search: string): string | null {
  const fromQuery = new URLSearchParams(search).get("c")
  const segment = pathname.replace(/\/+$/, "").split("/").filter(Boolean)
  const fromPath = segment[0] === "go" && segment[1] && segment[1] !== "post" ? segment[1] : null
  const code = (fromQuery ?? fromPath ?? "").toLowerCase()
  return SHORT_CODE_RE.test(code) && !RESERVED_GO_CODES.includes(code) ? code : null
}

/** Instagram comment id from ?r= (digits, letters, underscore), or null. */
export function commentRefFromSearch(search: string): string | null {
  const r = new URLSearchParams(search).get("r")
  return r && /^[0-9A-Za-z_]{1,64}$/.test(r) ? r : null
}

export const VISITOR_ID_KEY = "ondo.visitor_id.v1"

/**
 * First-party visitor id in localStorage (no cookies, so Instagram's in-app browser and
 * third-party cookie blocking do not matter). Falls back to a per-page id when storage is blocked.
 */
export function getVisitorId(storage: Pick<Storage, "getItem" | "setItem"> | null = safeLocalStorage()): string {
  const fresh = () => `v_${crypto.randomUUID().replace(/-/g, "")}`
  if (!storage) return fresh()
  try {
    const existing = storage.getItem(VISITOR_ID_KEY)
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing
    const id = fresh()
    storage.setItem(VISITOR_ID_KEY, id)
    return id
  } catch {
    return fresh()
  }
}

function safeLocalStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null
  } catch {
    return null
  }
}

/** Calendly's embed posts `calendly.event_scheduled` to the parent page; returns the event URI. */
export function calendlyScheduledEventUri(origin: string, data: unknown): string | null {
  if (!/^https:\/\/([a-z0-9-]+\.)?calendly\.com$/.test(origin)) return null
  if (!data || typeof data !== "object") return null
  const d = data as { event?: unknown; payload?: { event?: { uri?: unknown } } }
  if (d.event !== "calendly.event_scheduled") return null
  const uri = d.payload?.event?.uri
  return typeof uri === "string" && uri.startsWith("https://") ? uri.slice(0, 300) : "scheduled"
}

/** Inline Calendly iframe URL; embed_domain makes Calendly post events to this page. */
export function calendlyEmbedUrl(bookingUrl: string, host: string, prefill?: { name?: string; email?: string }): string {
  const url = new URL(bookingUrl)
  url.searchParams.set("embed_domain", host)
  url.searchParams.set("embed_type", "Inline")
  url.searchParams.set("hide_gdpr_banner", "1")
  if (prefill?.name) url.searchParams.set("name", prefill.name)
  if (prefill?.email) url.searchParams.set("email", prefill.email)
  return url.toString()
}

// ------------------------------------------------------------------ API client

export class GoApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string[]> = {},
  ) {
    super(message)
  }
}

const base = () => edgeFunctionUrl("lead-capture")

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${base()}${path}`, {
      ...init,
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    })
  } catch {
    throw new GoApiError("We couldn't reach the server. Check your connection and try again.", 0)
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; details?: Record<string, string[]> } & T
  if (!res.ok) {
    throw new GoApiError(body.error ?? "Something went wrong. Please try again.", res.status, body.details ?? {})
  }
  return body
}

const post = <T>(path: string, payload: unknown) => call<T>(path, { method: "POST", body: JSON.stringify(payload) })

export const goApi = {
  listPosts: () => call<{ posts: GoPost[] }>("/posts").then((r) => r.posts),
  getPost: (code: string) => call<{ post: GoPost }>(`/posts/${encodeURIComponent(code)}`).then((r) => r.post),
  logClick: (p: { code: string; ref?: string; visitorId: string; referrer?: string }) => post<{ ok: true }>("/click", p),
  startLead: (p: { code: string; email?: string; phone?: string; visitorId: string; turnstileToken: string }) =>
    post<{ ok: true; captureToken: string }>("/lead", p),
  finishLead: (p: {
    captureToken: string
    fullName: string
    email?: string
    phone?: string
    leaseEndDate?: string
    propertyAddress?: string
    smsConsent: boolean
    consentVersion?: string
  }) => post<{ ok: true; nextStep: NextStep }>("/lead/details", p),
  recordEvent: (p: { captureToken: string; type: string; meta?: Record<string, string | number | boolean> }) =>
    post<{ ok: true; recorded: boolean }>("/event", p),
}
