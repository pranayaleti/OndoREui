// NOTE(i18n): English-only per OndoREui/CLAUDE.md i18n rules.
import type { Metadata } from "next"
import { GoLanding } from "@/components/go/go-landing"
import { pageTitle } from "@/lib/site"

/**
 * Shell for every Instagram post landing page. The DM link is /go/<code>/?r=<comment_id>;
 * a Cloudflare URL Rewrite serves this page for it, keeping the address bar unchanged, and
 * the client reads the code from the path. /go/post/?c=<code> works without the rule (local dev).
 * "post" is a reserved short code (lib/go-funnel.ts RESERVED_GO_CODES), so it never collides
 * with app/go/[placement] or a real post.
 */
export const metadata: Metadata = {
  title: pageTitle("From Instagram"),
  description: "Details from an Ondo Real Estate Instagram post.",
  robots: { index: false, follow: false },
}

export default function GoPostPage() {
  return <GoLanding />
}
