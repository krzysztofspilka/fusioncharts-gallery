import { AI, AI_MCP, AI_SKILLS } from "@/lib/website/ai";
import { COMPANY, CONTACT, CUSTOMERS } from "@/lib/website/company";
import { ACCESSIBILITY, ENTERPRISE, LICENSING, RELEASES_PAGE, SECURITY, SUPPORT } from "@/lib/website/enterprise";
import { GUIDE_WEBSITE, RESOURCES } from "@/lib/website/guides";
import { HOME, PRODUCTS } from "@/lib/website/home";
import { STORY_WEBSITE } from "@/lib/website/stories";
import { FUSIONCHARTS, FUSIONEXPORT, FUSIONGRID, FUSIONMAPS, FUSIONSTOCK, FUSIONTIME, LENS } from "@/lib/website/products";
import { PARTNERS } from "@/lib/website/partners";
import { TRIAL_PAGE } from "@/lib/website/trial";
import type { WebsitePage } from "@/lib/website/types";

/** Every page of the website that is drawn from its copy alone. Pricing has a page of its own, from `lib/plans`, and so does the free trial. */
export const WEBSITE: readonly WebsitePage[] = [
  HOME,
  PRODUCTS,
  FUSIONCHARTS,
  FUSIONSTOCK,
  FUSIONMAPS,
  FUSIONTIME,
  FUSIONGRID,
  FUSIONEXPORT,
  LENS,
  AI,
  AI_MCP,
  AI_SKILLS,
  ENTERPRISE,
  SECURITY,
  ACCESSIBILITY,
  SUPPORT,
  LICENSING,
  RELEASES_PAGE,
  CUSTOMERS,
  ...STORY_WEBSITE,
  RESOURCES,
  ...GUIDE_WEBSITE,
  PARTNERS,
  COMPANY,
  CONTACT,
  TRIAL_PAGE,
];
