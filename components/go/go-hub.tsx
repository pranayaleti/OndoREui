"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { GO_FILTERS, goApi, isPostLive, type GoFilterId, type GoPost } from "@/lib/go-funnel"

type Load = { state: "loading" } | { state: "error" } | { state: "ready"; posts: GoPost[] }

const FUNNEL_BADGE: Record<GoPost["funnel"], string> = { buyer: "Buy", tenant: "Rent", owner: "Own", general: "Ondo" }

/** /go/ link-in-bio hub: active posts, newest first, with Buy / Rent / Own chips. */
export function GoHub() {
  const [load, setLoad] = useState<Load>({ state: "loading" })
  const [filter, setFilter] = useState<GoFilterId>("all")

  useEffect(() => {
    let cancelled = false
    goApi
      .listPosts()
      .then((posts) => {
        if (!cancelled) setLoad({ state: "ready", posts: posts.filter((p) => isPostLive(p)) })
      })
      .catch(() => {
        if (!cancelled) setLoad({ state: "error" })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const posts = useMemo(() => {
    if (load.state !== "ready") return []
    const chip = GO_FILTERS.find((f) => f.id === filter)
    const funnels = chip?.funnels as readonly string[] | null | undefined
    return funnels ? load.posts.filter((p) => funnels.includes(p.funnel)) : load.posts
  }, [load, filter])

  const chips = useMemo(() => {
    if (load.state !== "ready") return GO_FILTERS.filter((f) => f.id === "all")
    return GO_FILTERS.filter((f) => !f.funnels || load.posts.some((p) => (f.funnels as readonly string[]).includes(p.funnel)))
  }, [load])

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">From Instagram</h1>
      {chips.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter posts">
          {chips.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`min-h-[40px] rounded-full border px-4 text-sm ${
                filter === f.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      ) : null}

      {load.state === "loading" ? <p className="text-sm text-muted-foreground">Loading posts…</p> : null}
      {load.state === "error" ? (
        <p className="text-sm text-muted-foreground">
          Posts didn&apos;t load. <Link href="/links/" className="underline">See all links</Link> instead.
        </p>
      ) : null}
      {load.state === "ready" && posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing here yet. <Link href="/links/" className="underline">See all links</Link>.
        </p>
      ) : null}

      <ul className="grid grid-cols-2 gap-3">
        {posts.map((p) => (
          <li key={p.short_code}>
            <a
              href={`/go/${p.short_code}/`}
              className="block overflow-hidden rounded-lg border border-border transition-colors hover:border-primary"
            >
              {p.thumbnail_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote thumbnail on a static export
                <img src={p.thumbnail_url} alt="" loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center bg-muted text-2xl font-semibold text-muted-foreground">
                  {p.keyword}
                </div>
              )}
              <div className="space-y-1 p-3">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{FUNNEL_BADGE[p.funnel]}</span>
                <p className="line-clamp-2 text-sm font-medium">{p.title ?? p.keyword}</p>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
