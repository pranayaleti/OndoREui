import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { MortgageLicenseNotice } from "./mortgage-license-notice"
import { findLicenseClaims } from "@/lib/license-claims"

describe("MortgageLicenseNotice", () => {
  it("says the mortgage license is not active and the loan pages are not an offer to lend", () => {
    const { container } = render(<MortgageLicenseNotice />)
    expect(screen.getByRole("complementary", { name: "Mortgage license status" })).toBeInTheDocument()
    expect(container.textContent).toContain(
      "My mortgage license isn't active yet. These guides and calculators are here to help you learn, and they aren't an offer to lend or a loan approval.",
    )
    expect(screen.getByRole("link", { name: "Licensing status" })).toHaveAttribute("href", "/licensing/")
    expect(findLicenseClaims(container.innerHTML, "html")).toEqual([])
  })

  it("renders nothing once the mortgage license is live", () => {
    const { container } = render(<MortgageLicenseNotice live />)
    expect(container).toBeEmptyDOMElement()
  })
})
