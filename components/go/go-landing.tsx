"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { GoFrame } from "@/components/go/go-frame"
import { GoLeadForm } from "@/components/go/go-lead-form"
import {
  codeFromLocation,
  commentRefFromSearch,
  displayCaption,
  getVisitorId,
  goApi,
  isPostLive,
  type GoPost,
} from "@/lib/go-funnel"

type Load =
  | { state: "loading" }
  | { state: "missing" }
  | { state: "unavailable" }
  | { state: "error" }
  | { state: "ready"; post: GoPost; visitorId: string }

const TARGET_LABEL: Record<GoPost["funnel"], string> = {
  buyer: "See the home",
  tenant: "See the rental",
  owner: "Learn more",
  general: "Learn more",
}

/**
 * /go/<code>/ landing page. One static shell (app/go/post) serves every code: Cloudflare rewrites
 * /go/<code>/ to it without changing the address bar, and /go/post/?c=<code> works without the rule.
 */
export function GoLanding() {
  const [load, setLoad] = useState<Load>({ state: "loading" })

  useEffect(() => {
    const { pathname, search } = window.location
    const code = codeFromLocation(pathname, search)
    if (!code) {
      setLoad({ state: "missing" })
      return
    }
    let cancelled = false
    goApi
      .getPost(code)
      .then((post) => {
        if (cancelled) return
        if (!isPostLive(post)) {
          setLoad({ state: "unavailable" })
          return
        }
        const visitorId = getVisitorId()
        setLoad({ state: "ready", post, visitorId })
        const ref = commentRefFromSearch(search) ?? undefined
        const referrer = document.referrer ? document.referrer.slice(0, 500) : undefined
        // Fire and forget: a failed click log must never block the form.
        goApi.logClick({ code, visitorId, ref, referrer }).catch(() => {})
      })
      .catch((err: { status?: number }) => {
        if (!cancelled) setLoad({ state: err?.status === 404 ? "missing" : "error" })
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (load.state === "loading") {
    return (
      <GoFrame>
        <p className="text-sm text-muted-foreground" role="status">
          Loading…
        </p>
      </GoFrame>
    )
  }

  if (load.state !== "ready") {
    const message =
      load.state === "error"
        ? "This page didn't load. Check your connection and try again."
        : "This link isn't active any more."
    return (
      <GoFrame>
        <h1 className="text-xl font-semibold">{message}</h1>
        <p className="mt-3 text-sm">
          <Link href="/go/" className="underline underline-offset-4">
            See current posts
          </Link>{" "}
          or{" "}
          <Link href="/links/" className="underline underline-offset-4">
            all links
          </Link>
          .
        </p>
      </GoFrame>
    )
  }

  const { post, visitorId } = load
  const caption = displayCaption(post.caption)
  return (
    <GoFrame brand={post.brand}>
      <article className="space-y-6">
        {post.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote thumbnail on a static export
          <img
            src={post.thumbnail_url}
            alt=""
            loading="lazy"
            decoding="async"
            className="aspect-square w-full rounded-lg object-cover"
          />
        ) : null}
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold">{post.title ?? post.keyword}</h1>
          {caption ? <p className="line-clamp-6 whitespace-pre-line text-sm text-muted-foreground">{caption}</p> : null}
          <a href={post.target_url} className="inline-block text-sm font-medium text-primary underline underline-offset-4">
            {TARGET_LABEL[post.funnel]}
          </a>
        </header>
        <GoLeadForm post={post} visitorId={visitorId} />
      </article>
    </GoFrame>
  )
}
