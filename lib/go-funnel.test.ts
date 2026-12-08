import { afterEach, describe, expect, it, vi } from "vitest"
import {
  BRAND_DISPLAY,
  FUNNEL_CONSENT_TOPIC,
  RESERVED_GO_CODES,
  VISITOR_ID_KEY,
  calendlyEmbedUrl,
  calendlyScheduledEventUri,
  codeFromLocation,
  commentRefFromSearch,
  displayCaption,
  getVisitorId,
  goApi,
  hotActionFor,
  isPostLive,
} from "./go-funnel"

describe("reserved /go codes", () => {
  it("matches the ig_posts CHECK in OndoREBackend migration 20261207055420", () => {
    // If a QR placement is added, add it to the backend CHECK constraint too (new migration).
    expect([...RESERVED_GO_CODES].sort()).toEqual(
      ["card", "sign", "flyer", "openhouse", "office", "web", "email", "post"].sort(),
    )
  })
})

describe("codeFromLocation", () => {
  it("reads /go/<code>/ (Cloudflare rewrite) and lowercases it", () => {
    expect(codeFromLocation("/go/Lease-Sandy/", "?r=123")).toBe("lease-sandy")
  })
  it("reads ?c= on the shell route", () => {
    expect(codeFromLocation("/go/post/", "?c=tour-draper")).toBe("tour-draper")
  })
  it("rejects reserved, malformed and missing codes", () => {
    expect(codeFromLocation("/go/card/", "")).toBeNull()
    expect(codeFromLocation("/go/post/", "")).toBeNull()
    expect(codeFromLocation("/go/post/", "?c=../x")).toBeNull()
    expect(codeFromLocation("/links/", "")).toBeNull()
  })
})

describe("commentRefFromSearch", () => {
  it("keeps an Instagram comment id and drops anything else", () => {
    expect(commentRefFromSearch("?r=17912345678901234")).toBe("17912345678901234")
    expect(commentRefFromSearch("?r=<script>")).toBeNull()
    expect(commentRefFromSearch("")).toBeNull()
  })
})

describe("isPostLive (real estate license gate)", () => {
  const off = { re: false, mlo: false, notary: false }
  const on = { re: true, mlo: false, notary: false }
  it("hides buyer and agent-branded posts until RE_LICENSE_LIVE", () => {
    expect(isPostLive({ funnel: "buyer", brand: "equity_agent" }, off)).toBe(false)
    expect(isPostLive({ funnel: "general", brand: "equity_agent" }, off)).toBe(false)
    expect(isPostLive({ funnel: "buyer", brand: "equity_agent" }, on)).toBe(true)
  })
  it("keeps Ondo's own rental posts live", () => {
    expect(isPostLive({ funnel: "tenant", brand: "ondo_pm" }, off)).toBe(true)
    expect(isPostLive({ funnel: "owner", brand: "ondo_pm" }, off)).toBe(true)
  })
  it("names the brokerage on agent pages only", () => {
    expect(BRAND_DISPLAY.equity_agent.brokerage).toBe("Equity Real Estate")
    expect(BRAND_DISPLAY.ondo_pm.brokerage).toBeNull()
  })
})

describe("displayCaption", () => {
  it("hides a caption that steers by occupant", () => {
    expect(displayCaption("3 bed in Sandy, perfect for young families")).toBeNull()
    expect(displayCaption("3 bed, 2 bath in Sandy. Fenced yard.")).toBe("3 bed, 2 bath in Sandy. Fenced yard.")
    expect(displayCaption("  ")).toBeNull()
  })
})

describe("funnel wiring", () => {
  it("consent topics match the backend and never offer to manage a home", () => {
    expect(FUNNEL_CONSENT_TOPIC).toEqual({
      buyer: "your home search",
      tenant: "finding a rental",
      owner: "your rent estimate request",
      general: "your request",
    })
    expect(Object.values(FUNNEL_CONSENT_TOPIC).join(" ")).not.toMatch(/manag/i)
  })
  it("owner and general bookings are call requests, the rest showing requests", () => {
    expect(hotActionFor("buyer")).toBe("showing_request")
    expect(hotActionFor("tenant")).toBe("showing_request")
    expect(hotActionFor("owner")).toBe("call_request")
  })
})

describe("getVisitorId", () => {
  it("creates once and reuses", () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    const a = getVisitorId(storage)
    expect(a).toMatch(/^v_[0-9a-f]{32}$/)
    expect(store.get(VISITOR_ID_KEY)).toBe(a)
    expect(getVisitorId(storage)).toBe(a)
  })
  it("still returns an id when storage throws (private mode)", () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked")
      },
      setItem: () => {},
    }
    expect(getVisitorId(storage)).toMatch(/^v_/)
    expect(getVisitorId(null)).toMatch(/^v_/)
  })
})

describe("Calendly", () => {
  it("accepts event_scheduled only from calendly.com", () => {
    const data = { event: "calendly.event_scheduled", payload: { event: { uri: "https://api.calendly.com/scheduled_events/1" } } }
    expect(calendlyScheduledEventUri("https://calendly.com", data)).toBe("https://api.calendly.com/scheduled_events/1")
    expect(calendlyScheduledEventUri("https://evil.example", data)).toBeNull()
    expect(calendlyScheduledEventUri("https://calendly.com.evil.example", data)).toBeNull()
    expect(calendlyScheduledEventUri("https://calendly.com", { event: "calendly.page_height" })).toBeNull()
  })
  it("builds the inline embed URL with prefill", () => {
    const url = new URL(calendlyEmbedUrl("https://calendly.com/scheduleondo/30min", "www.ondorealestate.com", { name: "Ada L", email: "a@b.co" }))
    expect(url.searchParams.get("embed_domain")).toBe("www.ondorealestate.com")
    expect(url.searchParams.get("name")).toBe("Ada L")
  })
})

describe("goApi", () => {
  afterEach(() => vi.unstubAllGlobals())
  it("surfaces the server's message and field errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Validation failed", details: { phone: ["Enter a valid phone number"] } }), { status: 400 }),
      ),
    )
    await expect(goApi.startLead({ code: "x-y-z", phone: "1", visitorId: "v_12345678", turnstileToken: "t" })).rejects.toMatchObject({
      status: 400,
      fields: { phone: ["Enter a valid phone number"] },
    })
  })
  it("reports a network failure in plain words", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")))
    await expect(goApi.listPosts()).rejects.toMatchObject({ status: 0 })
  })
})
