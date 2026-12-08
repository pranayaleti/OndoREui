import Link from "next/link"
import type { ReactNode } from "react"
import { EqualHousingIcon } from "@/components/social-icons"
import { BRAND_DISPLAY, type Brand } from "@/lib/go-funnel"
import { LICENSING, SITE_NAME, realEstateServicesDisclosure } from "@/lib/site"

/** Short fair housing statement for every /go page (the rental one is application-specific). */
export const GO_FAIR_HOUSING_STATEMENT =
  "We do not discriminate on the basis of race, color, national origin, religion, sex (including gender identity and sexual orientation), familial status, disability, or any other characteristic protected by federal, state or local law."

/**
 * Header and footer for /go pages (standalone routes: no site chrome). An agent-branded page
 * names the brokerage in the header and carries the full real estate disclosure in the footer.
 * The hub header names the brokerage once the real estate license switch is on.
 */
export function GoFrame({ brand, children }: { brand?: Brand; children: ReactNode }) {
  const display = brand ? BRAND_DISPLAY[brand] : null
  const showBrokerage = LICENSING.re && (brand === undefined || brand === "equity_agent")
  const brokerage = showBrokerage ? BRAND_DISPLAY.equity_agent.brokerage : null

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4">
      <header className="flex items-center justify-between gap-3 border-b border-border py-4">
        <Link href="/go/" className="font-semibold text-foreground">
          {display && brand === "equity_agent" && LICENSING.re ? display.name : SITE_NAME}
        </Link>
        {brokerage ? (
          <p className="text-right text-xs text-muted-foreground" data-testid="go-brokerage">
            Brokerage: <span className="font-medium text-foreground">{brokerage}</span>
          </p>
        ) : null}
      </header>
      <main id="main-content" className="flex-1 py-6">
        {children}
      </main>
      <footer className="space-y-3 border-t border-border py-6 text-xs text-muted-foreground">
        {brand === "equity_agent" && LICENSING.re ? <p>{realEstateServicesDisclosure(true)}</p> : null}
        <div className="flex items-start gap-2">
          <EqualHousingIcon className="mt-0.5 shrink-0 text-foreground/70" />
          <p>
            <span className="font-medium text-foreground">Equal Housing Opportunity.</span> {GO_FAIR_HOUSING_STATEMENT}
          </p>
        </div>
        <p>
          <Link href="/privacy-policy/" className="underline underline-offset-4">
            Privacy policy
          </Link>
          {" · "}
          <Link href="/links/" className="underline underline-offset-4">
            All links
          </Link>
        </p>
      </footer>
    </div>
  )
}
