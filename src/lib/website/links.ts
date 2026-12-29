import { docHref } from "@/lib/docs/outline";
import { CART_URL } from "@/lib/site";
import { ROUTES } from "@/lib/routes";
import type { Action } from "@/lib/website/types";

/** Addresses the website pages share. FusionCharts and Idera publish everything listed here. */
const IDERA = "https://www.ideracorp.com";
const FILES = `${IDERA}/~/media/IderaInc/Files`;

export const TRIAL: Action = { label: "Try for free", href: ROUTES.download };
export const SALES: Action = { label: "Contact sales", href: ROUTES.contact };
export const DEMOS: Action = { label: "Explore the demos", href: ROUTES.charts };

/** A link to a page of the docs. */
export const docs = (section: string, slug: string, label = "Read the docs"): Action => ({ label, href: docHref(section, slug) });

export const LINKS = {
  supportPortal: "https://support.fusioncharts.com",
  updateCenter: "https://puc.fusioncharts.com",
  salesMail: "mailto:sales@fusioncharts.com",
  supportMail: "mailto:support@fusioncharts.com",
  helloMail: "mailto:hello@fusioncharts.com",
  partnerMail: "mailto:partners@fusioncharts.com",
  accessibilityGuide: docHref("accessibility", "overview"),
  exporting: docHref("export", "in-the-browser"),
  changeLog: docHref("changelog", "version-4"),
  cart: CART_URL,
  /** FusionDev AI, which draws charts from words. It is an app of its own on fusioncharts.com. */
  fusionDev: "https://www.fusioncharts.com/askfusiondev-ai",
  careers: `${IDERA}/careers`,
  legal: `${IDERA}/legal/FusionCharts`,
  subscription: `${FILES}/FusionCharts/FusionCharts%20Master%20Software%20Subscription%20Agreement%20010126ns%20FORM`,
  perpetual: `${FILES}/FusionCharts/FusionCharts%20Master%20Software%20License%20Agreement%20010126ns%20FORM`,
  securityOverview: `${FILES}/Idera%20Inc%20Security%20and%20Risk%20Assessment%20Overview%2020250224`,
  securityStatement: `${IDERA}/Legal/FusionCharts/SecurityStatement`,
  gdpr: `${IDERA}/Legal/gdpr`,
  transfers: `${IDERA}/Legal/Data-Transfer-Impact-Assessment`,
  privacy: `${IDERA}/Legal/PrivacyPolicy`,
  accessibilityStatement: `${IDERA}/Legal/Web-Accessibility-Statement`,
  exportCompliance: `${IDERA}/Legal/Export-Compliance-Policy`,
  conduct: `${IDERA}/Legal/Idera-and-its-subsidiaries-Code-of-Conduct`,
};
