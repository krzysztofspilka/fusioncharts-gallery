import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { Gate } from "@/components/Gate";
import { themeInitScript } from "@/components/theme";

export const metadata: Metadata = {
  title: {
    default: "FusionCharts Demo Catalog",
    template: "%s · FusionCharts Demo",
  },
  description:
    "An interactive catalog of FusionCharts chart types built with Next.js and React — live demos, copy-paste code and theming.",
  applicationName: "FusionCharts Demo Catalog",
  // Private demo: keep every page out of all search indexes.
  robots: { index: false, follow: false, nocache: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <Gate>
          <AppShell>{children}</AppShell>
        </Gate>
      </body>
    </html>
  );
}
