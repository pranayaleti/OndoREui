// NOTE(i18n): English-only per OndoREui/CLAUDE.md i18n rules.
import type { Metadata } from "next"
import { GoFrame } from "@/components/go/go-frame"
import { GoHub } from "@/components/go/go-hub"
import { pageTitle } from "@/lib/site"

/**
 * /go/: Instagram link-in-bio hub. Posts load at runtime from the lead-capture Edge Function,
 * so a newly registered post shows up without a deploy. Standalone route (no site chrome).
 */
export const metadata: Metadata = {
  title: pageTitle("From Instagram"),
  description: "Homes, rentals and guides from Ondo Real Estate's Instagram posts.",
  robots: { index: false, follow: true },
}

export default function GoHubPage() {
  return (
    <GoFrame>
      <GoHub />
    </GoFrame>
  )
}
