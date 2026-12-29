import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Excerpt } from "@/components/dashboards/kit";
import { DashboardView, prefetchDashboard } from "@/components/dashboards/registry";
import { ArrowRightIcon } from "@/components/Icon";
import { Link } from "@/components/Link";
import { useDrawn, useLayers } from "@/components/website/Layers";
import { dashboardHref } from "@/lib/dashboards";
import type { Industry, Part } from "@/lib/website/types";
import "./excerpt.css";

/** The industries' signs, on a grid of 24. */
const SIGNS: Record<Industry["icon"], ReactNode> = {
  finance: <path d="M7 4v3M7 15v4M17 5v4M17 16v3M4.5 7h5v8h-5ZM14.5 9h5v7h-5Z" />,
  energy: <path d="M13 3 5 13.5h6L10 21l9-11.5h-6.5L13 3Z" />,
  health: <path d="M12 20s-7.5-4.4-8.8-9.2C2.3 7.3 4.5 5 7.2 5c2 0 3.6 1.1 4.8 3 1.2-1.9 2.8-3 4.8-3 2.7 0 4.9 2.3 4 5.8C19.5 15.6 12 20 12 20Z" />,
  transport: <path d="M8 3.5h8a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 16 17.5H8A2.5 2.5 0 0 1 5.5 15V6A2.5 2.5 0 0 1 8 3.5ZM5.5 11h13M9 14.2h.01M15 14.2h.01M8.5 17.5 6.5 21M15.5 17.5l2 3.5" />,
  manufacturing: <path d="M3.5 20V9.5l5.5 3.5V9.5l5.5 3.5V4h6v16ZM8 16.5h.01M12 16.5h.01M16 16.5h.01" />,
  software: <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />,
};

/**
 * Home's industries. Picking one moves the dark mark in the list, and the main chart of its dashboard fades in beside it. The
 * dashboard runs as it does on its own page, only while it is the one on the screen.
 */
export function Industries({ part }: { part: Extract<Part, { kind: "industries" }> }) {
  const { id, heading, items, link } = part;
  const [seen, setSeen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<readonly number[]>([1]);
  const { at, shown, begun, begin, finish, show } = useLayers(0, near, seen);

  useEffect(() => {
    const sight = new IntersectionObserver(([{ isIntersecting }]) => setSeen(isIntersecting), { threshold: 0.1 });
    sight.observe(stage.current!);
    return () => sight.disconnect();
  }, []);
  useEffect(() => {
    if (!seen) return;
    const later = setTimeout(() => items.forEach(({ dashboard }) => prefetchDashboard(dashboard)), 1500);
    return () => clearTimeout(later);
  }, [seen, items]);

  // The next industry in the list is drawn ahead.
  const pick = (i: number) => {
    show(i);
    setNear([(i + 1) % items.length]);
  };

  return (
    <div className="web-industries">
      <div className="web-industry-side">
        <h2 id={`${id}-heading`} className="web-heading">
          {heading}
        </h2>
        <div className="web-industry-list" role="group" aria-label="Industry" style={{ "--at": at } as CSSProperties}>
          {items.map(({ name, icon }, i) => (
            <button key={name} type="button" aria-pressed={i === at} onClick={() => pick(i)} onPointerEnter={() => begin(i)} onFocus={() => begin(i)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {SIGNS[icon]}
              </svg>
              {name}
            </button>
          ))}
        </div>
        <Link className="web-more" href={link.href}>
          {link.label}
          <ArrowRightIcon size={18} />
        </Link>
      </div>
      <div className="web-industry-stage" ref={stage}>
        <div className="web-live-layers">
          {items.map((item, i) => begun.includes(i) && <Slide key={item.name} item={item} on={i === shown} runs={seen && i === shown} onDrawn={() => finish(i)} />)}
        </div>
        <div className="web-industry-see">
          {items.map(({ name, dashboard, see }, i) => (
            <div key={name} data-on={i === at ? "" : undefined} inert={i !== at}>
              <Link href={dashboardHref(dashboard)} className="web-button">
                {see}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The main chart of one dashboard. A dashboard out of sight draws once and then waits. */
function Slide({ item, on, runs, onDrawn }: { item: Industry; on: boolean; runs: boolean; onDrawn: () => void }) {
  const layer = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);
  useDrawn(layer, () => {
    setDrawn(true);
    onDrawn();
  });
  return (
    <div className="web-live-layer web-excerpt" ref={layer} data-dashboard={item.dashboard} data-on={on ? "" : undefined} inert={!on} aria-hidden={on ? undefined : true}>
      <Excerpt panel={item.panel} title={item.title}>
        <DashboardView slug={item.dashboard} on={runs || !drawn} />
      </Excerpt>
    </div>
  );
}
