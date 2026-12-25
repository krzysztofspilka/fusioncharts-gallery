import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import "./tokens.css";

export const metadata: Metadata = { title: "Solar electricity by country" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    // The theme is on this element before React starts, so React has to accept a class it did not write.
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class">{children}</ThemeProvider>
      </body>
    </html>
  );
}
