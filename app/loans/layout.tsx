import type { ReactNode } from "react"
import { MortgageLicenseNotice } from "@/components/loans/mortgage-license-notice"

/** Every /loans/ page carries the mortgage license notice until the license is active. */
export default function LoansLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <MortgageLicenseNotice />
      {children}
    </>
  )
}
