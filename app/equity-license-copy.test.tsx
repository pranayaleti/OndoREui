/**
 * The copy that goes live with the real estate license (Equity, Dec 2026 draft). Every switch in
 * lib/site.ts is off by default, so this file turns the real estate one on, leaves the mortgage
 * and notary ones off (today's real state), and fills the placeholders with test values.
 */
import { describe, it, expect, vi, beforeAll } from "vitest"
import { render, screen } from "@testing-library/react"

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}))

vi.mock("@/lib/site", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/site")>()),
  RE_LICENSE_LIVE: true,
  LICENSING: { re: true, mlo: false, notary: false },
  SITE_BROKERAGE_NAME: "Test Realty",
  SITE_RE_LICENSE_NUMBER: "RE-1234567",
}))

import AboutPage from "@/app/about/page"
import ContactPage from "@/app/contact/page"
import LicensingPage from "@/app/licensing/page"
import Footer from "@/components/footer"
import { FoundersNoteSection } from "@/components/landing/founders-note-section"
import { findLicenseClaims } from "@/lib/license-claims"

const RE_ONLY = { re: true, mlo: false, notary: false }

beforeAll(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

describe("copy once the real estate license is live", () => {
  it("homepage note names the brokerage and says the mortgage license and notary commission are not active", () => {
    const { container } = render(<FoundersNoteSection licensing={RE_ONLY} />)
    expect(container.textContent).toContain(
      "I'm a licensed Utah real estate agent with Test Realty. My mortgage license and notary commission aren't active yet, and the licensing page shows where each service stands.",
    )
    expect(screen.getByRole("link", { name: "licensing page" }).getAttribute("href")).toMatch(/^\/licensing\/?$/)
    const notaryLive = render(<FoundersNoteSection licensing={{ re: true, mlo: false, notary: true }} />)
    expect(notaryLive.container.textContent).toContain("My mortgage license isn't active yet, and the licensing page")
  })

  it("homepage note keeps the in-progress line while the switch is off", () => {
    const { container } = render(<FoundersNoteSection licensing={{ re: false, mlo: false, notary: false }} />)
    expect(container.textContent).toContain("Real estate and mortgage licensing and my notary commission are in progress.")
    expect(container.textContent).not.toMatch(/Test Realty/)
  })

  it("footer names the agent, brokerage and office, and says Ondo is not a brokerage", () => {
    const { container } = render(<Footer />)
    const text = container.textContent ?? ""
    expect(text).toContain("Real estate services are provided by Pranay Reddy Aleti, a Utah licensed real estate sales agent with")
    expect(text).toContain("1218 East 7800 South #102, Sandy, UT 84094")
    expect(text).toContain("Ondo Real Estate is the name of my platform and is not a real estate brokerage.")
    expect(text).not.toMatch(/Equal Housing Lender/)
  })

  it("about page says who you're working with and where each service stands", () => {
    const { container } = render(<AboutPage />)
    const text = container.textContent ?? ""
    expect(screen.getByRole("heading", { level: 2, name: "Who you're working with" })).toBeInTheDocument()
    expect(text).toContain("I work out of Equity Real Estate's Advantage branch in Sandy")
    expect(text).toContain("Buying and selling: I'm your agent, licensed with Test Realty.")
    // No PM company on file yet, so the safer line from the draft's note 4.
    expect(text).toContain("Property management: coming soon for other owners, through Equity's property management team.")
    expect(text).toContain("Mortgage: I've passed the mortgage loan originator exam, but my license isn't active yet.")
    // The notary commission is not live: it says so, and makes no notary claim.
    expect(text).toContain("Notary: my notary commission is in progress, and I'll take notarizations once it's active.")
    expect(text).not.toMatch(/commissioned notary public/)
    expect(text).not.toMatch(/Who runs Ondo/)
  })

  it("contact page intro names the brokerage and turns away loan applications", () => {
    const { container } = render(<ContactPage />)
    const text = container.textContent ?? ""
    expect(text).toContain("Send me a note and I'll get back to you within one business day.")
    expect(text).toContain("I'm a Utah licensed real estate agent with Test Realty.")
    expect(text).toContain("I'm not taking loan applications until my license is active.")
    expect(text).toContain("My notary commission is in progress, so notarizations start once it's active.")
  })

  it("licensing page lists the brokerage, office and both license numbers, and no lender line", () => {
    const { container } = render(<LicensingPage />)
    const text = container.textContent ?? ""
    expect(text).toMatch(
      /provided by Pranay Reddy Aleti, a Utah licensed\s+real estate sales agent affiliated with Test Realty,\s+1218 East 7800 South #102, Sandy, UT 84094\./,
    )
    expect(text).toMatch(/Agent license:\s+RE-1234567\. You can verify it with the/)
    // Owner's call (2026-12-05): Equity's own brokerage license number is not published.
    expect(text).not.toMatch(/Brokerage license|7613648/)
    expect(text).toContain("Property management for other owners is coming soon through Equity's property management team.")
    expect(text).toMatch(/takes effect January\s+1, 2027/)
    expect(text).not.toMatch(/while brokerage licensing is in progress|Equal Housing Lender/)
  })

  it("trips no mortgage or notary claim in the scanner with only the real estate switch on", () => {
    for (const ui of [<AboutPage key="a" />, <ContactPage key="c" />, <LicensingPage key="l" />, <Footer key="f" />]) {
      const { container, unmount } = render(ui)
      expect(findLicenseClaims(container.innerHTML, "html", RE_ONLY)).toEqual([])
      // The same pages would fail the build if the real estate switch were off.
      expect(findLicenseClaims(container.innerHTML, "html", { re: false, mlo: false, notary: false }).length).toBeGreaterThan(0)
      unmount()
    }
  })
})
