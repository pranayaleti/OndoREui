import { createRequire } from "node:module"
import { describe, expect, it } from "vitest"
import agentDiscoveryConfig from "./agent-discovery-config.json"
import { toAbsoluteSiteUrl } from "./url"
import { LICENSING_LIVE } from "./site"
import {
  AGENT_MARKDOWN_TWINS,
  AI_CRAWLER_AGENTS,
  buildLlmsFullTxtBody,
  buildLlmsJsonData,
  buildLlmsTxtBody,
  buildWhoRunsOndoLines,
  buildRobotsTxtBody,
  buildSitemapMdBody,
  getSiteIndexSections,
  LLMS_DISCLOSURES_BLOCK,
  SITE_INDEX_LAYOUT,
  SITE_INDEX_NOT_LISTED,
  getSiteIndexCatalogHrefs,
} from "./site-index"
import { getBlogPosts } from "./blog-posts"

// next-sitemap.config.js is CJS; load it once for the drift tests below so we
// verify the two robots.txt producers stay in lockstep.
const requireCjs = createRequire(import.meta.url)
// eslint-disable-next-line @typescript-eslint/no-var-requires
const nextSitemapConfig = requireCjs("../next-sitemap.config.js") as {
  transform: (config: unknown, path: string) => Promise<unknown>
  robotsTxtOptions: {
    policies: Array<{ userAgent: string; allow: string[]; disallow: string[] }>
    transformRobotsTxt: (config: { siteUrl: string }, robotsTxt: string) => Promise<string>
  }
}

describe("LLM briefs", () => {
  it("keeps identical disclosures on llms.txt and llms-full.txt", () => {
    const brief = buildLlmsTxtBody()
    const full = buildLlmsFullTxtBody()
    expect(LLMS_DISCLOSURES_BLOCK).toContain("## Required disclosures")
    expect(brief).toContain(LLMS_DISCLOSURES_BLOCK)
    expect(full).toContain(LLMS_DISCLOSURES_BLOCK)
  })

  it("does not invent NMLS numbers or imply a credit decision", () => {
    const combined = `${buildLlmsTxtBody()}\n${buildLlmsFullTxtBody()}`
    expect(combined).toContain("NMLS ID on file")
    expect(combined).not.toMatch(/NMLS\s*#?\s*123456/i)
    expect(combined).not.toMatch(/pre-?approved/i)
  })

  it("points crawlers at the generated briefs instead of a per-city index.txt tree", () => {
    for (const body of [buildLlmsTxtBody(), buildLlmsFullTxtBody()]) {
      expect(body).toMatch(/Do not fetch a per-city index\.txt tree/)
      expect(body).toContain("/llms.txt")
    }
  })

  it("does not advertise /loans/heloc/index.txt, which the static export overwrites with an RSC payload", () => {
    expect(buildLlmsTxtBody()).not.toContain("/loans/heloc/index.txt")
    expect(buildLlmsFullTxtBody()).not.toContain("/loans/heloc/index.txt")
  })

  it("tells agents how to fetch Markdown via Accept: text/markdown", () => {
    const brief = buildLlmsTxtBody()
    expect(brief).toMatch(/How to fetch Markdown/i)
    expect(brief).toMatch(/Accept: text\/markdown/)
    expect(brief).toMatch(/sibling `?\.md`? file/i)
    expect(brief).toContain("/about.md")
    for (const twin of AGENT_MARKDOWN_TWINS) {
      expect(brief).toContain(twin.md)
    }
  })

  it("lists sitemap.md and calculator Markdown twins in the extended brief", () => {
    const full = buildLlmsFullTxtBody()
    expect(full).toContain("/sitemap.md")
    expect(full).toContain("/calculators/{slug}.md")
  })
})

describe("robots.txt", () => {
  it("explicitly allows the LLM briefs and Markdown twins", () => {
    const robots = buildRobotsTxtBody()
    expect(robots).toContain("Allow: /llms.txt")
    expect(robots).toContain("Allow: /llms-full.txt")
    expect(robots).toContain("Allow: /.well-known/llms.txt")
    expect(robots).toContain("Allow: /sitemap.md")
    expect(robots).toContain("Allow: /index.md")
  })

  it("declares Content-Signal (search, ai-input, ai-train) inside the UA=* group", () => {
    const robots = buildRobotsTxtBody()
    expect(robots).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=yes")
    const uaStar = robots.slice(robots.indexOf("User-agent: *"))
    expect(uaStar).toMatch(/Content-Signal:/)
  })

  it("includes ClaudeBot alongside legacy Claude-Web / Anthropic-AI entries", () => {
    expect(AI_CRAWLER_AGENTS).toContain("ClaudeBot")
    expect(AI_CRAWLER_AGENTS).toContain("Claude-Web")
    expect(AI_CRAWLER_AGENTS).toContain("Anthropic-AI")
    const robots = buildRobotsTxtBody()
    expect(robots).toMatch(/^User-agent: ClaudeBot$/m)
  })
})

describe("robots.txt drift between App Router route and next-sitemap", () => {
  // In production, `postbuild → next-sitemap` overwrites `out/robots.txt`.
  // In dev and any environment where next-sitemap doesn't run, the App Router
  // route wins. Both must serve the same policy, otherwise crawlers see
  // different rules depending on which build ran last.
  it("uses the same AI crawler user-agent list in both producers", () => {
    const uaFromConfig = new Set(
      nextSitemapConfig.robotsTxtOptions.policies
        .map((p) => p.userAgent)
        .filter((ua) => ua !== "*"),
    )
    const uaFromCode = new Set(AI_CRAWLER_AGENTS)
    expect([...uaFromConfig].sort()).toEqual([...uaFromCode].sort())
  })

  it("both allow the LLM briefs and Markdown twins", () => {
    const uaStar = nextSitemapConfig.robotsTxtOptions.policies.find((p) => p.userAgent === "*")
    expect(uaStar).toBeDefined()
    for (const path of ["/llms.txt", "/llms-full.txt", "/.well-known/llms.txt", "/sitemap.md", "/index.md"]) {
      expect(uaStar!.allow).toContain(path)
    }
  })

  it("both disallow the same private prefixes", () => {
    const uaStar = nextSitemapConfig.robotsTxtOptions.policies.find((p) => p.userAgent === "*")
    expect(uaStar).toBeDefined()
    const expected = new Set([
      ...agentDiscoveryConfig.privateRoutePrefixes,
      ...agentDiscoveryConfig.extraDisallow,
    ])
    expect(new Set(uaStar!.disallow)).toEqual(expected)
  })

  it("next-sitemap's transform injects Content-Signal directly after UA=*", async () => {
    const sample = "# *\nUser-agent: *\nAllow: /\nDisallow: /admin\n\n# GPTBot\nUser-agent: GPTBot\nAllow: /\n"
    const out = await nextSitemapConfig.robotsTxtOptions.transformRobotsTxt(
      { siteUrl: "https://example.com" },
      sample,
    )
    expect(out).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=yes")
    const lines = out.split("\n")
    const uaStar = lines.findIndex((l) => l === "User-agent: *")
    const csIdx = lines.findIndex((l) => l.startsWith("Content-Signal:"))
    expect(csIdx).toBe(uaStar + 1)
  })
})

describe("sitemap.md", () => {
  it("renders an H1, blockquote description, and Markdown links", () => {
    const body = buildSitemapMdBody()
    expect(body).toMatch(/^# Ondo Real Estate, Markdown sitemap/m)
    expect(body).toMatch(/^> Curated index of every public page/m)
    expect(body).toMatch(/\[.+\]\(https?:\/\/.+\)/)
  })

  it("links calculator entries to their Markdown twins", () => {
    const body = buildSitemapMdBody()
    expect(body).toMatch(/\/calculators\/mortgage-payment\/\)/)
    expect(body).toMatch(/\/calculators\/mortgage-payment\.md\)/)
  })

  it("lists every first-party Markdown twin", () => {
    const body = buildSitemapMdBody()
    for (const twin of AGENT_MARKDOWN_TWINS) {
      expect(body).toContain(twin.md)
    }
  })
})

describe("llms.json", () => {
  it("exposes content negotiation metadata and Markdown twins", () => {
    const data = buildLlmsJsonData()
    expect(data.contentNegotiation.acceptHeader).toBe("text/markdown")
    expect(data.resources.markdownSitemap).toMatch(/\/sitemap\.md$/)
    expect(data.contentNegotiation.firstPartyMarkdownTwins.length).toBe(AGENT_MARKDOWN_TWINS.length)
  })
})

describe("HTML sitemap hubs", () => {
  it("lists local-guide hubs and does not send property search to /search", () => {
    const hrefs = getSiteIndexSections().flatMap((section) => section.links.map((link) => link.href))
    expect(hrefs).toContain("/moving-to-utah")
    expect(hrefs).toContain("/market-reports")
    expect(hrefs).toContain("/neighborhoods")
    expect(hrefs).toContain("/schools")
    expect(hrefs).not.toContain("/search")
  })
})

describe("next-sitemap exclusions", () => {
  it("drops token shells and noindex utilities", async () => {
    const cfg = nextSitemapConfig
    const excluded = [
      "/apply/_",
      "/invite/_",
      "/tenantOnboarding/_",
      "/visit/confirm/__ondo_visit_export_shell__",
      "/visit/schedule/__ondo_schedule_export_shell__",
      "/search",
      "/chat",
      "/verify",
      "/unsubscribe",
      "/referral",
      "/referral/",
      // ZIP pages canonicalize to their city page, so they stay out of the sitemap.
      "/property-management/zip/84043/",
      "/buy-sell/zip/84121",
      "/loans/zip/84003/",
    ]
    for (const path of excluded) {
      expect(await cfg.transform(cfg, path), path).toBeNull()
    }
    expect(await cfg.transform(cfg, "/buy-sell")).not.toBeNull()
    expect(await cfg.transform(cfg, "/property-management/lehi/")).not.toBeNull()
    expect(await cfg.transform(cfg, "/")).not.toBeNull()
  })

  it("emits absolute hreflang URLs that do not double the path", async () => {
    const cfg = nextSitemapConfig
    const buySell = (await cfg.transform(cfg, "/buy-sell")) as {
      alternateRefs: Array<{ href: string; hrefIsAbsolute?: boolean }>
    }
    expect(buySell.alternateRefs[0].hrefIsAbsolute).toBe(true)
    expect(buySell.alternateRefs[0].href).toMatch(/\/buy-sell\/$/)
    expect(buySell.alternateRefs[0].href).not.toMatch(/\/buy-sell\/buy-sell/)
  })

  it("keeps file-like paths (robots.txt, llms.txt, index.md) out of the XML sitemap", async () => {
    const cfg = nextSitemapConfig as typeof nextSitemapConfig & { additionalPaths?: unknown }
    for (const path of [
      "/robots.txt",
      "/llms.txt",
      "/llms-full.txt",
      "/.well-known/llms.txt",
      "/llms.json",
      "/index.md",
      "/sitemap.md",
      "/.well-known/agents.json",
    ]) {
      expect(await cfg.transform(cfg, path), path).toBeNull()
    }
    expect(cfg.additionalPaths).toBeUndefined()
  })
})

describe("site index layout", () => {
  const sections = getSiteIndexSections()
  const listed = sections.flatMap((section) => section.links.map((link) => link.href))

  it("leads with the services people come for: buy, sell, then loans", () => {
    expect(sections.slice(0, 3).map((section) => section.id)).toEqual(["buy", "sell", "loans"])
  })

  it("lists every page once", () => {
    expect(new Set(listed).size).toBe(listed.length)
  })

  it("never lists noindexed pages or template examples", () => {
    for (const href of SITE_INDEX_NOT_LISTED) expect(listed).not.toContain(href)
  })

  // A page dropped from the layout would silently vanish from the sitemap and the llms files.
  it("places every catalog page somewhere unless it is hidden on purpose", () => {
    const missing = getSiteIndexCatalogHrefs().filter((href) => !listed.includes(href) && !SITE_INDEX_NOT_LISTED.has(href))
    expect(missing).toEqual([])
  })

  it("resolves every page the layout names", () => {
    const named = SITE_INDEX_LAYOUT.flatMap((section) => ("hrefs" in section ? section.hrefs : []))
    const unresolved = named.filter((href) => !listed.includes(href) && !SITE_INDEX_NOT_LISTED.has(href))
    expect(unresolved).toEqual([])
  })

  it("lists exactly the indexable blog posts from the registry", () => {
    const blog = sections.find((section) => section.id === "blog")!.links.map((link) => link.href)
    expect(new Set(blog)).toEqual(new Set(["/blog", ...getBlogPosts().map((post) => `/blog/${post.slug}`)]))
  })
})

describe("Who runs Ondo", () => {
  it("names the founder, the founding dates and the profile in both briefs, with no license title while off", () => {
    expect(buildWhoRunsOndoLines(false).join("\n")).not.toMatch(/NMLS 2699085|real estate agent \(license/i)
    for (const brief of [buildLlmsTxtBody(), buildLlmsFullTxtBody()]) {
      expect(brief).toContain("## Who runs Ondo")
      expect(brief).toContain("Pranay Reddy Aleti, founder")
      expect(brief).toContain("May 2022")
      expect(brief).toContain("July 2022")
      expect(brief).toContain(toAbsoluteSiteUrl("/about/team/pranay-reddy-aleti/"))
      if (!LICENSING_LIVE) expect(brief).not.toMatch(/NMLS 2699085|real estate agent \(license/i)
    }
  })

  it("dates the first Utah home, not rentals, to 2019", () => {
    const lines = buildWhoRunsOndoLines(false).join("\n")
    expect(lines).toContain("a Utah homeowner since 2019")
    expect(lines).not.toMatch(/rental property since 2019/)
    expect(lines).toContain("over a decade")
  })

  it("adds the license titles and IDs once live", () => {
    const lines = buildWhoRunsOndoLines(true).join("\n")
    expect(lines).toMatch(/Utah real estate agent \(license /)
    expect(lines).toMatch(/loan officer \(NMLS 2699085/)
  })

  it("names only the live license and says the other is pending", () => {
    const agent = buildWhoRunsOndoLines({ re: true, mlo: false, notary: false }).join("\n")
    expect(agent).toMatch(/Utah real estate agent \(license /)
    expect(agent).toMatch(/Mortgage licensing in progress/)
    expect(agent).not.toMatch(/NMLS 2699085|never both/)
    const loan = buildWhoRunsOndoLines({ re: false, mlo: true, notary: false }).join("\n")
    expect(loan).toMatch(/^- Point of contact[^\n]*Loan officer \(NMLS 2699085/m)
    expect(loan).toMatch(/Real estate licensing in progress/)
    expect(loan).not.toMatch(/real estate agent \(license/)
    // The notary commission is reported pending on its own until NOTARY_COMMISSION_LIVE.
    expect(agent).toMatch(/Mortgage licensing in progress\. Notary commission in progress\./)
    expect(buildWhoRunsOndoLines({ re: false, mlo: false, notary: false }).join("\n")).toMatch(
      /Real estate and mortgage licensing in progress\. Notary commission in progress\. Check the licensing page/,
    )
    expect(buildWhoRunsOndoLines({ re: true, mlo: false, notary: true }).join("\n")).not.toMatch(/Notary commission in progress/)
  })

  it("adds the one-role-per-deal rule once both licenses are live, and the commission once commissioned", () => {
    expect(buildWhoRunsOndoLines(true).join("\n")).toMatch(/never both/)
    const notary = buildWhoRunsOndoLines({ re: false, mlo: false, notary: true }).join("\n")
    expect(notary).toMatch(/Commissioned Utah notary public \(commission /)
    expect(notary).toContain("https://secure.utah.gov/notary/search.html")
    expect(notary).not.toMatch(/never both/)
  })
})
