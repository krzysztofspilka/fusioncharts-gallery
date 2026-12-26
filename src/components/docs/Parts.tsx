import { useEffect, useMemo, useRef, useState } from "react";
import { useDataTable, useRows } from "@/components/docs/chart-data";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import { withBase } from "@/lib/base-path";
import { parseLiteral } from "@/lib/docs/literal";
import { needsOf } from "@/lib/docs/packs";
import type { ChartPart } from "@/lib/docs/render";
import { useHydrated } from "@/lib/use-hydrated";

/** Text with its `code` parts set as code. */
const withCode = (text = "") => text.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

/** The size a chart with numbered parts is always drawn at, in pixels, so a number stays on its part. A narrow page shrinks the whole picture. */
const PARTS_WIDTH = 760;

/** A chart with a number on each of its parts, and what each part is called beside it. Pointing at one lights up the other. */
export function Parts({ title, source, height, parts }: { title: string; source: string; height: number; parts: ChartPart[] }) {
  const { mode: site } = useTheme();
  const mode = useHydrated() ? site : "light";
  const [lit, setLit] = useState<number | null>(null);
  const [scale, setScale] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const { type, dataSource, schema, data } = useMemo(() => parseLiteral(source.replace(/"nova-(?:light|dark)"/, `"nova-${mode}"`)).value as { type: string; dataSource: object; schema?: unknown[]; data?: unknown }, [source, mode]);
  const table = useDataTable(schema, useRows(data));
  const needs = useMemo(() => needsOf(type), [type]);

  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / PARTS_WIDTH)));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const lights = (i: number) => ({ "data-lit": lit === i || undefined, onPointerEnter: () => setLit(i), onPointerLeave: () => setLit(null) });
  return (
    <figure className="doc-parts" aria-label={title}>
      <div ref={box} className="doc-parts-stage" style={{ height: height * scale }}>
        <div style={{ width: PARTS_WIDTH, height, transform: `scale(${scale})` }} aria-hidden="true">
          {(!schema || table !== null) && (
            <FusionRender key={mode} packs={needs.packs} map={needs.map} type={type} width="100%" height="100%" dataFormat="json" dataSource={schema ? { ...dataSource, data: table } : dataSource} />
          )}
          {parts.map(({ x, y, name }, i) => (
            <span key={name} className="doc-parts-dot" style={{ left: x, top: y }} {...lights(i)}>
              {i + 1}
            </span>
          ))}
        </div>
      </div>
      <ol>
        {parts.map(({ name, href, text }, i) => (
          <li key={name} {...lights(i)}>
            <span className="doc-parts-dot" aria-hidden="true">{i + 1}</span>
            <span>
              {href ? <a href={withBase(href)}>{name}</a> : <strong>{name}</strong>} {withCode(text)}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
