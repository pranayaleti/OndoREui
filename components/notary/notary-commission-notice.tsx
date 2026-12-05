import { PendingLicenseNotice } from "@/components/pending-license-notice"
import { NOTARY_COMMISSION_LIVE } from "@/lib/site"

/** On /notary/ and every page under it while the notary commission is not active. */
export function NotaryCommissionNotice({ live = NOTARY_COMMISSION_LIVE }: { live?: boolean } = {}) {
  return (
    <PendingLicenseNotice live={live} label="Notary commission status">
      My notary commission is in progress. These pages explain how notarization works, and I&apos;ll take
      notarizations once the commission is active.
    </PendingLicenseNotice>
  )
}
