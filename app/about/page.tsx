import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import SEO from "@/components/seo"
import { PageBanner } from "@/components/page-banner"
import { ChatGptBrandIcon, ClaudeBrandIcon } from "@/components/ai-assistant-brand-icons"
import { generateBreadcrumbJsonLd, generateServiceJsonLd } from "@/lib/seo"
import {
  LICENSING,
  SITE_ADDRESS,
  SITE_BROKERAGE_NAME,
  SITE_PROPERTY_MANAGEMENT_COMPANY,
  SITE_URL,
  SITE_CLAUDE_ASK_ONDO_URL,
  SITE_CHATGPT_REFERRAL_URL,
  pageTitle,
} from "@/lib/site"
import { FOUNDED_YEAR, UTAH_CITIES_SERVED } from "@/lib/social-proof-stats"
import { DEFAULT_OG_IMAGE_URL, pageCanonicalMetadata } from "@/lib/page-canonical"

const DESCRIPTION =
  "Ondo Real Estate is one local team in Lehi, Utah for rentals, property management, buying, selling, home loans and remote online notary."

export const metadata: Metadata = pageCanonicalMetadata("/about", {
  title: pageTitle("About Ondo Real Estate: One Team in Lehi, Utah"),
  description: DESCRIPTION,
})

const services = [
  { name: "Rent", href: "/properties/", line: "Homes we manage across the Wasatch Front, with online applications and a tenant portal." },
  { name: "Buy", href: "/buy/", line: "An agent who searches with you, writes the offer and gets you to the keys." },
  { name: "Sell", href: "/sell/", line: "A pricing analysis, professional photos, the MLS and negotiation through close." },
  { name: "Manage", href: "/property-management/", line: "Leasing, rent, maintenance and monthly statements for a percentage of collected rent." },
  { name: "Loans", href: "/loans/", line: "A real conversation about which program fits your file, before you shop." },
  { name: "Notary", href: "/notary/", line: "Remote online notarization by video, accepted in every state." },
]

const howWeWork = [
  { title: "One person answers for the result", body: "Ondo is founder-run. The person you talk to on day one is the one you call when something is off." },
  { title: "You can see everything", body: "Owners get a portal with every dollar, repair and lease. Tenants get one place to pay and report." },
  { title: "Fees you can leave", body: "Management is a percentage of collected rent, with no setup fee and 30 days' notice to cancel." },
]

/**
 * Where each service stands, in Pranay's words. Each line reads its own license switch: the
 * section only appears once the real estate license is live, the mortgage line drops out when the
 * mortgage license goes live (write its replacement then), and the notary line says the
 * commission is in progress until NOTARY_COMMISSION_LIVE. Property management names Equity's PM company only once SITE_PROPERTY_MANAGEMENT_COMPANY
 * is filled in.
 */
function serviceStatusLines(): { label: string; text: string }[] {
  return [
    { label: "Buying and selling", text: `I'm your agent, licensed with ${SITE_BROKERAGE_NAME}.` },
    {
      label: "Property management",
      text: SITE_PROPERTY_MANAGEMENT_COMPANY
        ? `handled through ${SITE_PROPERTY_MANAGEMENT_COMPANY}.`
        : "coming soon for other owners, through Equity's property management team.",
    },
    ...(LICENSING.mlo
      ? []
      : [
          {
            label: "Mortgage",
            text: "I've passed the mortgage loan originator exam, but my license isn't active yet. Until it is, the loan pages are for learning only.",
          },
        ]),
    {
      label: "Notary",
      text: LICENSING.notary
        ? "remote online notarization as a commissioned notary public."
        : "my notary commission is in progress, and I'll take notarizations once it's active.",
    },
  ]
}

function WhoYoureWorkingWith() {
  return (
    <div className="text-left text-foreground/80">
      <h2 id="about-founder-heading" className="mb-4 text-center text-3xl font-bold text-foreground">
        Who you&apos;re working with
      </h2>
      <p className="mb-4 text-lg">
        I&apos;m Pranay Reddy Aleti. I started Ondo in {FOUNDED_YEAR} as a Utah landlord who wanted owning a rental
        to feel less like guesswork, and I built the software behind it myself.
      </p>
      <p className="mb-4 text-lg">
        In November 2026 I became a licensed Utah real estate agent, and I work out of Equity Real Estate&apos;s
        Advantage branch in Sandy. When you buy or sell with me, Equity is the brokerage behind the transaction and
        its broker supervises my work.
      </p>
      <p className="mb-2 text-lg">Here&apos;s where each service stands today:</p>
      <ul className="list-disc space-y-2 pl-6">
        {serviceStatusLines().map((line) => (
          <li key={line.label}>
            <strong className="font-semibold text-foreground">{line.label}:</strong> {line.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function AboutPage() {
  return (
    <main className="min-h-screen">
      <SEO
        title="About Ondo Real Estate"
        description={DESCRIPTION}
        pathname="/about"
        image={DEFAULT_OG_IMAGE_URL}
        jsonLd={[
          generateBreadcrumbJsonLd([
            { name: "Home", url: SITE_URL },
            { name: "About", url: `${SITE_URL}/about` },
          ]),
          generateServiceJsonLd({
            name: "Real estate services in Utah",
            description: "Rentals, property management, buying, selling, home loans and remote online notarization in Utah.",
            serviceType: "Real Estate Services",
            areaServed: "Utah",
          }),
        ]}
      />
      <PageBanner
        title="One local team, five services"
        subtitle={`Rent, buy, sell, manage, finance or notarize with the same people in Lehi, Utah, since ${FOUNDED_YEAR}.`}
        backgroundImage="/modern-office-building.webp"
      />

      <section className="bg-background py-16" aria-labelledby="about-services-heading">
        <div className="container mx-auto max-w-4xl px-4">
          <h2 id="about-services-heading" className="mb-8 text-center text-3xl font-bold text-foreground">
            What we do
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {services.map((service) => (
              <li key={service.href} className="rounded-lg border border-border bg-card p-5">
                <Link href={service.href} className="text-lg font-semibold text-primary underline underline-offset-4">
                  {service.name}
                </Link>
                <p className="mt-1 text-sm text-foreground/70">{service.line}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-sm text-foreground/70">
            We work in {UTAH_CITIES_SERVED} cities across Salt Lake, Utah, Davis and Weber counties.{" "}
            <Link href="/locations/" className="font-medium text-primary underline underline-offset-4">
              See the city guides
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="border-y border-border/40 bg-muted/30 py-16" aria-labelledby="about-how-heading">
        <div className="container mx-auto max-w-4xl px-4">
          <h2 id="about-how-heading" className="mb-8 text-center text-3xl font-bold text-foreground">
            How we work
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {howWeWork.map((item) => (
              <div key={item.title}>
                <h3 className="mb-2 text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-foreground/70">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-background py-16" aria-labelledby="about-founder-heading">
        <div className="container mx-auto max-w-3xl px-4 text-center">
          {LICENSING.re ? (
            <WhoYoureWorkingWith />
          ) : (
            <>
              <h2 id="about-founder-heading" className="mb-4 text-3xl font-bold text-foreground">
                Who runs Ondo
              </h2>
              <p className="text-lg text-foreground/70">
                Ondo Real Estate is founded and run by Pranay Reddy Aleti, a software engineer who became a Utah
                homeowner and landlord. The office is at {SITE_ADDRESS}.
              </p>
            </>
          )}
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/contact/">Contact us</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/founders-letter/">Read the founder&apos;s letter</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/licensing/">Licensing and disclosures</Link>
            </Button>
          </div>
          <p className="mt-10 text-sm text-foreground/60">
            Checking us out in an AI assistant? Ask{" "}
            <a href={SITE_CLAUDE_ASK_ONDO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4">
              <ClaudeBrandIcon className="h-4 w-4" />
              Claude
            </a>{" "}
            or{" "}
            <a href={SITE_CHATGPT_REFERRAL_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4">
              <ChatGptBrandIcon className="h-4 w-4" />
              ChatGPT
            </a>{" "}
            about Ondo Real Estate.
          </p>
        </div>
      </section>
    </main>
  )
}
