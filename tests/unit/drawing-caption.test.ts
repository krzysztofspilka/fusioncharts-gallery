import { describe, expect, it } from "vitest";
import { clearCaption } from "@/lib/builders/drawing";
import { CAPTION_ROOM } from "@/lib/builders/shapes-shared";

// A drawing is 740 by 460 units; `autoScale` draws it at min(width / 740, height / 460).
const fitOf = (width: number, height: number) => Math.min(width / 740, height / 460);

describe("drawings clear their caption", () => {
  it("leaves a wide drawing where FusionCharts puts it", () => {
    expect(clearCaption(806, 477, 34)).toBeNull();
  });

  it("moves a phone-sized drawing below a caption that wraps", () => {
    const [width, height, caption] = [316, 245, 52];
    const place = clearCaption(width, height, caption)!;
    const fit = fitOf(width, height);
    expect(place.scale).toBe(1);
    // The top of the room for the caption ends just below the caption, and the bottom of the drawing stays in the chart.
    expect(place.y + CAPTION_ROOM * fit * place.scale).toBeGreaterThan(caption);
    expect(place.y + 460 * fit * place.scale).toBeLessThanOrEqual(height);
  });

  it("shrinks and centres a drawing whose chart is too short for it below the caption", () => {
    const [width, height, caption] = [316, 181, 52];
    const place = clearCaption(width, height, caption)!;
    const fit = fitOf(width, height);
    expect(place.scale).toBeLessThan(1);
    expect(place.y + 460 * fit * place.scale).toBeCloseTo(height, 5);
    expect(place.x * 2 + 740 * fit * place.scale).toBeCloseTo(width, 5);
  });
});
