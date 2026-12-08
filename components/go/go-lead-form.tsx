"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/go/turnstile"
import { analytics } from "@/lib/analytics"
import {
  FUNNEL_CONSENT_TOPIC,
  GoApiError,
  calendlyEmbedUrl,
  calendlyScheduledEventUri,
  goApi,
  hotActionFor,
  type GoPost,
  type NextStep,
} from "@/lib/go-funnel"
import { SITE_PHONE, SITE_PHONE_TEL } from "@/lib/site"
import { TEXT_CONSENT_VERSION, textConsentText } from "@/lib/text-consent"

type Step = "contact" | "details" | "done"
type ContactMode = "email" | "phone"

const STEP_ONE_LABEL: Record<GoPost["funnel"], string> = {
  buyer: "Where should I send the details?",
  tenant: "Where should I send rental details?",
  owner: "Where should I send your rent estimate?",
  general: "Where should I reach you?",
}

const NEXT_LABEL: Record<NextStep["kind"], string> = {
  booking: "Pick a time",
  application: "Browse available rentals",
  estimate: "Book a call about your estimate",
}

/**
 * Two-step lead form for /go/<code>/: email or phone first (smallest ask, Turnstile), then name
 * and details, then the next step with the booking calendar. Field types, autocomplete and
 * inputmode are set for mobile keyboards and autofill inside Instagram's in-app browser.
 */
export function GoLeadForm({ post, visitorId }: { post: GoPost; visitorId: string }) {
  const [step, setStep] = useState<Step>("contact")
  const [mode, setMode] = useState<ContactMode>("email")
  const [contact, setContact] = useState("")
  const [token, setToken] = useState<string | null>(null)
  const [turnstileReset, setTurnstileReset] = useState(0)
  const [captureToken, setCaptureToken] = useState<string | null>(null)
  const [fullName, setFullName] = useState("")
  const [otherContact, setOtherContact] = useState("")
  const [leaseEnd, setLeaseEnd] = useState("")
  const [address, setAddress] = useState("")
  const [smsConsent, setSmsConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [nextStep, setNextStep] = useState<NextStep | null>(null)
  const [hotSent, setHotSent] = useState(false)

  const phone = mode === "phone" ? contact : otherContact
  const email = mode === "email" ? contact : otherContact
  const hotType = hotActionFor(post.funnel)

  function fail(e: unknown) {
    if (e instanceof GoApiError) {
      setError(e.message)
      setFieldErrors(e.fields)
    } else {
      setError("Something went wrong. Please try again.")
    }
  }

  async function submitContact(e: FormEvent) {
    e.preventDefault()
    if (!token) {
      setError("One moment, checking you're not a bot. Try again in a second.")
      return
    }
    setBusy(true)
    setError(null)
    setFieldErrors({})
    try {
      const res = await goApi.startLead({
        code: post.short_code,
        visitorId,
        turnstileToken: token,
        ...(mode === "email" ? { email: contact.trim() } : { phone: contact.trim() }),
      })
      setCaptureToken(res.captureToken)
      setStep("details")
      analytics.trackEvent("go_lead_started", "lead_generation", post.short_code)
    } catch (err) {
      fail(err)
      setToken(null)
      setTurnstileReset((n) => n + 1)
    } finally {
      setBusy(false)
    }
  }

  async function submitDetails(e: FormEvent) {
    e.preventDefault()
    if (!captureToken) return
    setBusy(true)
    setError(null)
    setFieldErrors({})
    const other = otherContact.trim()
    try {
      const res = await goApi.finishLead({
        captureToken,
        fullName: fullName.trim(),
        ...(other ? (mode === "email" ? { phone: other } : { email: other }) : {}),
        ...(post.funnel === "tenant" && leaseEnd ? { leaseEndDate: leaseEnd } : {}),
        ...(post.funnel === "owner" && address.trim() ? { propertyAddress: address.trim() } : {}),
        smsConsent: smsConsent && phone.trim().length > 0,
        ...(smsConsent ? { consentVersion: TEXT_CONSENT_VERSION } : {}),
      })
      setNextStep(res.nextStep)
      setStep("done")
      analytics.trackLeadGeneration(`go_${post.short_code}`)
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  async function sendHot(meta: Record<string, string>) {
    if (!captureToken || hotSent) return
    try {
      await goApi.recordEvent({ captureToken, type: hotType, meta })
      setHotSent(true)
      analytics.trackEvent(`go_${hotType}`, "lead_generation", post.short_code)
    } catch (err) {
      fail(err)
    }
  }

  // A booking inside the Calendly iframe is the showing or call request.
  useEffect(() => {
    if (step !== "done") return
    const onMessage = (ev: MessageEvent) => {
      const uri = calendlyScheduledEventUri(ev.origin, ev.data)
      if (uri) void sendHot({ via: "calendly", calendlyEventUri: uri })
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sendHot reads the latest state through captureToken
  }, [step, captureToken])

  const errorFor = (k: string) => fieldErrors[k]?.[0]

  if (!TURNSTILE_SITE_KEY) {
    return (
      <p className="rounded-lg border border-border p-4 text-sm">
        The form is offline right now. Call or text{" "}
        <a className="font-medium underline" href={`tel:${SITE_PHONE_TEL}`}>
          {SITE_PHONE}
        </a>{" "}
        and I&apos;ll help.
      </p>
    )
  }

  if (step === "contact") {
    const id = `go-contact-${mode}`
    return (
      <form onSubmit={submitContact} className="space-y-4" noValidate aria-describedby={error ? "go-form-error" : undefined}>
        <fieldset className="space-y-3">
          <legend className="text-base font-semibold">{STEP_ONE_LABEL[post.funnel]}</legend>
          <div className="inline-flex rounded-lg border border-border p-1" role="group" aria-label="Contact method">
            {(["email", "phone"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m)
                  setContact("")
                }}
                className={`min-h-[44px] rounded-md px-4 text-sm ${mode === m ? "bg-primary text-primary-foreground" : "text-foreground"}`}
              >
                {m === "email" ? "Email" : "Phone"}
              </button>
            ))}
          </div>
          <div className="space-y-1">
            <Label htmlFor={id}>{mode === "email" ? "Email" : "Mobile phone"}</Label>
            {mode === "email" ? (
              <Input
                id={id}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                aria-invalid={Boolean(errorFor("email"))}
              />
            ) : (
              <Input
                id={id}
                name="tel"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                aria-invalid={Boolean(errorFor("phone"))}
              />
            )}
            {errorFor(mode) ? <p className="text-sm text-destructive">{errorFor(mode)}</p> : null}
          </div>
        </fieldset>
        <Turnstile onToken={setToken} resetKey={turnstileReset} />
        {error ? (
          <p id="go-form-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="min-h-[48px] w-full" disabled={busy || contact.trim().length === 0}>
          {busy ? "Sending…" : "Continue"}
        </Button>
      </form>
    )
  }

  if (step === "details") {
    const otherIsPhone = mode === "email"
    return (
      <form onSubmit={submitDetails} className="space-y-4" noValidate>
        <p className="text-base font-semibold">Got it. A couple more details.</p>
        <div className="space-y-1">
          <Label htmlFor="go-name">Full name</Label>
          <Input
            id="go-name"
            name="name"
            autoComplete="name"
            autoCapitalize="words"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            aria-invalid={Boolean(errorFor("fullName"))}
          />
          {errorFor("fullName") ? <p className="text-sm text-destructive">{errorFor("fullName")}</p> : null}
        </div>
        <div className="space-y-1">
          <Label htmlFor="go-other">{otherIsPhone ? "Mobile phone (optional)" : "Email (optional)"}</Label>
          <Input
            id="go-other"
            name={otherIsPhone ? "tel" : "email"}
            type={otherIsPhone ? "tel" : "email"}
            inputMode={otherIsPhone ? "tel" : "email"}
            autoComplete={otherIsPhone ? "tel" : "email"}
            autoCapitalize="none"
            value={otherContact}
            onChange={(e) => setOtherContact(e.target.value)}
          />
          {errorFor(otherIsPhone ? "phone" : "email") ? (
            <p className="text-sm text-destructive">{errorFor(otherIsPhone ? "phone" : "email")}</p>
          ) : null}
        </div>
        {post.funnel === "tenant" ? (
          <div className="space-y-1">
            <Label htmlFor="go-lease-end">When does your current lease end? (optional)</Label>
            <Input id="go-lease-end" name="lease-end" type="date" value={leaseEnd} onChange={(e) => setLeaseEnd(e.target.value)} />
          </div>
        ) : null}
        {post.funnel === "owner" ? (
          <div className="space-y-1">
            <Label htmlFor="go-address">Property address (optional)</Label>
            <Input
              id="go-address"
              name="street-address"
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
        ) : null}
        {phone.trim() ? (
          <div className="flex items-start gap-3 rounded-lg border border-border p-3">
            <Checkbox
              id="go-sms"
              checked={smsConsent}
              onCheckedChange={(v) => setSmsConsent(v === true)}
              className="mt-0.5"
            />
            <Label htmlFor="go-sms" className="text-xs font-normal leading-relaxed text-muted-foreground">
              {textConsentText(FUNNEL_CONSENT_TOPIC[post.funnel], phone)}
            </Label>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="min-h-[48px] w-full" disabled={busy || fullName.trim().length === 0}>
          {busy ? "Sending…" : "Send"}
        </Button>
      </form>
    )
  }

  // done
  const host = typeof window !== "undefined" ? window.location.host : "www.ondorealestate.com"
  return (
    <div className="space-y-5">
      <div role="status">
        <p className="text-base font-semibold">Thanks{fullName.trim() ? `, ${fullName.trim().split(/\s+/)[0]}` : ""}. I&apos;ll be in touch soon.</p>
        {hotSent ? <p className="mt-1 text-sm text-muted-foreground">Request received. I&apos;ll reach out shortly.</p> : null}
      </div>
      {!hotSent ? (
        <Button type="button" variant="outline" className="min-h-[48px] w-full" onClick={() => void sendHot({ via: "button" })}>
          {hotType === "showing_request" ? "Request a showing" : "Request a call"}
        </Button>
      ) : null}
      {nextStep && nextStep.kind !== "booking" ? (
        <Button asChild className="min-h-[48px] w-full">
          <a href={nextStep.url}>{NEXT_LABEL[nextStep.kind]}</a>
        </Button>
      ) : null}
      {nextStep ? (
        <section aria-label="Book a time">
          <p className="mb-2 text-sm font-medium">{NEXT_LABEL.booking}</p>
          <iframe
            title="Book a time with Ondo Real Estate"
            src={calendlyEmbedUrl(nextStep.bookingUrl, host, { name: fullName.trim(), email: email.trim() || undefined })}
            loading="lazy"
            className="h-[640px] w-full rounded-lg border border-border"
          />
        </section>
      ) : null}
    </div>
  )
}
