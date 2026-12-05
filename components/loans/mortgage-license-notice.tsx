import { PendingLicenseNotice } from "@/components/pending-license-notice"
import { MLO_LICENSE_LIVE } from "@/lib/site"

/** On /loans/ and every page under it while the mortgage license is not active. */
export function MortgageLicenseNotice({ live = MLO_LICENSE_LIVE }: { live?: boolean } = {}) {
  return (
    <PendingLicenseNotice live={live} label="Mortgage license status">
      My mortgage license isn&apos;t active yet. These guides and calculators are here to help you learn, and they
      aren&apos;t an offer to lend or a loan approval.
    </PendingLicenseNotice>
  )
}
