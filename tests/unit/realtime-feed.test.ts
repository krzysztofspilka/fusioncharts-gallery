import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Feed, FeedMessage } from "@/lib/realtime";

/** A stand-in for the page, so the shared clock can hear the tab being hidden and shown again. */
const page = Object.assign(new EventTarget(), { visibilityState: "visible" as DocumentVisibilityState });
const setVisibility = (state: DocumentVisibilityState) => {
  page.visibilityState = state;
  page.dispatchEvent(new Event("visibilitychange"));
};

let startFeed: typeof import("@/lib/realtime").startFeed;

beforeAll(async () => {
  vi.stubGlobal("document", page);
  ({ startFeed } = await import("@/lib/realtime"));
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "Date"] });
  setVisibility("visible");
});

afterEach(() => {
  vi.useRealTimers();
});

const walk: Feed = { intervalMs: 1000, withLabel: false, series: [{ start: 50, min: 0, max: 100, step: 5 }] };

function run(feed: Feed, paused?: boolean) {
  const sent: FeedMessage[] = [];
  const control = startFeed(feed, (message) => sent.push(message), { paused });
  return { sent, control };
}

describe("real-time feeds", () => {
  it("send one message per interval while they play", () => {
    const { sent, control } = run(walk);
    vi.advanceTimersByTime(3000);
    expect(sent).toHaveLength(3);
    control.stop();
    vi.advanceTimersByTime(3000);
    expect(sent).toHaveLength(3);
  });

  it("hold still while paused and carry on one interval after Play", () => {
    const { sent, control } = run(walk);
    vi.advanceTimersByTime(2000);
    control.setPaused(true);
    vi.advanceTimersByTime(5000);
    expect(sent).toHaveLength(2);
    control.setPaused(false);
    vi.advanceTimersByTime(999);
    expect(sent).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(sent).toHaveLength(3);
    control.stop();
  });

  it("start paused on their first frame when asked, as for reduced motion", () => {
    const { sent, control } = run(walk, true);
    vi.advanceTimersByTime(5000);
    expect(sent).toHaveLength(0);
    control.setPaused(false);
    vi.advanceTimersByTime(2000);
    expect(sent).toHaveLength(2);
    control.stop();
  });

  it("wait while the tab is hidden, without catching up afterwards", () => {
    const { sent, control } = run(walk);
    vi.advanceTimersByTime(1000);
    setVisibility("hidden");
    vi.advanceTimersByTime(10_000);
    expect(sent).toHaveLength(1);
    setVisibility("visible");
    vi.advanceTimersByTime(1000);
    expect(sent).toHaveLength(2);
    control.stop();
  });

  it("keep ticking when another subscriber of the shared clock throws", async () => {
    const { subscribeTick } = await import("@/components/dashboards/kit/clock");
    let thrown = false;
    // Subscribed first, so it runs first in each wake-up and cuts the feed's own tick off.
    const stop = subscribeTick(1000, () => {
      if (thrown) return;
      thrown = true;
      throw new Error("a chart that has gone");
    });
    const { sent, control } = run(walk);
    expect(() => vi.advanceTimersByTime(1000)).toThrow("a chart that has gone");
    // The tick that was cut off comes first, then one each second.
    vi.advanceTimersByTime(2000);
    expect(sent).toHaveLength(3);
    control.stop();
    stop();
  });

  it("show a clock's time now even while paused", () => {
    const { sent, control } = run({ kind: "clock", intervalMs: 1000 }, true);
    vi.advanceTimersByTime(5000);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatch(/^&value=[\d.]+\|[\d.]+\|[\d.]+$/);
    control.stop();
  });

  it("replay their frames in order and loop", () => {
    const frames = [{ values: [1] }, { values: [2] }, { values: [3] }];
    const { sent, control } = run({ kind: "replay", intervalMs: 500, frames, from: 1 });
    vi.advanceTimersByTime(2000);
    expect(sent).toEqual(["&value=2", "&value=3", "&value=1", "&value=2"]);
    control.stop();
  });
});
