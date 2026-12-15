import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icon";

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[70vh] w-full max-w-3xl place-items-center px-4 py-16 text-center">
      <div>
        <svg viewBox="0 0 320 190" className="mx-auto w-full max-w-md" role="img" aria-label="A line chart whose last point falls off the edge">
          <g stroke="var(--border)" strokeWidth="1">
            {[40, 80, 120].map((y) => (
              <line key={y} x1="24" x2="250" y1={y} y2={y} />
            ))}
          </g>
          <line x1="24" x2="250" y1="160" y2="160" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="24" x2="24" y1="20" y2="160" stroke="var(--border-strong)" strokeWidth="1.5" />
          <polyline
            className="nf-line"
            points="24,140 66,118 108,126 150,88 192,96 234,52 250,46"
            fill="none"
            stroke="var(--brand)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {[
            [66, 118],
            [108, 126],
            [150, 88],
            [192, 96],
            [234, 52],
          ].map(([x, y], i) => (
            <circle key={x} className="nf-dot" style={{ animationDelay: `${0.25 + i * 0.18}s` }} cx={x} cy={y} r="4" fill="var(--brand)" />
          ))}
          <circle className="nf-fall" cx="250" cy="46" r="7" fill="var(--accent)" />
        </svg>
        <p className="mt-6 font-mono text-sm text-dim">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">This page is off the chart</h1>
        <Link
          href="/"
          className="mt-8 inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand2"
        >
          Back to the demos <ArrowRightIcon size={16} />
        </Link>
      </div>
    </div>
  );
}
