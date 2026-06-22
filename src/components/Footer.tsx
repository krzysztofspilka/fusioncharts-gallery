/**
 * Site footer mirroring fusioncharts.com: Product / Developer / Company /
 * Support link columns plus a Connect column with social links and copyright.
 * All destinations come from the catalog (single source of truth). Social marks
 * are simple original glyphs, not copied brand assets.
 */
import { COPYRIGHT, FOOTER_COLUMNS, SOCIAL_LINKS, TRIAL_URL, type SocialIconName } from "@/lib/catalog";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:grid-cols-5 lg:px-10">
        {FOOTER_COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-dim">{col.title}</p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-muted transition hover:text-ink"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            {col.title === "Product" && (
              <a
                href={TRIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-mint mt-4 inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold"
              >
                Free Trial
              </a>
            )}
          </div>
        ))}

        <div className="col-span-2 md:col-span-3 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-dim">Connect</p>
          <p className="mt-4 text-sm text-muted">Join the FusionCharts community</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SOCIAL_LINKS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition hover:border-line-strong hover:text-ink"
              >
                <SocialGlyph name={s.icon} />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-5 text-xs text-dim sm:px-6 lg:px-10">
          <p>{COPYRIGHT}</p>
          <p>Unofficial demo built with FusionCharts, React 19 and Next.js — not an official property.</p>
        </div>
      </div>
    </footer>
  );
}

/** Minimal original social marks (currentColor). */
function SocialGlyph({ name }: { name: SocialIconName }) {
  const common = { width: 17, height: 17, viewBox: "0 0 24 24", "aria-hidden": true as const };
  switch (name) {
    case "x":
      return (
        <svg {...common} fill="currentColor">
          <path d="M17.5 3h2.7l-5.9 6.7L21 21h-5.4l-4.2-5.5L6.5 21H3.8l6.3-7.2L3 3h5.5l3.8 5.1L17.5 3Zm-1 16h1.5L8 5H6.4l10.1 14Z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg {...common} fill="currentColor">
          <path d="M6.1 8.6H3.4V21h2.7V8.6ZM4.7 4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2ZM21 21h-2.7v-6c0-1.5-.5-2.5-1.9-2.5-1 0-1.6.7-1.9 1.4-.1.3-.1.6-.1 1V21H11.8s.04-9.7 0-10.7h2.6v1.5c.4-.6 1-1.5 2.6-1.5 1.9 0 3.4 1.2 3.4 3.9V21Z" />
        </svg>
      );
    case "facebook":
      return (
        <svg {...common} fill="currentColor">
          <path d="M14 7h2V4h-2.3C11 4 10 5.6 10 7.4V9H8v3h2v9h3v-9h2.3l.4-3H13V7.6c0-.4.3-.6.7-.6Z" />
        </svg>
      );
    case "github":
      return (
        <svg {...common} fill="currentColor">
          <path d="M12 3a9 9 0 0 0-2.8 17.5c.4.1.6-.2.6-.4v-1.6c-2.3.5-2.8-1-2.8-1-.4-1-1-1.3-1-1.3-.8-.5 0-.5 0-.5.9.1 1.3.9 1.3.9.8 1.3 2 .9 2.5.7.1-.6.3-.9.6-1.1-1.9-.2-3.8-.9-3.8-4 0-.9.3-1.6.9-2.2-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.3.8a8 8 0 0 1 4.2 0c1.6-1 2.3-.8 2.3-.8.5 1.1.2 1.9.1 2.1.6.6.9 1.3.9 2.2 0 3.1-1.9 3.8-3.8 4 .3.3.6.8.6 1.6v2.4c0 .2.2.5.6.4A9 9 0 0 0 12 3Z" />
        </svg>
      );
    case "rss":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx="5" cy="19" r="1.5" fill="currentColor" stroke="none" />
          <path d="M4 11a9 9 0 0 1 9 9M4 5a15 15 0 0 1 15 15" />
        </svg>
      );
  }
}
