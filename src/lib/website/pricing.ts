import { ROUTES } from "@/lib/routes";
import { SALES, TRIAL } from "@/lib/website/links";
import { LEADING_BRANDS } from "@/lib/website/proof";
import { storyHref } from "@/lib/website/stories";
import type { Part, WebsitePage } from "@/lib/website/types";

const story = (slug: string) => ({ label: "Read the story", href: storyHref(slug) });

/** The Pricing page's words. The plans themselves are in `lib/plans`. */
export const PRICING = {
  path: ROUTES.pricing,
  title: "Pricing",
  description: "FusionCharts plans and prices, side by side. Every plan has every chart and map, and any number of people can view them.",
  heading: "Every chart in every plan",
  line: "Choose by the size of your team and the app you build.",
  billing: "How you pay",
  every: "In every plan",
  brands: { line: "28,000 companies build with FusionCharts", names: LEADING_BRANDS },
  /** Why the price is a safe one to pay: what customers say, then what a buyer looks into before signing. */
  trust: [
    {
      kind: "quotes",
      id: "customers",
      heading: "What customers say",
      rated: true,
      items: [
        { text: "FusionCharts took care of all our charting needs, allowing us to focus all our attention on our actual product.", name: "Arik Yavilevich", from: "CTO of ClickTale", link: story("clicktale") },
        { text: "I feel that the documentation is the best among all libraries or frameworks that we have ever used.", name: "Shashank ND", from: "Co-founder and CEO of Practo", link: story("practo") },
        { text: "It is a great product backed by excellent support.", name: "Vaughn Dumas", from: "Service Excellence Coordinator at ITS Tertiary Software", link: story("its-tertiary-software") },
      ],
    },
    {
      kind: "answers",
      id: "trust",
      heading: "A safe choice for years",
      text: "What your company will want to know before it buys.",
      since: 2002,
      years: { title: "In business since 2002", text: "FusionCharts is part of Idera, Inc. New versions keep coming, and each one has a public change log." },
      items: [
        { sign: "license", title: "Terms you can read first", text: "The license agreements are public, so your legal team can start today.", href: ROUTES.licensing },
        { sign: "security", title: "Ready for a security review", text: "Two standard questionnaires are already filled in. Ask sales for a copy.", href: ROUTES.security },
        { sign: "support", title: "People who answer", text: "Support comes with every plan. Enterprise plans get priority.", href: ROUTES.support },
        { sign: "accessibility", title: "Charts for every reader", text: "Over 50 chart types work with a keyboard and a screen reader.", href: ROUTES.accessibility },
      ],
      links: [{ label: "See enterprise features", href: ROUTES.enterprise }, SALES],
    },
  ] satisfies Part[],
  questions: {
    kind: "questions",
    id: "questions",
    items: [
      { q: "Which plan do I need for a SaaS app?", a: "Enterprise or Enterprise+. Both cover apps your customers subscribe to." },
      { q: "Does the price depend on how many people see the charts?", a: "No. Any number of people can view them." },
      { q: "Can I move to a bigger plan later?", a: "Yes. You pay only the difference." },
      { q: "Does an annual plan renew by itself?", a: "Yes, every 12 months, at the list price of that day. To stop it, write to us at least 30 days before the year ends." },
      { q: "Do prices include tax?", a: "No. Sales tax or VAT is added where it applies." },
      { q: "Can I pay by bank transfer?", a: "Yes, and by check too. Our sales team sets it up for you." },
    ],
  } satisfies Part,
  closing: { heading: { first: "Build first,", second: "buy later" }, line: "Test every chart free for 14 days.", action: TRIAL } satisfies WebsitePage["closing"],
};
