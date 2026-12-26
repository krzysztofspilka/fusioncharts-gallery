import { ROUTES } from "@/lib/routes";
import { SALES, TRIAL } from "@/lib/website/links";
import type { Part, WebsitePage } from "@/lib/website/types";

/** The Pricing page's words. The plans themselves are in `lib/plans`. */
export const PRICING = {
  path: ROUTES.pricing,
  title: "Pricing",
  description: "FusionCharts plans and prices. Every plan has every chart and map.",
  heading: "Every chart in every plan",
  line: "Choose by the size of your team and the app you build.",
  billing: "How you pay",
  tag: "Covers SaaS apps",
  compare: "Compare the plans",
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
  closing: { heading: { first: "Build first,", second: "buy later" }, line: "Test every chart free for 14 days.", actions: [TRIAL, SALES] } satisfies WebsitePage["closing"],
};
