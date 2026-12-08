"use client"

import { useEffect, useRef } from "react"

/** Public Turnstile site key (GitHub Actions variable NEXT_PUBLIC_TURNSTILE_SITE_KEY). */
export const TURNSTILE_SITE_KEY = process.env["NEXT_PUBLIC_TURNSTILE_SITE_KEY"]?.trim() ?? ""

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  remove: (id: string) => void
  reset: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script")
    s.src = SCRIPT_SRC
    s.async = true
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")))
    s.onerror = () => {
      scriptPromise = null
      reject(new Error("turnstile failed to load"))
    }
    document.head.appendChild(s)
  })
  return scriptPromise
}

/**
 * Cloudflare Turnstile, rendered only when it needs the visitor ("interaction-only"), so most
 * people never see it. Calls onToken with a fresh token, or null when it expires or errors.
 * `resetKey` changes force a new token (tokens are single use).
 */
export function Turnstile({
  onToken,
  resetKey = 0,
  action = "go_lead",
}: {
  onToken: (token: string | null) => void
  resetKey?: number
  action?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !ref.current) return
    let id: string | null = null
    let cancelled = false
    loadTurnstile()
      .then((api) => {
        if (cancelled || !ref.current) return
        id = api.render(ref.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          appearance: "interaction-only",
          callback: (t: string) => onTokenRef.current(t),
          "expired-callback": () => onTokenRef.current(null),
          "error-callback": () => onTokenRef.current(null),
        })
      })
      .catch(() => onTokenRef.current(null))
    return () => {
      cancelled = true
      if (id && window.turnstile) window.turnstile.remove(id)
    }
  }, [action, resetKey])

  if (!TURNSTILE_SITE_KEY) return null
  return <div ref={ref} className="min-h-0" data-testid="turnstile" />
}
