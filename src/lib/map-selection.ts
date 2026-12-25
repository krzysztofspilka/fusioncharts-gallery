import { useSyncExternalStore } from "react";
import { ROUTES } from "@/lib/routes";

/**
 * The map shown in the Map explorer lives in the address, as in /demos/maps/browse?map=asia, so a view can be shared. The
 * sidebar and the explorer both read it from there, and a pick in either one adds a history entry and tells the other, so
 * the browser's Back and Forward buttons walk the maps opened.
 */
const DEFAULT_MAP = "world";
const CHANGE = "fc:map-change";

/**
 * The map an address asks for: its `map` parameter, or the world without one. Every map's name is lower case, so the
 * parameter is read that way and ?map=USA opens the same map as ?map=usa.
 */
export const mapInAddress = (search: string) => new URLSearchParams(search).get("map")?.trim().toLowerCase() || DEFAULT_MAP;

const current = () => mapInAddress(window.location.search);

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener("popstate", onChange);
  };
}

export const useSelectedMap = () => useSyncExternalStore(subscribe, current, () => DEFAULT_MAP);

/** The Map explorer's page, and the address that opens one map there. */
export const BROWSE = ROUTES.allMaps;
export const mapHref = (alias: string) => (alias === DEFAULT_MAP ? BROWSE : `${BROWSE}?map=${alias}`);

/** Shows a map in the Map explorer without reloading the page. */
export function showMap(alias: string) {
  if (alias === current()) return;
  const url = new URL(window.location.href);
  if (alias === DEFAULT_MAP) url.searchParams.delete("map");
  else url.searchParams.set("map", alias);
  window.history.pushState(window.history.state, "", url);
  window.dispatchEvent(new Event(CHANGE));
}
