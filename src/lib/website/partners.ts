import { ROUTES } from "@/lib/routes";
import { LINKS } from "@/lib/website/links";
import type { WebsitePage } from "@/lib/website/types";

const WRITE = { label: "Write to our partner team", href: LINKS.partnerMail };

/** The Partners page, for companies that want to resell FusionCharts. `resellers.ts` has the ones that do. */
export const PARTNERS: WebsitePage = {
  path: ROUTES.partners,
  title: "Partners",
  description: "What you get when you resell FusionCharts, from discounts to a partner manager of your own.",
  hero: {
    heading: "Grow with FusionCharts",
    line: "More than 100 partners sell our products around the world. Join them.",
    shape: "knot",
    actions: [WRITE, { label: "See our resellers", href: ROUTES.resellers }],
  },
  parts: [
    {
      kind: "points",
      id: "offer",
      heading: "What you get",
      items: [
        { title: "Earn again and again", text: "You get your discount when you sell a license, and once more each time your client renews it." },
        { title: "Extra rewards", text: "Incentives reward good results and loyalty. Special ones run through the year." },
        { title: "One person to call", text: "Your partner manager answers every question, on sales and on the product." },
        { title: "Help to win a deal", text: "We can join a call with your client, or show them a demo made for them." },
        { title: "Marketing, ready to use", text: "You get brochures and email templates. You can also use our logo and the reseller badge." },
        { title: "Training for your team", text: "We teach your people with demos and webinars, and help when someone new joins." },
      ],
    },
    {
      kind: "text",
      id: "who",
      heading: "Who we look for",
      paragraphs: [
        "We look for resellers who know how large companies and governments buy, or who work with software makers.",
        "Do you have only one client in mind? You can sell to them without registering. Write to us first, and we'll help you.",
      ],
    },
    {
      kind: "points",
      id: "steps",
      heading: "How to start",
      items: [
        { title: "1. Write to us", text: "Tell us about your company, and where you sell.", link: WRITE },
        { title: "2. Register", text: "Our partner team answers soon, and helps you through it." },
        { title: "3. Make your first sale", text: "Your client gets an email with a link to download FusionCharts. Nothing needs to be shipped." },
      ],
    },
    {
      kind: "questions",
      id: "questions",
      items: [
        { q: "How large is my discount?", a: "It depends on your partner level. The partner team will tell you what applies to you." },
        { q: "How do I get a quote for a client?", a: "Ask your partner manager, or write to partners@fusioncharts.com. Tell us who your client is, and which license they need." },
        { q: "Do my clients get support and updates?", a: "Yes, for as long as their license is active." },
        { q: "What if my client sells a SaaS product, or runs it on their own servers?", a: "Send us the details of the project. The partner team will help you with the right license and its price." },
        { q: "Can you help my client build a dashboard?", a: "Yes. Our team builds dashboards for clients, and advises them on their own." },
      ],
    },
  ],
  closing: { heading: { first: "Let's sell", second: "great charts together" }, line: "Write to partners@fusioncharts.com, and we'll take it from there.", actions: [WRITE, { label: "See our resellers", href: ROUTES.resellers }] },
};
