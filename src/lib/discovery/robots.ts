/**
 * AI crawlers and assistants by their robots.txt names, each from its vendor's own crawler documentation. With
 * indexing on, robots.txt names each one in a group that allows the whole site, so a crawler that looks only for its
 * own name still finds a rule. Every other crawler, search engines included, follows the `*` group.
 */
export const AI_CRAWLERS = [
  // OpenAI: model training, ChatGPT search, and pages a ChatGPT user asks for.
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  // Anthropic: model training, Claude's search, and pages a Claude user asks for.
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  // Perplexity: search results, and pages a user asks for.
  "PerplexityBot",
  "Perplexity-User",
  // Google: the AI-use token for Gemini and Vertex AI, its generic crawler, and Vertex AI Agents.
  "Google-Extended",
  "GoogleOther",
  "Google-CloudVertexBot",
  // Apple: the AI-use token for Apple's models.
  "Applebot-Extended",
  // Meta: model training and AI search, and pages a user asks for.
  "meta-externalagent",
  "meta-webindexer",
  "meta-externalfetcher",
  // Amazon: Alexa answers and search, and pages a user asks for.
  "Amazonbot",
  "Amzn-SearchBot",
  "Amzn-User",
  // Mistral: training, Le Chat search, and pages a user asks for.
  "MistralAI-Training",
  "MistralAI-Index",
  "MistralAI-User",
  // DuckDuckGo's AI-assisted answers, and Common Crawl's open dataset, which many models train on.
  "DuckAssistBot",
  "CCBot",
] as const;

interface RobotsOptions {
  /** True when the build may be indexed: see `indexingEnabled` in ./indexing. */
  indexing: boolean;
  /** Absolute addresses of the sitemap, the llms.txt guide and one Markdown twin to show the pattern. */
  sitemap: string;
  llms: string;
  llmsFull: string;
  markdownExample: string;
}

/**
 * The site's robots.txt. Closed, every crawler is turned away from every page, as on a test copy. Open, every crawler
 * may read everything, AI crawlers are named, and the file points to the sitemap. Comments mention llms.txt, which
 * robots.txt has no field for.
 */
export function robotsTxt(options: RobotsOptions): string {
  if (!options.indexing) {
    return [
      "# This copy of the site is kept out of search engines and AI crawlers.",
      "# A production build with SITE_INDEXING=on and SITE_URL set to its https address opens it.",
      "User-agent: *",
      "Disallow: /",
      "",
    ].join("\n");
  }
  return [
    "# FusionCharts Demo Catalog: search engines and AI crawlers may read every page.",
    `# A guide for language models: ${options.llms}`,
    `# The important pages in one Markdown file: ${options.llmsFull}`,
    `# Every page also has a Markdown copy at its own address plus .md, such as ${options.markdownExample}`,
    "",
    "User-agent: *",
    "Allow: /",
    "",
    ...AI_CRAWLERS.map((name) => `User-agent: ${name}`),
    "Allow: /",
    "",
    `Sitemap: ${options.sitemap}`,
    "",
  ].join("\n");
}
