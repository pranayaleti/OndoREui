import { describe, it, expect, vi } from "vitest"
import { render, screen, within } from "@testing-library/react"

vi.mock("@/lib/site", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/site")>()),
  SITE_SOCIAL_LINKS: [
    { url: "https://www.instagram.com/OnDoRealEstate", live: true },
    { url: "https://www.facebook.com/OnDoRealEstate", live: false },
  ],
}))

import { UTAH_CITIES_SERVED } from "@/lib/social-proof-stats"
import LinksPage from "./page"
import { buildLinksPageIntro } from "@/lib/links-page"
import { LICENSING_LIVE } from "@/lib/site"

describe("/links page", () => {
  it("names the business in the page's one h1", () => {
    render(<LinksPage />)
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ondo Real Estate")
  })

  // Visitors arrive from a video of the founder, so who he is comes before the links.
  it("introduces the founder in his own words before the first link section", () => {
    render(<LinksPage />)
    const intro = screen.getByRole("heading", { level: 2, name: /hi, i'm pranay/i })
    const firstSection = screen.getByRole("heading", { level: 2, name: "Start here" })
    expect(intro.compareDocumentPosition(firstSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(intro.closest("section")).toHaveTextContent(/own and manage rental property myself/i)
  })

  // Owner's call: buying, selling and home loans lead, in the copy and in the tile order.
  // Until LICENSING_LIVE is on, the page must not call him an agent or loan officer.
  it("names the services without a license title or NMLS ID while licensing is pending", () => {
    const pending = buildLinksPageIntro(false).paragraphs[1]!
    const highlighted = pending.flatMap((segment) => (typeof segment === "string" ? [] : [segment.highlight]))
    expect(highlighted).toEqual(["owners", "buying", "selling", "home loans"])
    const text = pending.map((segment) => (typeof segment === "string" ? segment : segment.highlight)).join("")
    expect(text).not.toMatch(/NMLS #/)
    expect(text).not.toMatch(/as a utah real estate agent/i)
  })

  it("renders the intro that matches the licensing switch", () => {
    render(<LinksPage />)
    const intro = screen.getByRole("heading", { level: 2, name: /hi, i'm pranay/i }).closest("section")!
    if (LICENSING_LIVE) expect(intro).toHaveTextContent(/loan officer \(NMLS #2699085\)/)
    else expect(intro).not.toHaveTextContent(/NMLS #/)
  })

  // Once live: titles lead, and mortgage advertising names the originator's NMLS ID next to the loan officer claim.
  it("highlights his roles with the NMLS ID beside the loan officer title once licensing is live", () => {
    const live = buildLinksPageIntro(true)
    const roles = live.paragraphs[1]!
    const highlighted = roles.flatMap((segment) => (typeof segment === "string" ? [] : [segment.highlight]))
    expect(highlighted).toEqual([
      "real estate agent",
      "loan officer",
      "buy a home",
      "sell your home",
      "find the right home loan",
    ])
    const text = roles.map((segment) => (typeof segment === "string" ? segment : segment.highlight)).join("")
    expect(text).toMatch(/loan officer \(NMLS #2699085\)/)
  })

  // Each license goes live on its own day; the intro names only the live one.
  it("names only the live license while the other finalizes", () => {
    const join = (segments: readonly (string | { highlight: string })[]) =>
      segments.map((segment) => (typeof segment === "string" ? segment : segment.highlight)).join("")
    const agentOnly = join(buildLinksPageIntro({ re: true, mlo: false, notary: false }).paragraphs[1]!)
    expect(agentOnly).toMatch(/^As a Utah real estate agent, I help you buy a home and sell your home/)
    expect(agentOnly).toMatch(/while my loan officer license finalizes/)
    expect(agentOnly).not.toMatch(/NMLS #/)
    const loanOnly = join(buildLinksPageIntro({ re: false, mlo: true, notary: false }).paragraphs[1]!)
    expect(loanOnly).toMatch(/^As a loan officer \(NMLS #2699085\), I help you find the right home loan/)
    expect(loanOnly).toMatch(/while my real estate license finalizes/)
    expect(loanOnly).not.toMatch(/as a utah real estate agent/i)
  })

  it("links the Loan Estimate second look and the rate watch from Home loans", () => {
    render(<LinksPage />)
    const group = screen.getByRole("heading", { level: 2, name: "Home loans" }).closest("section")!
    expect(within(group).getByRole("link", { name: /second look/i })).toHaveAttribute("href", "/loans/second-look/")
    expect(within(group).getByRole("link", { name: /rate watch/i })).toHaveAttribute("href", "/refinance/watch/")
  })

  it("lists buying, then selling, then home loans right after Start here", () => {
    render(<LinksPage />)
    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)
    const start = headings.indexOf("Start here")
    expect(headings.slice(start, start + 4)).toEqual(["Start here", "Buying a home", "Selling a home", "Home loans"])
  })

  it("shows the same service-area and portfolio numbers as the homepage", () => {
    render(<LinksPage />)
    expect(screen.getByText(`${UTAH_CITIES_SERVED} Utah cities`)).toBeInTheDocument()
    expect(screen.getByText("Founded 2022")).toBeInTheDocument()
  })

  it("offers the founder's story and the company background in one place", () => {
    render(<LinksPage />)
    const heading = screen.getByRole("heading", { level: 2, name: "Get to know me" })
    const group = heading.closest("section")!
    expect(within(group).getByRole("link", { name: /read my story/i })).toHaveAttribute("href", "/founders-letter/")
    expect(within(group).getByRole("link", { name: /about ondo real estate/i })).toHaveAttribute("href", "/about/")
  })

  // On a phone, the booking button has to be on the first screen, before the intro.
  it("puts the booking button right under the contact actions, before the intro", () => {
    render(<LinksPage />)
    const booking = screen.getByRole("link", { name: /book a free 30-minute call/i })
    const call = screen.getByRole("link", { name: "Call Ondo" })
    const intro = screen.getByRole("heading", { level: 2, name: /hi, i'm pranay/i })
    expect(call.compareDocumentPosition(booking) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(booking.compareDocumentPosition(intro) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it("opens Start here with the quick message, then the 60-second matcher", () => {
    render(<LinksPage />)
    const start = screen.getByRole("heading", { level: 2, name: "Start here" }).closest("section")!
    const message = within(start).getByRole("button", { name: /send me a quick message/i })
    const matcher = within(start).getByRole("link", { name: /get matched/i })
    expect(message.compareDocumentPosition(matcher) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it("groups links under headings screen readers can jump between", () => {
    render(<LinksPage />)
    const heading = screen.getByRole("heading", { level: 2, name: "Rental owners" })
    const group = heading.closest("section")!
    expect(within(group).getByRole("link", { name: /free rent estimate/i })).toHaveAttribute(
      "href",
      "/whats-my-home-worth/",
    )
  })

  // ClickTracker (app/layout.tsx) turns these attributes into GA4 events.
  it("tags every button, social profile and contact tap for analytics", () => {
    render(<LinksPage />)
    const booking = screen.getByRole("link", { name: /book a free 30-minute call/i })
    expect(booking).toHaveAttribute("data-analytics-event", "links_click")
    expect(booking).toHaveAttribute("data-analytics-category", "links_page")
    expect(booking).toHaveAttribute("data-analytics-label", "book-call")
    expect(screen.getByRole("link", { name: /buy a home in utah/i })).toHaveAttribute("data-analytics-label", "buy")
    const instagram = screen.getByRole("link", { name: "Ondo on Instagram" })
    expect(instagram).toHaveAttribute("data-analytics-event", "social_click")
    expect(instagram).toHaveAttribute("data-analytics-label", "instagram")
    const text = screen.getByRole("link", { name: "Text Ondo" })
    expect(text).toHaveAttribute("data-analytics-event", "contact_click")
    expect(text).toHaveAttribute("data-analytics-label", "text")
  })

  it("opens outside links in a new tab without handing them this window", () => {
    render(<LinksPage />)
    const booking = screen.getByRole("link", { name: /book a free 30-minute call/i })
    expect(booking).toHaveAttribute("href", "https://calendly.com/scheduleondo/30min")
    expect(booking).toHaveAttribute("target", "_blank")
    expect(booking).toHaveAttribute("rel", "noopener noreferrer")
  })

  it("carries the bio's campaign into the Calendly booking link", () => {
    window.history.replaceState({}, "", "/links/?utm_source=instagram&utm_medium=bio&utm_campaign=fall")
    try {
      render(<LinksPage />)
      const booking = screen.getByRole("link", { name: /book a free 30-minute call/i })
      const url = new URL(booking.getAttribute("href")!)
      expect(url.origin + url.pathname).toBe("https://calendly.com/scheduleondo/30min")
      expect(url.searchParams.get("utm_source")).toBe("instagram")
      expect(url.searchParams.get("utm_medium")).toBe("bio")
      expect(url.searchParams.get("utm_campaign")).toBe("fall")
      expect(url.searchParams.get("utm_content")).toBe("links_page")
    } finally {
      window.history.replaceState({}, "", "/")
    }
  })

  // AttributionCapture keeps UTMs in sessionStorage, which a noopener tab does not inherit.
  it("keeps site links in the same tab so social attribution carries into lead forms", () => {
    render(<LinksPage />)
    const buy = screen.getByRole("link", { name: /buy a home in utah/i })
    expect(buy).toHaveAttribute("href", "/buy/")
    expect(buy).not.toHaveAttribute("target")
  })

  // Owner's call: profiles sit up top like a Linktree header, before any link section.
  it("shows the social profiles above the first link section", () => {
    render(<LinksPage />)
    const instagram = screen.getByRole("link", { name: "Ondo on Instagram" })
    const firstSection = screen.getByRole("heading", { level: 2, name: "Start here" })
    expect(instagram.compareDocumentPosition(firstSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  // QR scans land here; saving the contact is how a scan turns into a lasting lead.
  it("offers call, text, email and save-contact above Start here", () => {
    render(<LinksPage />)
    const save = screen.getByRole("link", { name: /save contact/i })
    expect(save).toHaveAttribute("href", "/ondo-real-estate.vcf")
    expect(save).toHaveAttribute("data-analytics-event", "contact_click")
    expect(save).toHaveAttribute("data-analytics-label", "save_contact")
    const firstSection = screen.getByRole("heading", { level: 2, name: "Start here" })
    for (const name of ["Call Ondo", "Text Ondo", "Email Ondo"]) {
      const action = screen.getByRole("link", { name })
      expect(action.compareDocumentPosition(firstSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  })

  it("offers email, a call, a text, and each live social profile", () => {
    render(<LinksPage />)
    expect(screen.getByRole("link", { name: "Email Ondo" })).toHaveAttribute(
      "href",
      "mailto:ondorealestate@gmail.com",
    )
    expect(screen.getByRole("link", { name: "Call Ondo" })).toHaveAttribute("href", "tel:+14085380420")
    expect(screen.getByRole("link", { name: "Text Ondo" })).toHaveAttribute("href", "sms:+14085380420")
    expect(screen.getByRole("link", { name: "Ondo on Instagram" })).toHaveAttribute(
      "href",
      "https://www.instagram.com/OnDoRealEstate",
    )
    expect(screen.queryByRole("link", { name: "Ondo on Facebook" })).not.toBeInTheDocument()
  })

  // The page advertises loans and drops the global footer, so it carries its own disclosures.
  it("carries the lending and fair housing disclosures the global footer normally provides", () => {
    render(<LinksPage />)
    expect(screen.getByText(/equal housing opportunity/i)).toBeInTheDocument()
    expect(screen.getByText(/nmls id on file/i)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /licensing/i })).toHaveAttribute("href", "/licensing/")
  })
})
