import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { NotaryCommissionNotice } from "./notary-commission-notice"
import { findLicenseClaims } from "@/lib/license-claims"

describe("NotaryCommissionNotice", () => {
  it("says the notary commission is in progress and links the licensing page", () => {
    const { container } = render(<NotaryCommissionNotice />)
    expect(screen.getByRole("complementary", { name: "Notary commission status" })).toBeInTheDocument()
    expect(container.textContent).toContain(
      "My notary commission is in progress. These pages explain how notarization works, and I'll take notarizations once the commission is active.",
    )
    expect(screen.getByRole("link", { name: "Licensing status" })).toHaveAttribute("href", "/licensing/")
    expect(findLicenseClaims(container.innerHTML, "html")).toEqual([])
  })

  it("renders nothing once the commission is live", () => {
    const { container } = render(<NotaryCommissionNotice live />)
    expect(container).toBeEmptyDOMElement()
  })
})
