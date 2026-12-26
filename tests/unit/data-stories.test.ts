import { describe, expect, it } from "vitest";
import { getChart } from "@/lib/catalog";
import { DATA_STORIES } from "@/lib/data-stories";
import { loadStory } from "@/lib/data-stories/load";
import type { StoryBody, StoryView } from "@/lib/data-stories/types";

const VIEWS: StoryView[] = (["light", "dark"] as const).flatMap((mode) => [
  { mode, narrow: false },
  { mode, narrow: true },
]);
const words = (text: string) => text.split(/\s+/).length;
const prose = ({ headline, lead, figures, scenes, meaning, about }: StoryBody) => [headline, lead, ...figures.map((figure) => figure.label), ...scenes.flatMap((scene) => scene.steps.flatMap((step) => [step.title, step.text])), ...meaning, ...about];

describe("data stories", () => {
  it("have a title and a line that fit a tile and a search result", () => {
    for (const { slug, title, line } of DATA_STORIES) {
      expect(title.length, slug).toBeLessThanOrEqual(40);
      expect(line.length, slug).toBeGreaterThanOrEqual(50);
      expect(line.length, slug).toBeLessThanOrEqual(115);
    }
  });

  for (const { slug } of DATA_STORIES) {
    describe(slug, () => {
      it("opens with a finding and three numbers, and closes with what it means and where it comes from", async () => {
        const { headline, lead, figures, meaning, about, sources } = await loadStory(slug);
        expect(headline.length).toBeLessThanOrEqual(70);
        expect(words(lead)).toBeGreaterThanOrEqual(20);
        expect(figures).toHaveLength(3);
        expect(meaning.length).toBeGreaterThanOrEqual(1);
        expect(about.length).toBeGreaterThanOrEqual(1);
        // Two sources at least, since every number is confirmed by a second one.
        expect(sources.length).toBeGreaterThanOrEqual(2);
        for (const { url } of sources) expect(url).toMatch(/^https:\/\//);
      });

      it("moves the chart with every step", async () => {
        const { scenes } = await loadStory(slug);
        expect(new Set(scenes.map((scene) => scene.id)).size).toBe(scenes.length);
        expect(scenes.reduce((sum, scene) => sum + scene.steps.length, 0)).toBeGreaterThanOrEqual(4);
        for (const scene of scenes) {
          const name = `${slug} ${scene.id}`;
          if (scene.demo) expect(getChart(scene.demo), `${name}: ${scene.demo}`).toBeTruthy();
          for (const row of scene.table.rows) expect(row, name).toHaveLength(scene.table.head.length);
          expect(scene.table.rows.length, name).toBeGreaterThan(1);
          for (const view of VIEWS) {
            const drawn = scene.steps.map((step) => JSON.stringify(step.source(view)));
            expect(new Set(drawn).size, `${name}: two steps show the same chart`).toBe(drawn.length);
          }
          for (const step of scene.steps) {
            expect(words(step.text), `${name}: ${step.title}`).toBeLessThanOrEqual(60);
            if (step.rows) for (const row of step.rows.data()) expect(row, name).toHaveLength(step.rows.schema.length);
          }
        }
      });

      it("reads as plain, finished text", async () => {
        for (const text of prose(await loadStory(slug))) {
          expect(text).not.toMatch(/[—–·!]/);
          expect(text).not.toMatch(/checked on/i);
        }
      });
    });
  }
});
