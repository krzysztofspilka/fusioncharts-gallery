import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { loadMapWiki, type MapWiki } from "@/lib/map-wiki";
import { drillAreas, trailOf } from "@/lib/map-drill";
import { showMap, useSelectedMap } from "@/lib/map-selection";
import { BY_ALIAS, MAPS } from "@/lib/map-tree";
import { OPEN_SIDEBAR } from "@/lib/site";
import { ThemeScope } from "@/components/theme";
import { SearchIcon } from "@/components/Icon";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { CardViewContext, COVER, COVERED, framePanel, FrameToolbar, useFrameTabs, useFullscreen } from "@/components/charts/FrameParts";
import { MapStage, type AreaClick } from "./MapExplorer.map";
import { AboutMap, AreaList, MapKey, MapSource, RelatedMaps, Trail } from "./MapExplorer.parts";
import { retirePin, WorldPin } from "./MapExplorer.pin";
import { PlaceProfile } from "./MapExplorer.profile";

/**
 * The Map explorer: the world map first, and a click on any shaded area opens that area's map, from continents down to
 * regions and cities. The trail beside the map's name leads back up, the address keeps the map so Back, Forward and
 * shared links work, and the list beside the map opens the same areas from the keyboard. It sits in the card every chart
 * page has, with the code of the map on screen and the chart theme menu.
 */
export function MapExplorer() {
  const { choice, mode, site, choose } = useChartTheme();
  const linked = useSelectedMap();
  const alias = BY_ALIAS.has(linked) ? linked : "world";
  const row = BY_ALIAS.get(alias) ?? MAPS[0];
  const name = row[1];
  const trail = useMemo(() => trailOf(alias), [alias]);
  const areas = useMemo(() => drillAreas(alias), [alias]);
  const byId = useMemo(() => new Map(areas.map((a) => [a.id.toLowerCase(), a])), [areas]);

  const { tab, setTab, way, view } = useFrameTabs();
  const [full, setFull] = useState(false);
  const exit = useCallback(() => setFull(false), []);
  // Ties the toolbar's tabs to their panels.
  const cardId = useId();

  const [picked, setPicked] = useState<AreaClick | null>(null);
  // An area picked on a map belongs to that visit: a new map, by any route, starts with its own profile.
  const [visit, setVisit] = useState(alias);
  if (visit !== alias) {
    setVisit(alias);
    setPicked(null);
  }
  const [shown, setShown] = useState<{ alias: string; areas: number } | null>(null);
  const onShown = useCallback((map: string, count: number) => setShown({ alias: map, areas: count }), []);
  const [wiki, setWiki] = useState<{ alias: string; data: MapWiki | null } | null>(null);

  const heading = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLElement>(null);
  useFullscreen(full, exit, card);
  const stage = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef(false);

  const open = useCallback((next: string) => {
    focusOnOpen.current = true;
    retirePin();
    showMap(next);
  }, []);

  // After a drill, the new map's name takes the focus, so a screen reader says where it went. If the map has
  // scrolled out of view, as after a pick in the list under it on a phone, it comes back into view.
  useEffect(() => {
    if (!focusOnOpen.current) return;
    focusOnOpen.current = false;
    heading.current?.focus({ preventScroll: true });
    const top = card.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) card.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [alias]);

  useEffect(() => {
    let active = true;
    loadMapWiki(alias).then((data) => active && setWiki({ alias, data }));
    return () => {
      active = false;
    };
  }, [alias]);

  const onArea = useCallback(
    (click: AreaClick) => {
      const area = byId.get(click.id.toLowerCase());
      if (area) open(area.alias);
      else setPicked(click);
    },
    [byId, open],
  );

  const about = wiki?.alias === alias ? wiki.data : null;
  // The United States sit in North America on the world map, so the pin opens that.
  const pinOpens = areas.find((a) => a.alias === "northamerica")?.alias;

  return (
    <div className="min-w-0 space-y-6">
      <CardViewContext value={view}>
      <section
        ref={card}
        aria-label="Map explorer"
        className={cn(full ? "fixed inset-0 z-50 flex flex-col bg-surface" : "pop-card scroll-mt-20 overflow-hidden")}
      >
        <FrameToolbar id={cardId} label="Map view" tab={tab} onTab={setTab} way={way} title={name} full={full} onFull={() => setFull((f) => !f)} theme={{ choice, mode, choose }} />
        <div className={cn("relative", full && "flex min-h-0 flex-1 flex-col")}>
          {/* The explorer stays on behind the code, so the map and the reader's place in it are kept. */}
          <div
            {...framePanel(cardId, "preview")}
            data-chart-area
            suppressHydrationWarning
            data-theme={mode}
            style={{ colorScheme: mode }}
            aria-hidden={tab !== "preview" || undefined}
            className={cn("bg-surface text-ink", full && "flex min-h-0 flex-1 flex-col", tab !== "preview" && (full ? "invisible" : COVERED))}
          >
            <ThemeScope mode={mode}>
              <header className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5">
                <Trail trail={trail} onOpen={open} current={heading} />
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event(OPEN_SIDEBAR))}
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-line-strong bg-surface2 px-2.5 text-sm font-medium text-ink transition hover:border-brand/60 sm:px-3 lg:hidden"
                >
                  <SearchIcon size={15} className="text-muted" aria-hidden="true" />
                  <span className="max-sm:sr-only">Browse maps</span>
                  <span className="sr-only">, {MAPS.length.toLocaleString("en-US")} in all</span>
                </button>
              </header>
              <div className={cn("grid lg:grid-cols-[minmax(0,1fr)_16rem] xl:grid-cols-[minmax(0,1fr)_18rem]", full && "min-h-0 flex-1")}>
                <div className={cn("min-w-0", full && "flex min-h-0 flex-col")}>
                  <div ref={stage} className={cn("relative", full ? "min-h-[320px] flex-1" : "h-[320px] sm:h-[440px] lg:h-[500px]")}>
                    <MapStage alias={alias} name={name} mode={mode} onArea={onArea} onShown={onShown} picked={picked?.id} />
                    <WorldPin stage={stage} mode={mode} active={alias === "world" && shown?.alias === "world" && !!pinOpens} onOpen={() => pinOpens && open(pinOpens)} />
                  </div>
                  {areas.length > 0 && <MapKey mode={mode} />}
                </div>
                <div className="relative border-t border-line lg:border-l lg:border-t-0">
                  <div className="flex flex-col lg:absolute lg:inset-0">
                    <PlaceProfile trail={trail} areas={shown?.alias === alias ? shown.areas : null} picked={picked} onClear={() => setPicked(null)} />
                    <AreaList name={name} areas={areas} mode={mode} onOpen={open} />
                  </div>
                </div>
              </div>
            </ThemeScope>
          </div>
          {tab !== "preview" && (
            <div {...framePanel(cardId, tab)} data-theme={site} style={{ colorScheme: site }} className={full ? "absolute inset-0 bg-surface2 text-ink" : COVER}>
              <MapSource row={row} mode={mode} tab={tab} way={way} />
            </div>
          )}
        </div>
      </section>
      </CardViewContext>

      <div className="grid gap-4 md:grid-cols-2">
        <RelatedMaps row={row} onOpen={open} />
        <AboutMap title={about?.title ?? name} summary={about?.summary ?? null} />
      </div>
    </div>
  );
}
