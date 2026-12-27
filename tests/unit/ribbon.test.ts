import { describe, expect, it } from "vitest";
import { ribbonUnder, type View } from "@/components/website/strips";

/** Home's ribbon gives way where the mouse is on it, and nowhere else. */

/** The opening as `Home` shows it on a laptop: one shape, so `from` and `to` are the same. */
const HOME: View = { from: "ribbon", to: "ribbon", mix: 1, x: 0, y: -0.4, scale: 0.66, fade: 1, veil: 0, ends: 1 };
const WIDE = 1440 / 752;
const at = (px: number, py: number, view = HOME) => ribbonUnder(view, WIDE, 10, (px / 1440) * 2 - 1, 1 - (py / 752) * 2);

describe("the ribbon under the mouse", () => {
  it("is found all along the ribbon, further along it the further right the mouse is", () => {
    const places = [
      [150, 660],
      [300, 600],
      [650, 480],
      [700, 460],
    ].map(([x, y]) => at(x, y));
    for (const place of places) expect(place?.near).toBe(1);
    const along = places.map((place) => place!.s);
    expect(along).toEqual([...along].sort((a, b) => a - b));
  });

  it("is left alone above and below it", () => {
    expect(at(650, 60)).toBeNull();
    expect(at(720, 740)).toBeNull();
  });

  it("does not answer while another shape stands there, or once it has faded", () => {
    expect(at(650, 480, { ...HOME, to: "globe" })).toBeNull();
    expect(at(650, 480, { ...HOME, fade: 0.1 })).toBeNull();
  });
});
