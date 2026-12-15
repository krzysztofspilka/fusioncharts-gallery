import type { Page } from "@playwright/test";

export const CHART_SVG = '[data-testid="fc-canvas"] svg';

export const CHART_SHAPES = `${CHART_SVG} :is(rect, path, circle, polygon)`;

const BENIGN = /favicon|ResizeObserver|Download the React DevTools/i;

export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && !BENIGN.test(message.text())) errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}
