import { Suspense } from "react"
import Image from "next/image"
import Link from "next/link"
import { PageBanner } from "@/components/page-banner"
import SEO from "@/components/seo"
import { generateBreadcrumbJsonLd } from "@/lib/seo"
import { LICENSING, SITE_BROKERAGE_NAME, SITE_URL, SITE_PHONE, SITE_EMAILS, pageTitleText } from "@/lib/site"
import { ContactLeadForm } from "@/components/contact/contact-lead-form"
import { ContactPageForm } from "@/components/contact/contact-page-form"
import { CalendlyInlineEmbed } from "@/components/contact/calendly-inline-embed"
import { WebMCPContactInfoTool } from "@/components/contact/webmcp-contact-info-tool"
import { Mail, MessageCircle, Phone } from "lucide-react"
import { DEFAULT_OG_IMAGES, DEFAULT_OG_IMAGE_URL } from "@/lib/page-canonical"
import { analyticsAttributes } from "@/lib/analytics"

// Once the real estate license is live the page speaks for one licensed agent, so the description
// stops offering a loan officer (the mortgage license goes live separately).
const DESCRIPTION = LICENSING.re
  ? "Questions about renting, buying, selling or managing a home in Utah? Call, text or book a time that works. Replies within one business day."
  : "Talk to a Utah agent, loan officer or property manager. Call, text or book a time that works. We reply within one business day."
const OG_TITLE = LICENSING.re ? "Contact Ondo Real Estate in Utah" : "Contact Ondo Real Estate: Utah Agents & Lenders"

export const metadata = {
  title: "Contact Us",
  description: DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/contact/`,
    // First-party Markdown twin for AI agents. Also served on-the-fly via
    // Cloudflare Markdown for Agents when clients send `Accept: text/markdown`.
    types: { "text/markdown": `${SITE_URL}/contact.md` },
  },
  openGraph: {
    type: "website",
    title: pageTitleText(OG_TITLE),
    description: DESCRIPTION,
    url: `${SITE_URL}/contact`,
    images: DEFAULT_OG_IMAGES,
  },
  twitter: { card: "summary_large_image", images: [DEFAULT_OG_IMAGE_URL] },
}

export default function ContactPage() {
  return (
    <main className="min-h-screen">
      <WebMCPContactInfoTool />
      <SEO
        title="Contact Us"
        description="Get in touch with Ondo Real Estate. Send a message or call us for property management, investments, and leasing across Utah."
        pathname="/contact"
        image={`${SITE_URL}/og/ondo-real-estate.jpg`}
        jsonLd={generateBreadcrumbJsonLd([
          { name: "Home", url: SITE_URL },
          { name: "Contact", url: `${SITE_URL}/contact` },
        ])}
      />

      <PageBanner
        title="Contact us"
        subtitle="Tell us what you need. A person replies within one business day."
      />

      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          {LICENSING.re ? (
            <div className="mx-auto mb-10 max-w-2xl space-y-3 text-foreground/80 md:max-w-6xl">
              <p className="text-lg">
                Questions about renting, buying, selling or managing a home in Utah? Send me a note and I&apos;ll get
                back to you within one business day.
              </p>
              <p className="text-sm text-foreground/70">
                I&apos;m a Utah licensed real estate agent with {SITE_BROKERAGE_NAME}.
                {LICENSING.mlo
                  ? null
                  : " Mortgage questions are welcome, but I'm not taking loan applications until my license is active."}
                {LICENSING.notary
                  ? null
                  : " My notary commission is in progress, so notarizations start once it's active."}
              </p>
            </div>
          ) : null}
          <div className="max-w-2xl mx-auto grid gap-10 md:grid-cols-2 md:max-w-6xl md:gap-12 md:items-start">
            <div>
              <h2 className="text-xl font-semibold dark:text-foreground mb-4">
                Send a message
              </h2>
              <Suspense fallback={<ContactLeadForm routeAfterSubmit hideTitle />}>
                <ContactPageForm />
              </Suspense>
            </div>
            <div>
              <h2 className="text-xl font-semibold dark:text-foreground mb-4">
                Other ways to reach us
              </h2>
              <ul className="space-y-4 text-foreground/80 dark:text-foreground/80">
                <li className="flex items-center gap-3">
                  <Phone className="h-5 w-5 flex-shrink-0" aria-hidden />
                  <a href={`tel:${SITE_PHONE.replace(/\D/g, "")}`} className="hover:underline">
                    {SITE_PHONE}
                  </a>
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="h-5 w-5 flex-shrink-0" aria-hidden />
                  <a href={`mailto:${SITE_EMAILS.primary}`} className="hover:underline">
                    {SITE_EMAILS.primary}
                  </a>
                </li>
                <li className="flex items-center gap-3">
                  <MessageCircle className="h-5 w-5 flex-shrink-0" aria-hidden />
                  <Link href="/feedback/" className="hover:underline">
                    Ideas for this website? Share feedback
                  </Link>
                </li>
              </ul>
              {/* A phone can't scan its own screen, so the code only shows on larger screens. */}
              <Link
                href="/links/"
                className="mt-6 hidden items-center gap-4 text-foreground/70 hover:text-foreground transition-colors md:flex"
                aria-label="Scan to save all our links on your phone: all Ondo links in one place"
                {...analyticsAttributes("links_hub_click", "contact", "qr")}
              >
                {/* 128px keeps the 33-module code readable by a phone camera (scripts/generate-qr-kit.mjs). */}
                <Image
                  src="/links-qr.svg"
                  alt=""
                  width={128}
                  height={128}
                  className="h-32 w-32 rounded-md bg-white"
                  sizes="128px"
                  loading="lazy"
                />
                <span className="text-sm leading-snug">
                  Scan to save all our links{" "}
                  <br />
                  on your phone
                </span>
              </Link>
              <div id="book-a-call" className="scroll-mt-24">
                <CalendlyInlineEmbed />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
