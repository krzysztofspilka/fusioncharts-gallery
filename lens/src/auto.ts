/**
 * The one-script entry point:
 *
 *   <script defer src="/vendor/fusionlens/0.1.0/auto.js"></script>
 *
 * It exposes window.FusionLens and starts an installation with default options for the
 * page's FusionCharts constructor, attaching to charts that already exist and to charts
 * created later. If the page calls FusionLens.init itself, before or after, that explicit
 * installation takes over and this one steps aside. It makes no network request of any kind.
 */
import { FusionLens } from './index';
import { initAutomatic } from './sdk/lens';

type Host = { FusionLens?: typeof FusionLens; FusionCharts?: unknown };

(() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const host = window as unknown as Host;
  host.FusionLens = FusionLens;

  let started = false;
  const start = (lastChance: boolean): void => {
    if (started) return;
    if (host.FusionCharts) {
      started = true;
      // Starts a default installation only if the host has not started one itself.
      initAutomatic(host.FusionCharts);
    } else if (lastChance) {
      console.warn(
        '[FusionLens] window.FusionCharts was not found, so no chart was attached. Load FusionCharts before auto.js, or call FusionLens.init(FusionCharts) yourself. (fusioncharts-not-found)',
      );
    }
  };

  if (document.readyState === 'complete') {
    start(true);
    return;
  }
  if (document.readyState === 'interactive') start(false);
  else document.addEventListener('DOMContentLoaded', () => start(false), { once: true });
  window.addEventListener('load', () => start(true), { once: true });
})();
