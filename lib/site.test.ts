import { describe, it, expect } from "vitest"
import {
  SITE_NAME,
  SITE_URL,
  APP_PORTAL_URL,
  APP_PORTAL_IS_EXTERNAL,
  APP_PORTAL_LOGIN_URL,
  SITE_PHONE,
  SITE_PHONE_TEL,
  SITE_HOURS,
  SITE_HOURS_LABEL,
  SITE_ADDRESS,
  SITE_ADDRESS_STREET,
  SITE_ADDRESS_CITY,
  SITE_ADDRESS_REGION,
  SITE_ADDRESS_POSTAL_CODE,
  SITE_ADDRESS_COUNTRY,
  SITE_ADDRESS_OBJ,
  SITE_EMAILS,
  SITE_SOCIALS,
  LICENSING_LIVE,
  LICENSING,
  RE_LICENSE_LIVE,
  MLO_LICENSE_LIVE,
  NOTARY_COMMISSION_LIVE,
  licensingState,
  blankFieldsForLiveLicenses,
  realEstateServicesDisclosure,
  nmlsConsumerAccessUrl,
  SITE_COMPANY_NMLS_ID,
  SITE_LOAN_OFFICER,
  NMLS_CONSUMER_ACCESS_URL,
  nmlsIdentification,
  missingLicensingFields,
} from "./site"
import { ARRIVAL_LENDING_DISCLOSURE } from "./utah-arrival"
import { LLMS_DISCLOSURES_BLOCK } from "./site-index"

describe("SITE_URL", () => {
  it("defaults to the www host that does not redirect", () => {
    expect(SITE_URL).toBe("https://www.ondorealestate.com")
  })
})

describe("site", () => {
  it("SITE_NAME is non-empty", () => {
    expect(SITE_NAME).toBeTruthy()
  })
  it("SITE_URL is https", () => {
    expect(SITE_URL.startsWith("https://")).toBe(true)
  })
  it("portal URL points to the separate dashboard app", () => {
    expect(APP_PORTAL_IS_EXTERNAL).toBe(true)
    expect(APP_PORTAL_URL.startsWith("http")).toBe(true)
    expect(APP_PORTAL_LOGIN_URL).toContain("/login")
  })
  it("SITE_PHONE contains digits", () => {
    expect(SITE_PHONE).toMatch(/\d/)
  })
  it("default SITE_PHONE stays the documented 408 fallback when env is unset", () => {
    // No documented Utah public number exists in this workspace; do not invent 801/385.
    expect(SITE_PHONE).toBe("+1-408-538-0420")
  })
  it("SITE_HOURS and SITE_HOURS_LABEL are set", () => {
    expect(SITE_HOURS).toBeTruthy()
    expect(SITE_HOURS_LABEL).toBeTruthy()
  })
  it("office hours are weekday Mountain Time, not a 24/7 office claim", () => {
    expect(SITE_HOURS).toBe("Mo-Fr 09:00-17:00")
    expect(SITE_HOURS_LABEL).toMatch(/Mon–Fri 9:00 AM – 5:00 PM MT/)
    expect(SITE_HOURS_LABEL).not.toMatch(/24\/7/)
  })
  it("SITE_ADDRESS and parts are consistent", () => {
    expect(SITE_ADDRESS).toContain(SITE_ADDRESS_CITY)
    expect(SITE_ADDRESS_OBJ.streetAddress).toBe(SITE_ADDRESS_STREET)
    expect(SITE_ADDRESS_OBJ.addressLocality).toBe(SITE_ADDRESS_CITY)
    expect(SITE_ADDRESS_OBJ.addressRegion).toBe(SITE_ADDRESS_REGION)
    expect(SITE_ADDRESS_OBJ.postalCode).toBe(SITE_ADDRESS_POSTAL_CODE)
    expect(SITE_ADDRESS_OBJ.addressCountry).toBe(SITE_ADDRESS_COUNTRY)
  })
  it("SITE_EMAILS has primary and support", () => {
    expect(SITE_EMAILS.primary).toBeTruthy()
    expect(SITE_EMAILS.support).toBeTruthy()
  })
  it("SITE_SOCIALS is non-empty array of URLs", () => {
    expect(Array.isArray(SITE_SOCIALS)).toBe(true)
    expect(SITE_SOCIALS.length).toBeGreaterThan(0)
    SITE_SOCIALS.forEach((url) => {
      expect(url.startsWith("http")).toBe(true)
    })
  })
})

describe("SITE_PHONE_TEL", () => {
  it("keeps the digits and leading plus so tel: links dial", () => {
    expect(SITE_PHONE_TEL).toMatch(/^\+?\d{10,}$/)
    expect(SITE_PHONE_TEL.replace(/\D/g, "")).toBe(SITE_PHONE.replace(/\D/g, ""))
  })
})

describe("NMLS identification gate", () => {
  it("is off by default and keeps the platform-wide placeholder", () => {
    expect(LICENSING_LIVE).toBe(false)
    expect(nmlsIdentification()).toBe("NMLS ID on file")
  })

  it("names company and loan officer IDs and links NMLS Consumer Access once live", () => {
    const text = nmlsIdentification(true, "123456")
    expect(text).not.toMatch(/on file/i)
    expect(text).toContain("Company NMLS ID 123456")
    expect(text).toContain(`NMLS ID ${SITE_LOAN_OFFICER.nmlsId}`)
    expect(text).toContain(NMLS_CONSUMER_ACCESS_URL)
  })

  it("lists every licensing placeholder still empty, by constant name", () => {
    if (!LICENSING_LIVE)
      expect(missingLicensingFields()).toEqual(["SITE_COMPANY_NMLS_ID", "SITE_LENDER_NAME"])
    expect(
      missingLicensingFields({
        SITE_COMPANY_NMLS_ID: "123456",
        SITE_RE_LICENSE_NUMBER: "RE-1",
        SITE_BROKERAGE_NAME: "B",
        SITE_LENDER_NAME: " ",
      }),
    ).toEqual(["SITE_LENDER_NAME"])
  })

  it("never ships a live license with an empty placeholder, or a live mortgage license with an 'on file' disclosure", () => {
    expect(blankFieldsForLiveLicenses()).toEqual([])
    if (!MLO_LICENSE_LIVE) return
    expect(SITE_COMPANY_NMLS_ID).toMatch(/^\d+$/)
    expect(ARRIVAL_LENDING_DISCLOSURE).not.toMatch(/on file/i)
    expect(LLMS_DISCLOSURES_BLOCK).not.toMatch(/on file/i)
  })
})

describe("per-license switches", () => {
  it("are all off by default and feed the legacy any-license flag", () => {
    expect(RE_LICENSE_LIVE).toBe(false)
    expect(MLO_LICENSE_LIVE).toBe(false)
    expect(NOTARY_COMMISSION_LIVE).toBe(false)
    expect(LICENSING).toEqual({ re: false, mlo: false, notary: false })
    expect(LICENSING_LIVE).toBe(RE_LICENSE_LIVE || MLO_LICENSE_LIVE)
  })

  it("reads the legacy boolean as both licenses and never the notary commission", () => {
    expect(licensingState(true)).toEqual({ re: true, mlo: true, notary: false })
    expect(licensingState(false)).toEqual({ re: false, mlo: false, notary: false })
    const state = { re: true, mlo: false, notary: true }
    expect(licensingState(state)).toBe(state)
  })

  it("lists only the placeholders a live license needs", () => {
    const blanks = {
      SITE_COMPANY_NMLS_ID: "",
      SITE_RE_LICENSE_NUMBER: "",
      SITE_BROKERAGE_NAME: "",
      SITE_LENDER_NAME: "",
      SITE_NOTARY_COMMISSION_NUMBER: "",
    }
    expect(blankFieldsForLiveLicenses({ re: false, mlo: false, notary: false }, blanks)).toEqual([])
    expect(blankFieldsForLiveLicenses({ re: true, mlo: false, notary: false }, blanks)).toEqual([
      "SITE_RE_LICENSE_NUMBER",
      "SITE_BROKERAGE_NAME",
      "SITE_BROKERAGE_OFFICE_ADDRESS",
    ])
    expect(blankFieldsForLiveLicenses({ re: false, mlo: true, notary: false }, blanks)).toEqual([
      "SITE_COMPANY_NMLS_ID",
      "SITE_LENDER_NAME",
    ])
    expect(blankFieldsForLiveLicenses({ re: false, mlo: false, notary: true }, blanks)).toEqual([
      "SITE_NOTARY_COMMISSION_NUMBER",
    ])
    expect(
      blankFieldsForLiveLicenses(
        { re: true, mlo: true, notary: true },
        {
          SITE_COMPANY_NMLS_ID: "1",
          SITE_RE_LICENSE_NUMBER: "RE-1",
          SITE_BROKERAGE_NAME: "B",
          SITE_BROKERAGE_OFFICE_ADDRESS: "A",
          SITE_LENDER_NAME: "L",
          SITE_NOTARY_COMMISSION_NUMBER: "N",
        },
      ),
    ).toEqual([])
  })

  it("names the agent, brokerage and office in the real estate disclosure only once that license is live", () => {
    expect(realEstateServicesDisclosure(false)).toBe("Real estate services provided by Ondo Real Estate.")
    expect(realEstateServicesDisclosure(true, { name: "Test Realty", officeAddress: "1 Main St, Sandy, UT 84094" })).toBe(
      "Real estate services are provided by Pranay Reddy Aleti, a Utah licensed real estate sales agent with Test Realty, 1 Main St, Sandy, UT 84094. Ondo Real Estate is the name of my platform and is not a real estate brokerage.",
    )
  })

  it("links the individual NMLS Consumer Access record", () => {
    expect(nmlsConsumerAccessUrl("2699085")).toBe(
      "https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/2699085",
    )
  })
})
