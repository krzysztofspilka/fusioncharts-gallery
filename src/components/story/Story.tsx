import { memo, useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource/instrument-serif/400-italic.css";
import quoteFont from "@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2?url";
import { useHydrated } from "@/lib/use-hydrated";
import { loadFusion, loadTheme } from "@/lib/fusion";
import type { Pack } from "@/lib/catalog";
import { BUILT_WITH, GLOBE_HINT, GLOBE_LABEL, MADE_TEXT, MADE_TITLE, SOURCES_TITLE, type Credit, type Quote, type Screen } from "@/components/story/copy";
import type { ChapterModel, Figure, StoryModel, Table } from "@/components/story/model";
import { Director, type Place } from "@/components/story/engine/director";
import { StoryChart } from "@/components/story/StoryCharts";
import "@/components/story/story.css";

/** Each chapter's own light, used sparingly: on its big number and its quotation's name. Violet runs under all of them. */
const ACCENT: Record<string, string> = {
  opening: "#a58cff",
  earth: "#8aa6ff",
  reach: "#a9bdf5",
  coda: "#b98cff",
};

/** The FusionCharts pack each kind of chapter chart needs, and the theme they all use, as `StoryCharts` and `charts` draw them. */
const FIGURE_PACKS: Record<Figure["kind"], Pack[]> = { day: ["widgets"], space: ["charts"] };
const CHART_THEME = "nova-dark";

const REDUCED = "(prefers-reduced-motion: reduce)";

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const query = matchMedia(REDUCED);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => matchMedia(REDUCED).matches,
    () => false,
  );
}

const accent = (id: string) => ({ "--story-accent": ACCENT[id] }) as CSSProperties;

function SrTables({ id, tables }: { id: string; tables: Table[] }) {
  return (
    <div id={id} className="story-sr">
      {tables.map((t) => (
        <table key={t.caption}>
          <caption>{t.caption}</caption>
          <thead>
            <tr>
              {t.head.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}

/** A quotation alone on its screen, with its source as the blockquote's `cite`. */
function QuoteScreen({ quote, reveal = true }: { quote: Quote; reveal?: boolean }) {
  return (
    <figure className={reveal ? "story-quote story-reveal" : "story-quote"}>
      <blockquote cite={quote.sources[0].url}>
        <p>{quote.text}</p>
      </blockquote>
      <figcaption>
        <span className="story-quote-who">{quote.who}</span>
        <span className="story-quote-work">{quote.work}</span>
      </figcaption>
    </figure>
  );
}

/** The size of a full-screen layer, measured once it is in the page. */
function useLayerSize(): [(el: HTMLElement | null) => void, { w: number; h: number }] {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    observer.current = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      const h = Math.round(entry.contentRect.height);
      setSize((s) => (Math.abs(s.w - w) > 1 || Math.abs(s.h - h) > 1 ? { w, h } : s));
    });
    observer.current.observe(el);
  }, []);
  return [ref, size];
}

/** One chapter. Memoised: a step change elsewhere in the story leaves it alone. */
const Chapter = memo(function Chapter({
  chapter,
  step,
  current,
  pinned,
  still,
  quotes,
}: {
  chapter: ChapterModel;
  step: number;
  /** The reader is in this chapter. Its chart leaves as the next chapter arrives. */
  current: boolean;
  /** The chapter's picture is pinned on screen. A chart shows only then, so it never slides in or out. */
  pinned: boolean;
  still: boolean;
  quotes: StoryModel["quotes"];
}) {
  const [layer, stage] = useLayerSize();
  const screen: Screen | undefined = chapter.screens[step];
  const showing = !!screen?.chart && current && pinned;
  // The item the current line is about; it stays lit after the reader passes the chart's last screen.
  const focus = chapter.screens.slice(0, Math.max(0, step) + 1).reduce((f, s) => s.focus ?? f, 0);
  // The chart draws in the first time its screen arrives, then stays drawn.
  const [arrived, setArrived] = useState(false);
  if (showing && !arrived) setArrived(true);
  const tableId = `${chapter.id}-data`;
  return (
    <section id={chapter.id} data-chapter-root className="story-chapter" aria-labelledby={`${chapter.id}-title`} style={accent(chapter.id)}>
      <header className="story-opener" data-scene={chapter.scene}>
        <div className="story-opener-text story-scrim">
          <p className="story-stat story-reveal">
            <span className="story-stat-value" data-long={chapter.number.length >= 4 || undefined}>
              {chapter.number}
            </span>
            <span className="story-stat-unit">{chapter.unit}</span>
          </p>
          <h2 id={`${chapter.id}-title`} className="story-title story-reveal">
            {chapter.headline}
          </h2>
          {chapter.line && <p className="story-lede story-reveal">{chapter.line}</p>}
        </div>
      </header>

      <div className="story-scrolly">
        <div className="story-steps">
          {chapter.screens.map((s, i) => (
            <div
              key={i}
              className="story-step"
              data-step={i}
              data-chapter={chapter.id}
              data-scene={s.scene}
              data-kind={s.quote ? "quote" : s.chart ? "chart" : "line"}
              data-active={step === i}
              data-past={i < step}
              data-slow={s.slow || undefined}
            >
              {s.quote ? <QuoteScreen quote={quotes[s.quote]} /> : <p className="story-say story-scrim">{s.line}</p>}
            </div>
          ))}
        </div>

        {chapter.figure ? (
          <figure
            ref={layer}
            className="story-figure"
            data-kind={chapter.figure.kind}
            data-show={showing}
            aria-labelledby={`${chapter.id}-figure`}
          >
            {/* The drawn chart is one image to screen readers, named and described by the data tables. If it fails to
                load, the notice and its Reload button stand in its place, where keyboards and screen readers reach them;
                only the mist is hidden from them. */}
            <div className="story-chart">
              <div className="story-chart-inner">
                {arrived && <StoryChart figure={chapter.figure} still={still} stage={stage} focus={focus} label={{ name: chapter.alt, describedBy: tableId }} />}
                <div className="story-mist" aria-hidden="true" />
              </div>
            </div>
            <figcaption id={`${chapter.id}-figure`} className="story-figtitle">
              {chapter.figure.kind === "day" ? chapter.figure.zooms[Math.min(focus, chapter.figure.zooms.length - 1)].title : chapter.figure.title}
            </figcaption>
            <SrTables id={tableId} tables={chapter.tables} />
          </figure>
        ) : (
          <SrTables id={tableId} tables={chapter.tables} />
        )}
      </div>
    </section>
  );
});

/**
 * The name, huge and dark, as the very last thing on the page: below the site's footer, the full width of the screen,
 * with its lower third cut off by the page's bottom edge. It is decoration, so screen readers skip it; the name is in
 * the page's heading. It is placed after the footer with a portal, since the footer comes after the page's main content.
 */
function Wordmark({ text }: { text: string }) {
  const [host] = useState(() => {
    const el = document.createElement("div");
    el.className = "story-wordmark-host";
    return el;
  });
  useEffect(() => {
    document.body.append(host);
    return () => host.remove();
  }, [host]);
  return createPortal(
    <div className="story-wordmark" aria-hidden="true">
      <span>{text}</span>
    </div>,
    host,
  );
}

function Credits({ title, items }: { title: string; items: Credit[] }) {
  return (
    <div>
      <h3>{title}</h3>
      <ul>
        {items.map((c) => (
          <li key={c.name}>
            {c.url ? (
              <a href={c.url} target="_blank" rel="noopener noreferrer">
                {c.name}
              </a>
            ) : (
              c.name
            )}
            , {c.role.charAt(0).toLowerCase() + c.role.slice(1)}. {c.licence}.
          </li>
        ))}
      </ul>
    </div>
  );
}

function Sources({ model }: { model: StoryModel }) {
  const count = model.chapters.reduce((n, c) => n + c.sources.length, 0) + Object.keys(model.quotes).length;
  return (
    <details id="sources" className="story-sources">
      <summary>
        {SOURCES_TITLE} <span>({count})</span>
      </summary>
      <div className="story-sources-body">
        {model.chapters.map((c) => (
          <div key={c.id}>
            <h3>{c.headline}</h3>
            <ul>
              {c.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
            {c.notes.map((n) => (
              <p key={n}>{n}</p>
            ))}
          </div>
        ))}
        <div>
          <h3>Quotations</h3>
          <ul>
            {Object.values(model.quotes).map((q) => (
              <li key={q.text}>
                {q.who}, {q.work}. {q.cite}{" "}
                {q.sources.map((s, i) => (
                  <span key={s.url}>
                    {i > 0 && " "}
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.name}
                    </a>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>{MADE_TITLE}</h3>
          {MADE_TEXT.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <Credits title="Built with" items={BUILT_WITH.software} />
        <Credits title="Data licenses" items={BUILT_WITH.data} />
      </div>
    </details>
  );
}

/** A control to stop all motion, hidden until a keyboard user reaches it, like a skip link. It is the page's first stop. */
function PauseControl({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  // Rendered only after hydration, so the host can be made here. The effect puts it right after the skip link, so
  // keyboard users meet "Skip to content" first and the pause control second.
  const [host] = useState(() => {
    const el = document.createElement("div");
    el.className = "story-pause-host";
    return el;
  });
  useEffect(() => {
    const skip = document.querySelector('body > a[href="#main"]');
    if (skip) skip.after(host);
    else document.body.prepend(host);
    return () => host.remove();
  }, [host]);
  return createPortal(
    <button type="button" className="story-pause" aria-pressed={paused} onClick={onToggle}>
      Pause motion
    </button>,
    host,
  );
}

/** The story: a WebGL stage, a quotation to open, two chapters with live charts, and the Pale Blue Dot to end. All the text is in the page's HTML. */
export function Story({ model }: { model: StoryModel }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const director = useRef<Director | null>(null);
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const [paused, setPaused] = useState(false);
  const still = reduced || paused;
  const [place, setPlace] = useState<Place>({ chapter: "opening", steps: {}, pinned: {} });

  useEffect(() => {
    if (!root.current || !canvas.current) return;
    const d = new Director(root.current, canvas.current, setPlace, { handle: handle.current, frame: frame.current });
    director.current = d;
    // Tests read the stage's frame count. The handle exists only in development, or when the address has `?debug`.
    const debug = import.meta.env.DEV || new URLSearchParams(window.location.search).has("debug");
    const handles = window as unknown as { __story?: Director };
    if (debug) handles.__story = d;
    return () => {
      d.dispose();
      director.current = null;
      if (handles.__story === d) delete handles.__story;
    };
  }, []);

  useEffect(() => director.current?.setMotion(!still), [still]);

  // Words rise into place as they reach the screen. Those already on screen when the page wakes stay put.
  useEffect(() => {
    const el = root.current;
    if (!el || still) return;
    const items = [...el.querySelectorAll<HTMLElement>(".story-reveal")];
    for (const item of items) if (item.getBoundingClientRect().top < window.innerHeight) item.classList.add("is-in");
    el.dataset.reveal = "on";
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) (e.target as HTMLElement).classList.add("is-in");
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    items.forEach((item) => io.observe(item));
    return () => {
      io.disconnect();
      delete el.dataset.reveal;
    };
  }, [still]);

  // FusionCharts loads once a chapter's first chart screen is within half a screen of coming into view, in an idle
  // moment, so a reader who stays on the opening quotation never pays for it. The first one sits about a screen below
  // the fold. The chapter's own pack and the charts' theme come with it.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const kinds = new Map<string, Figure["kind"] | undefined>(model.chapters.map((chapter) => [chapter.id, chapter.figure?.kind]));
    const idle: number[] = [];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const step = entry.target as HTMLElement;
          const kind = kinds.get(step.dataset.chapter ?? "");
          for (const other of el.querySelectorAll(`.story-step[data-chapter="${step.dataset.chapter}"]`)) io.unobserve(other);
          if (!kind) continue;
          const run = () => void Promise.all([loadFusion(FIGURE_PACKS[kind]), loadTheme(CHART_THEME)]).catch(() => undefined);
          if ("requestIdleCallback" in window) idle.push(requestIdleCallback(run, { timeout: 500 }));
          else run();
        }
      },
      { rootMargin: "0px 0px 50% 0px" },
    );
    el.querySelectorAll('.story-step[data-kind="chart"]').forEach((step) => io.observe(step));
    return () => {
      io.disconnect();
      idle.forEach((id) => cancelIdleCallback(id));
    };
  }, [model.chapters]);

  // A chart that loads can change the page's height, which moves every anchor below it.
  useEffect(() => {
    const id = window.setTimeout(() => director.current?.remeasure(), 600);
    return () => window.clearTimeout(id);
  }, [place.chapter]);

  const { opening, coda, quotes } = model;

  return (
    <div ref={root} className="story" data-theme="dark" data-motion={still ? "off" : "on"} data-chapter={place.chapter}>
      <link rel="preload" href={quoteFont} as="font" type="font/woff2" crossOrigin="anonymous" />
      <div className="story-stage">
        <canvas ref={canvas} className="story-canvas" aria-hidden="true" />
        <div ref={frame} className="story-marks" aria-hidden="true">
          <span data-mark="moon" className="story-mark">
            Moon
          </span>
          <span data-mark="distance" className="story-mark">
            384,400 km
          </span>
          <span data-mark="earth" className="story-mark">
            Earth
          </span>
          <span data-mark="dot" className="story-mark">
            Earth <em>14 February 1990</em>
          </span>
        </div>
        <div
          ref={handle}
          className="story-globe"
          role="slider"
          tabIndex={0}
          aria-label={GLOBE_LABEL}
          aria-describedby="story-globe-hint"
          aria-orientation="horizontal"
          aria-valuemin={-180}
          aria-valuemax={180}
          aria-valuenow={0}
          style={{ visibility: "hidden" }}
        />
        <p id="story-globe-hint" className="story-sr">
          {GLOBE_HINT}
        </p>
      </div>

      <section id="opening" data-chapter-root className="story-opening" aria-labelledby="story-title" style={accent("opening")}>
        <div className="story-opening-inner" data-scene="open">
          <h1 id="story-title" className="story-h1">
            {opening.heading}
          </h1>
          <QuoteScreen quote={quotes[opening.quote]} reveal={false} />
        </div>
        <p className="story-cue-wrap">
          <span className="story-sr">{opening.cue}</span>
          <span className="story-cue" aria-hidden="true" />
        </p>
      </section>

      {model.chapters.map((chapter) => (
        <Chapter key={chapter.id} chapter={chapter} step={place.steps[chapter.id] ?? -1} current={place.chapter === chapter.id} pinned={!!place.pinned[chapter.id]} still={still} quotes={quotes} />
      ))}

      {/* No scene of its own: the Pale Blue Dot stays on screen behind the sources. */}
      <section id="coda" data-chapter-root className="story-coda" aria-label={SOURCES_TITLE} style={accent("coda")}>
        <Sources model={model} />
      </section>

      {hydrated && <PauseControl paused={paused} onToggle={() => setPaused((p) => !p)} />}
      {hydrated && <Wordmark text={coda.wordmark} />}
    </div>
  );
}
