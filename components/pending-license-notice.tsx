import type { ReactNode } from "react"
import Link from "next/link"
import { Info } from "lucide-react"

/**
 * A strip above a section's pages saying one license or commission is not active yet, so none of
 * those pages reads as an offer of that service. Renders nothing once that license is live.
 */
export function PendingLicenseNotice({ live, label, children }: { live: boolean; label: string; children: ReactNode }) {
  if (live) return null
  return (
    <aside aria-label={label} className="border-b border-border bg-muted/40">
      <div className="container mx-auto flex items-start gap-3 px-4 py-3 text-sm text-foreground/80">
        <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
        <p>
          {children}{" "}
          <Link href="/licensing/" className="font-medium text-primary underline underline-offset-4">
            Licensing status
          </Link>
        </p>
      </div>
    </aside>
  )
}
