import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FusionChart } from "@/components/charts/FusionChart";
import { FusionRender } from "@/components/FusionRender";
import { ArrowRightIcon, CheckIcon } from "@/components/Icon";
import { Link } from "@/components/Link";
import { holdPage, keepPageOrder, loadAccessibility } from "@/components/website/keys";
import { useDrawn, useLayers } from "@/components/website/Layers";
import { langOf, tokenize } from "@/lib/highlight";
import type { Part } from "@/lib/website/types";
import { ABILITIES, startOf, workbenchChart, workbenchCode, type Ability, type AbilityKey, type Chosen, type Months, type Sample } from "@/lib/website/workbench";
import "./workbench.css";

/** The abilities' signs, on a grid of 24. */
const SIGNS: Record<AbilityKey, ReactNode> = {
  frameworks: <path d="M12 3.5 20 8v8l-8 4.5L4 16V8l8-4.5ZM4.3 8.2 12 12.5l7.7-4.3M12 12.5v7.8" />,
  accessibility: <path d="M12 6.2h.01M5 9.2c2.3.8 4.6 1.2 7 1.2s4.7-.4 7-1.2M12 10.4v4.1M9 20.5l3-6 3 6M12 7.7a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />,
  size: <path d="M4.5 5h11A1.5 1.5 0 0 1 17 6.5V8M10 17H4.5A1.5 1.5 0 0 1 3 15.5V6.5A1.5 1.5 0 0 1 4.5 5M14.5 11h5A1.5 1.5 0 0 1 21 12.5v6a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 14.5 11Z" />,
  themes: <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.7-2-.5-1.5.3-2.7 1.8-2.7h2A3 3 0 0 0 20.5 12.8C20.5 7.6 16.7 3.5 12 3.5ZM7.5 12h.01M9.5 8h.01M14 7.5h.01" />,
  options: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />,
  speed: <path d="M4.5 17.5a8.5 8.5 0 1 1 15 0M12 14l4-5M12 15.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z" />,
  types: <path d="M4 20h16M6.5 16.5v-5M11 16.5V6M15.5 16.5V9.5M20 16.5V4" />,
};

/** How wide the chart's container is for each screen. */
const WIDTHS = ["100%", "66%", "20rem"];

const LAST = ABILITIES.length - 1;

/**
 * Home's part for developers. Each tab is something the library does, and its choices change the live chart and the
 * lines of code beside it. The picked tab and the sheet under it are one shape.
 */
export function Workbench({ part }: { part: Extract<Part, { kind: "workbench" }> }) {
  const { id, heading, text } = part;
  const [seen, setSeen] = useState(false);
  const [near, setNear] = useState<readonly number[]>([]);
  const { at, shown, begun, begin, finish, show } = useLayers(0, near, seen);
  const [chosen, setChosen] = useState<Record<string, Chosen>>(() => Object.fromEntries(ABILITIES.map((ability) => [ability.key, startOf(ability)])));
  const [months, setMonths] = useState<Months | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sight = new IntersectionObserver(([{ isIntersecting }]) => setSeen(isIntersecting), { threshold: 0.1 });
    sight.observe(stage.current!);
    let gone = false;
    void import("@/lib/real-data/line-area").then(({ LINE_AREA }) => {
      if (gone) return;
      const { copy, data } = LINE_AREA["multi-series-area"];
      setMonths({ caption: copy.caption, source: `Source: ${copy.source.join(", ")}`, categories: data.categories, series: data.series });
    });
    return () => {
      gone = true;
      sight.disconnect();
    };
  }, []);

  const pick = (i: number) => {
    show(i);
    // The next one is drawn ahead, unless its data is large.
    const next = (i + 1) % ABILITIES.length;
    setNear(ABILITIES[next].key === "speed" ? [] : [next]);
    const row = tabs.current!;
    const tab = row.children[i] as HTMLElement;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  };
  const choose = ({ key, switches }: Ability, choice: number) =>
    setChosen((now) => ({ ...now, [key]: !switches ? [choice] : now[key].includes(choice) ? now[key].filter((one) => one !== choice) : [...now[key], choice].sort() }));

  const ability = ABILITIES[at];
  return (
    <div className="web-workbench" data-tone={ability.tone}>
      <div className="web-workbench-head">
        <h2 id={`${id}-heading`} className="web-heading">
          {heading}
        </h2>
        <p>{text}</p>
      </div>
      <div className="web-abilities" role="group" aria-label="What the library does" ref={tabs}>
        {ABILITIES.map(({ key, name, tone }, i) => (
          <button key={key} type="button" data-tone={tone} aria-pressed={i === at} onClick={() => pick(i)} onPointerEnter={() => key !== "speed" && begin(i)}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {SIGNS[key]}
            </svg>
            {name}
          </button>
        ))}
      </div>
      <div className="web-workbench-sheet" ref={stage} data-edge={at === 0 ? "first" : at === LAST ? "last" : undefined}>
        <div className="web-workbench-charts">
          {ABILITIES.map((one, i) => begun.includes(i) && <Bench key={one.key} ability={one} chosen={chosen[one.key]} months={months} on={i === shown} onDrawn={() => finish(i)} />)}
        </div>
        <div className="web-workbench-words" key={ability.key}>
          <h3>{ability.heading}</h3>
          <p>{ability.text}</p>
          {ability.choices.length > 0 && (
            <div className="web-choices" role="group" aria-label={ability.about}>
              {ability.choices.map((label, i) => (
                <button key={label} type="button" aria-pressed={chosen[ability.key].includes(i)} onClick={() => choose(ability, i)}>
                  {ability.switches && <CheckIcon size={14} />}
                  {label}
                </button>
              ))}
            </div>
          )}
          <Code sample={workbenchCode(ability.key, chosen[ability.key])} name={`${ability.name}: the code`} />
          <Link href={ability.link.href} className="web-more">
            {ability.link.label}
            <ArrowRightIcon size={18} />
          </Link>
        </div>
      </div>
    </div>
  );
}

/** The chart of one ability. It lies over the others, and is clear until its turn. */
function Bench({ ability, chosen, months, on, onDrawn }: { ability: Ability; chosen: Chosen; months: Months | null; on: boolean; onDrawn: () => void }) {
  const { key, name } = ability;
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(key !== "accessibility");
  useDrawn(box, onDrawn);
  useEffect(() => {
    if (key !== "accessibility") return;
    void loadAccessibility().then(() => setReady(true));
    return keepPageOrder(box.current!);
  }, [key]);
  const chart = useMemo(() => (months && ready && key !== "speed" ? workbenchChart(key, chosen, months) : null), [months, ready, key, chosen]);

  return (
    <div className="web-workbench-chart" ref={box} data-on={on ? "" : undefined} inert={!on} aria-hidden={on ? undefined : true} data-look={key === "themes" ? ["light", "dark", "light", "candy"][chosen[0]] : undefined}>
      <div style={{ width: key === "size" ? WIDTHS[chosen[0]] : "100%" } as CSSProperties} data-screen={key === "size" ? "" : undefined} onKeyDownCapture={key === "accessibility" ? holdPage : undefined}>
        {key === "speed" ? (
          <FusionChart slug="half-a-million-points" mode="light" bare />
        ) : (
          chart && <FusionRender packs={["charts", "powercharts"]} width="100%" height="100%" dataFormat="json" label={key === "accessibility" ? undefined : { name: `${name}: ${months!.caption}` }} {...chart} />
        )}
      </div>
    </div>
  );
}

/** Lines of code on a dark card. Those behind the choice are lit. */
function Code({ sample: { lang, lines }, name }: { sample: Sample; name: string }) {
  return (
    <pre className="web-lines" data-theme="dark" tabIndex={0} role="group" aria-label={name}>
      <code>
        {lines.map(({ text, marked }, i) => (
          <span key={`${i}${text}`} data-lit={marked ? "" : undefined}>
            {tokenize(text, langOf(`code.${lang}`, text)).map(({ type, value }, k) => (
              <span key={k} className={type === "text" ? undefined : `tok-${type}`}>
                {value}
              </span>
            ))}
            {"\n"}
          </span>
        ))}
      </code>
    </pre>
  );
}
