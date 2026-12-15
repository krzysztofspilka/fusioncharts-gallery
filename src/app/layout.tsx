import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { themeInitScript } from "@/components/theme";

const SITE_URL = process.env.URL ?? process.env.DEPLOY_PRIME_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "FusionCharts Demo Catalog",
    template: "%s | FusionCharts Demo",
  },
  description:
    "An interactive catalog of FusionCharts chart types built with Next.js and React — live demos, copy-paste code and theming.",
  applicationName: "FusionCharts Demo Catalog",
  robots: { index: false, follow: false, nocache: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
