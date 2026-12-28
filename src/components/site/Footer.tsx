import { COPYRIGHT_HOLDER, LEGAL_LINKS, SOCIAL_LINKS, type SocialIconName } from "@/lib/site";
import { FOOTER_GROUPS } from "@/lib/menu";
import { Link } from "@/components/Link";
import { Wordmark } from "@/components/site/Wordmark";

const LINK = "text-sm text-muted transition hover:text-ink";

/** The site footer: the menu's groups as columns and the name under them, the same on every page. */
export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="shell grid grid-cols-2 gap-x-8 gap-y-12 px-5 pb-20 pt-16 sm:px-6 md:grid-cols-3 lg:grid-cols-6 lg:px-3">
        {FOOTER_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="text-sm font-semibold text-ink">{group.title}</p>
            <ul className="mt-4 space-y-2.5">
              {group.links.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith("/") ? (
                    <Link href={link.href} className={LINK}>
                      {link.label}
                    </Link>
                  ) : (
                    <a href={link.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line">
        <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 pb-10 pt-9 text-note text-dim sm:px-6 lg:px-3">
          <p>
            {/* The year the site was built, until `year.ts` puts in today's. */}
            © <span data-year="">{new Date().getFullYear()}</span> {COPYRIGHT_HOLDER}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {LEGAL_LINKS.map((link) => (
              <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                {link.label}
              </a>
            ))}
            <div className="flex flex-wrap gap-2">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="pop-small grid h-9 w-9 place-items-center rounded-lg !border-line text-muted hover:!border-ink"
                >
                  <SocialGlyph name={s.icon} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Wordmark />
    </footer>
  );
}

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
