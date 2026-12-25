import { describe, expect, it } from "vitest";
import { TYPICAL } from "@/components/dashboards/PharmaPipeline.real";
import {
  AREAS,
  addSites,
  backToPlan,
  callResult,
  CANDIDATES,
  clearCalls,
  createPharma,
  enroll,
  HERO,
  LAST_DAY,
  outlookOf,
  playSlow,
  setStudy,
  siteOffer,
  stepPharma,
  type PharmaState,
  type Snapshot,
} from "@/components/dashboards/PharmaPipeline.sim";

const sum = (list: number[]) => list.reduce((s, v) => s + v, 0);

function addsUp(snap: Snapshot, when: string) {
  expect(sum(snap.byYear), when).toBeCloseTo(snap.approvals, 9);
  expect(sum(AREAS.map((a) => sum(snap.byArea[a.id]))), when).toBeCloseTo(snap.approvals, 9);
  expect(sum(snap.outlooks.map((o) => o.byEnd)), when).toBeCloseTo(snap.approvals, 9);
  // The chart of counts and the headline describe the same futures.
  expect(sum(snap.counts), when).toBeCloseTo(1, 9);
  expect(sum(snap.counts.map((p, n) => p * n)), when).toBeCloseTo(snap.approvals, 9);
  expect(sum(snap.outlooks.map((o) => o.value)), when).toBeCloseTo(snap.value, 6);
}

describe("the pharma pipeline's year", () => {
  it("adds up every day, never loses a patient and never shows a number that isn't one", () => {
    for (const start of [createPharma(0), playSlow(createPharma())]) {
      let s: PharmaState = start;
      let enrolled = 0;
      while (s.day < LAST_DAY) {
        s = stepPharma(s);
        expect(s.enrolled).toBeGreaterThanOrEqual(enrolled);
        enrolled = s.enrolled;
        addsUp(s.snap, `day ${s.day}`);
        expect(Number.isFinite(s.snap.value + sum(s.snap.spend.flat()))).toBe(true);
      }
      expect(s.trail.length).toBeLessThan(80);
      expect(stepPharma(s)).toBe(s);
    }
  });

  it("keeps every trial inside the middle half of the registry's trials for its area and phase", () => {
    for (const c of CANDIDATES) {
      if (!c.trial) continue;
      const real = TYPICAL[c.area][c.phase - 1];
      const months = (c.trial.lastPatient + c.trial.follow - c.trial.start) / 30.4375;
      expect(c.trial.patients, c.name).toBeGreaterThanOrEqual(real.patients[0]);
      expect(c.trial.patients, c.name).toBeLessThanOrEqual(real.patients[2]);
      expect(months, c.name).toBeGreaterThanOrEqual(real.months[0]);
      expect(months, c.name).toBeLessThanOrEqual(real.months[2]);
    }
  });

  it("moves with a called result by exactly what the deciding bars promise", () => {
    const s = createPharma();
    const before = outlookOf(s.snap, HERO);
    const good = callResult(s, HERO, true);
    const bad = callResult(s, HERO, false);
    expect(good.snap.value - s.snap.value).toBeCloseTo(before.valueIfGood - before.value, 6);
    expect(bad.snap.value - s.snap.value).toBeCloseTo(before.valueIfBad - before.value, 6);
    expect(bad.snap.approvals).toBeCloseTo(s.snap.approvals - before.byEnd, 9);
    expect(clearCalls(good).snap.approvals).toBeCloseTo(s.snap.approvals, 9);
    addsUp(good.snap, "after a call");
  });

  it("slips under slow enrollment, wins weeks back with more sites and returns to the plan", () => {
    let s = playSlow(createPharma());
    while (s.day < 90) s = stepPharma(s);
    const slipped = outlookOf(s.snap, HERO).readout;
    expect(slipped).toBeGreaterThan(outlookOf(s.snap, HERO).planReadout + 120);
    expect(s.enrolled).toBeLessThan(s.enrolledPlan * 0.85);
    while (s.scenario) s = stepPharma(s);
    expect(s.sites[HERO].count).toBe(40);
    expect(outlookOf(s.snap, HERO).readout).toBeLessThan(slipped - 60);
    expect(siteOffer(s, HERO)?.value).toBeGreaterThan(0);
    const back = backToPlan(s);
    expect(back.snap.value).toBeCloseTo(callResult(createPharma(s.day), HERO, null).snap.value, 6);
  });

  it("forecasts from today without a jump, and more sites never delay a result", () => {
    const s = createPharma();
    const c = CANDIDATES.find((x) => x.id === "bittern")!;
    const points = enroll(c, s, 14).points;
    const today = points.find((p) => p.day === s.day)!;
    expect(Math.abs(today.forecast! - today.actual!)).toBeLessThan(1);
    const dates = [0, 20, 40, 60].map((n) => outlookOf(addSites(s, c.id, n).snap, c.id).readout);
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
    addsUp(setStudy(s, "earlier").snap, "on the earlier study");
  });
});
