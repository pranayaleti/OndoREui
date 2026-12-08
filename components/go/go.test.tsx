import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react"
import type { GoPost } from "@/lib/go-funnel"

// Turnstile: a button that hands the form a token, and a configured site key.
vi.mock("@/components/go/turnstile", () => ({
  TURNSTILE_SITE_KEY: "test-site-key",
  Turnstile: ({ onToken }: { onToken: (t: string | null) => void }) => (
    <button type="button" onClick={() => onToken("tok")}>
      verify
    </button>
  ),
}))

const api = vi.hoisted(() => ({
  listPosts: vi.fn(),
  getPost: vi.fn(),
  logClick: vi.fn(),
  startLead: vi.fn(),
  finishLead: vi.fn(),
  recordEvent: vi.fn(),
}))
vi.mock("@/lib/go-funnel", async (orig) => ({ ...(await orig<typeof import("@/lib/go-funnel")>()), goApi: api }))

import { GoLeadForm } from "./go-lead-form"
import { GoLanding } from "./go-landing"
import { GoHub } from "./go-hub"

const TENANT: GoPost = {
  short_code: "lease-sandy",
  funnel: "tenant",
  brand: "ondo_pm",
  keyword: "LEASE",
  title: "3-bed townhome in Sandy",
  caption: "Fenced yard, garage. Comment LEASE.",
  permalink: null,
  thumbnail_url: null,
  target_url: "/properties/",
  created_at: "2026-12-06T00:00:00Z",
}
const BUYER: GoPost = { ...TENANT, short_code: "tour-draper", funnel: "buyer", brand: "equity_agent", keyword: "TOUR", title: "Draper tour" }

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset())
  api.logClick.mockResolvedValue({ ok: true })
})

describe("GoLeadForm", () => {
  it("step 1 sends the email with the Turnstile token, step 2 sends details and consent", async () => {
    api.startLead.mockResolvedValue({ ok: true, captureToken: "c".repeat(48) })
    api.finishLead.mockResolvedValue({
      ok: true,
      nextStep: { kind: "application", url: "https://www.ondorealestate.com/properties/", bookingUrl: "https://calendly.com/scheduleondo/30min" },
    })
    render(<GoLeadForm post={TENANT} visitorId="v_12345678" />)

    const email = screen.getByLabelText("Email")
    expect(email).toHaveAttribute("type", "email")
    expect(email).toHaveAttribute("autocomplete", "email")
    expect(email).toHaveAttribute("inputmode", "email")
    fireEvent.change(email, { target: { value: "ada@example.com" } })
    fireEvent.click(screen.getByText("verify"))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    await waitFor(() => expect(api.startLead).toHaveBeenCalledWith({
      code: "lease-sandy",
      visitorId: "v_12345678",
      turnstileToken: "tok",
      email: "ada@example.com",
    }))

    fireEvent.change(await screen.findByLabelText("Full name"), { target: { value: "Ada Lovelace" } })
    const phone = screen.getByLabelText("Mobile phone (optional)")
    expect(phone).toHaveAttribute("autocomplete", "tel")
    fireEvent.change(phone, { target: { value: "801-555-0100" } })
    const consent = screen.getByRole("checkbox")
    expect(consent).not.toBeChecked()
    expect(screen.getByText(/may call and text me at 801-555-0100.*about finding a rental/)).toBeInTheDocument()
    fireEvent.click(consent)
    fireEvent.change(screen.getByLabelText(/lease end/i), { target: { value: "2027-03-31" } })
    fireEvent.click(screen.getByRole("button", { name: "Send" }))

    await waitFor(() => expect(api.finishLead).toHaveBeenCalledWith({
      captureToken: "c".repeat(48),
      fullName: "Ada Lovelace",
      phone: "801-555-0100",
      leaseEndDate: "2027-03-31",
      smsConsent: true,
      consentVersion: "2026-10-14",
    }))
    expect(await screen.findByRole("link", { name: "Browse available rentals" })).toHaveAttribute("href", "https://www.ondorealestate.com/properties/")
    expect(screen.getByTitle(/book a time/i).getAttribute("src")).toContain("calendly.com/scheduleondo/30min")
  })

  it("does not record consent when no box is ticked, and phone-first hides nothing", async () => {
    api.startLead.mockResolvedValue({ ok: true, captureToken: "c".repeat(48) })
    api.finishLead.mockResolvedValue({ ok: true, nextStep: { kind: "booking", url: "https://c", bookingUrl: "https://calendly.com/x" } })
    render(<GoLeadForm post={TENANT} visitorId="v_12345678" />)
    fireEvent.click(screen.getByRole("button", { name: "Phone" }))
    const tel = screen.getByLabelText("Mobile phone")
    expect(tel).toHaveAttribute("inputmode", "tel")
    fireEvent.change(tel, { target: { value: "8015550100" } })
    fireEvent.click(screen.getByText("verify"))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    fireEvent.change(await screen.findByLabelText("Full name"), { target: { value: "Ada" } })
    fireEvent.click(screen.getByRole("button", { name: "Send" }))
    await waitFor(() => expect(api.finishLead).toHaveBeenCalled())
    expect(api.finishLead.mock.calls[0][0]).toMatchObject({ smsConsent: false })
    expect(api.finishLead.mock.calls[0][0]).not.toHaveProperty("consentVersion")
  })

  it("shows the server's field error and asks for a fresh Turnstile token", async () => {
    const { GoApiError } = await import("@/lib/go-funnel")
    api.startLead.mockRejectedValue(new GoApiError("Validation failed", 400, { email: ["Enter a valid email address"] }))
    render(<GoLeadForm post={TENANT} visitorId="v_12345678" />)
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "nope" } })
    fireEvent.click(screen.getByText("verify"))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    expect(await screen.findByRole("alert")).toHaveTextContent(/checking you're not a bot/)
  })

  it("a Calendly booking records one showing request", async () => {
    api.startLead.mockResolvedValue({ ok: true, captureToken: "c".repeat(48) })
    api.finishLead.mockResolvedValue({ ok: true, nextStep: { kind: "booking", url: "https://calendly.com/x", bookingUrl: "https://calendly.com/x" } })
    api.recordEvent.mockResolvedValue({ ok: true, recorded: true })
    render(<GoLeadForm post={TENANT} visitorId="v_12345678" />)
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.com" } })
    fireEvent.click(screen.getByText("verify"))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    fireEvent.change(await screen.findByLabelText("Full name"), { target: { value: "Ada" } })
    fireEvent.click(screen.getByRole("button", { name: "Send" }))
    await screen.findByRole("button", { name: "Request a showing" })

    const msg = { event: "calendly.event_scheduled", payload: { event: { uri: "https://api.calendly.com/scheduled_events/1" } } }
    await act(async () => {
      window.dispatchEvent(new MessageEvent("message", { origin: "https://evil.example", data: msg }))
      window.dispatchEvent(new MessageEvent("message", { origin: "https://calendly.com", data: msg }))
    })
    await waitFor(() => expect(api.recordEvent).toHaveBeenCalledTimes(1))
    expect(api.recordEvent).toHaveBeenCalledWith({
      captureToken: "c".repeat(48),
      type: "showing_request",
      meta: { via: "calendly", calendlyEventUri: "https://api.calendly.com/scheduled_events/1" },
    })
  })
})

describe("GoLanding", () => {
  it("logs the click with the comment ref and shows the post", async () => {
    window.history.replaceState(null, "", "/go/lease-sandy/?r=17912345678901234")
    api.getPost.mockResolvedValue(TENANT)
    render(<GoLanding />)
    expect(await screen.findByRole("heading", { name: "3-bed townhome in Sandy" })).toBeInTheDocument()
    expect(api.getPost).toHaveBeenCalledWith("lease-sandy")
    expect(api.logClick).toHaveBeenCalledWith(expect.objectContaining({ code: "lease-sandy", ref: "17912345678901234" }))
    expect(screen.getByText("Equal Housing Opportunity.")).toBeInTheDocument()
    expect(screen.queryByTestId("go-brokerage")).toBeNull()
  })

  it("keeps a buyer post off the page while the real estate license switch is off", async () => {
    window.history.replaceState(null, "", "/go/tour-draper/")
    api.getPost.mockResolvedValue(BUYER)
    render(<GoLanding />)
    expect(await screen.findByRole("heading", { name: /isn't active/ })).toBeInTheDocument()
    expect(api.logClick).not.toHaveBeenCalled()
    expect(document.body.textContent).not.toMatch(/Equity Real Estate|Draper tour/)
  })

  it("says the link is not active for an unknown code", async () => {
    window.history.replaceState(null, "", "/go/post/?c=nope-nope")
    const { GoApiError } = await import("@/lib/go-funnel")
    api.getPost.mockRejectedValue(new GoApiError("Not found", 404))
    render(<GoLanding />)
    expect(await screen.findByRole("heading", { name: /isn't active/ })).toBeInTheDocument()
  })
})

describe("GoHub", () => {
  it("lists live posts and offers only the chips that have posts", async () => {
    api.listPosts.mockResolvedValue([TENANT, BUYER, { ...TENANT, short_code: "rentcheck", funnel: "owner", keyword: "RENTCHECK", title: "Rent check" }])
    render(<GoHub />)
    expect(await screen.findByRole("link", { name: /3-bed townhome/ })).toHaveAttribute("href", "/go/lease-sandy/")
    expect(screen.queryByText("Draper tour")).toBeNull()
    expect(screen.queryByRole("button", { name: "Buy" })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Own" }))
    expect(screen.queryByRole("link", { name: /3-bed townhome/ })).toBeNull()
    expect(screen.getByRole("link", { name: /Rent check/ })).toBeInTheDocument()
  })
})
