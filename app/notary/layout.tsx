import type { ReactNode } from "react"
import { NotaryCommissionNotice } from "@/components/notary/notary-commission-notice"

/** Every /notary/ page carries the notary commission notice until the commission is active. */
export default function NotaryLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <NotaryCommissionNotice />
      {children}
    </>
  )
}
