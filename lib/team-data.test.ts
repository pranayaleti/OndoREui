import { describe, it, expect } from "vitest"
import { FOUNDER_PROFILE_PATH, FOUNDER_SLUG, founderRoleLabel, getFounder } from "./team-data"
import { MLO_LICENSE_LIVE, SITE_BROKERAGE_NAME, SITE_COMPANY_NMLS_ID, SITE_LENDER_NAME, SITE_RE_LICENSE_NUMBER } from "./site"

describe("founder record", () => {
  it("is the listed team member with a profile path under /about/team/", () => {
    const founder = getFounder()
    expect(founder.slug).toBe(FOUNDER_SLUG)
    expect(founder.name).toBe("Pranay Reddy Aleti")
    expect(FOUNDER_PROFILE_PATH).toBe("/about/team/pranay-reddy-aleti/")
    expect(founder.image).toBe("/founder-image.webp")
    expect(founder.areaServed).toEqual(["Salt Lake County", "Utah County", "Davis County", "Weber County"])
    expect(founder.sameAs).toEqual([])
  })

  it("carries the NMLS ID and the site's licensing values, the lender blank until the mortgage license", () => {
    expect(getFounder().licenses).toEqual({
      realEstate: { number: SITE_RE_LICENSE_NUMBER, brokerageName: SITE_BROKERAGE_NAME },
      mortgage: { nmlsId: "2699085", lenderName: SITE_LENDER_NAME, lenderNmlsId: SITE_COMPANY_NMLS_ID },
    })
    // The real estate values are filled (owner, 2026-12-05) while RE_LICENSE_LIVE is still off: what
    // keeps them off the pages is each page's switch, and the build's license-claim scan on the number.
    if (!MLO_LICENSE_LIVE) expect(getFounder().licenses?.mortgage).toEqual({ nmlsId: "2699085", lenderName: "", lenderNmlsId: "" })
  })

  it("adds the license titles to the role line only when live", () => {
    expect(founderRoleLabel(false)).toBe("Founder, Ondo Real Estate")
    expect(founderRoleLabel(false)).not.toMatch(/agent|loan officer/i)
    expect(founderRoleLabel(true)).toBe("Founder · Utah real estate agent and loan officer")
  })

  it("shows one title when only one license is live, and none for the notary commission alone", () => {
    expect(founderRoleLabel({ re: true, mlo: false, notary: false })).toBe("Founder · Utah real estate agent")
    expect(founderRoleLabel({ re: false, mlo: true, notary: false })).toBe("Founder · Utah loan officer")
    expect(founderRoleLabel({ re: false, mlo: false, notary: true })).toBe("Founder, Ondo Real Estate")
  })
})
