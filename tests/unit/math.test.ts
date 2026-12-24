import { describe, expect, it } from "vitest";
import { rng } from "@/lib/data";
import { clamp, gauss, lerp, pad2, roundTo, smoothstep, sum } from "@/lib/math";

describe("number helpers", () => {
  it("clamps to a range, 0 to 1 by default", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-2, 0, 3)).toBe(0);
    expect(clamp(1.5, 0, 3)).toBe(1.5);
    expect(clamp(1.5)).toBe(1);
    expect(clamp(-0.5)).toBe(0);
    expect(clamp(Number.NaN, 0, 1)).toBeNaN();
  });

  it("gives the same numbers as the copies it replaced, either way round", () => {
    const minFirst = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    const maxFirst = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    const r = rng(11);
    for (let i = 0; i < 500; i++) {
      const v = (r() - 0.5) * 10;
      const lo = r() * 2 - 1;
      const hi = lo + r() * 3;
      expect(clamp(v, lo, hi)).toBe(minFirst(v, lo, hi));
      expect(clamp(v, lo, hi)).toBe(maxFirst(v, lo, hi));
    }
  });

  it("interpolates and eases", () => {
    expect(lerp(10, 20, 0)).toBe(10);
    expect(lerp(10, 20, 1)).toBe(20);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(smoothstep(-1)).toBe(0);
    expect(smoothstep(0)).toBe(0);
    expect(smoothstep(0.5)).toBe(0.5);
    expect(smoothstep(1)).toBe(1);
    expect(smoothstep(2)).toBe(1);
    expect(smoothstep(0.25)).toBeCloseTo(0.15625, 12);
  });

  it("matches the clamped smoothstep copies exactly", () => {
    const viaClamp = (x: number) => {
      const t = Math.min(1, Math.max(0, x));
      return t * t * (3 - 2 * t);
    };
    for (let x = -0.5; x <= 1.5; x += 0.01) expect(smoothstep(x)).toBe(viaClamp(x));
  });

  it("sums, rounds and pads", () => {
    expect(sum([])).toBe(0);
    expect(sum([1, 2, 3.5])).toBe(6.5);
    expect(roundTo(1.23456, 2)).toBe(1.23);
    expect(roundTo(1.5, 0)).toBe(2);
    expect(roundTo(-1.25, 1)).toBe(-1.2);
    expect(pad2(7)).toBe("07");
    expect(pad2(12)).toBe("12");
    expect(pad2(123)).toBe("123");
  });
});

describe("gauss", () => {
  it("takes exactly two draws, so a seeded sequence stays in step", () => {
    let calls = 0;
    const r = rng(3);
    const counted = () => {
      calls++;
      return r();
    };
    gauss(counted);
    gauss(counted);
    expect(calls).toBe(4);
  });

  it("is the Box-Muller transform of those two draws", () => {
    const values = [0.25, 0.75];
    const draw = () => values.shift()!;
    expect(gauss(draw)).toBeCloseTo(Math.sqrt(-2 * Math.log(0.25)) * Math.cos(1.5 * Math.PI), 12);
  });

  it("keeps the first draw above zero, so a zero gives a large finite value", () => {
    const values = [0, 0];
    expect(Number.isFinite(gauss(() => values.shift()!))).toBe(true);
  });

  it("is a standard normal draw", () => {
    const r = rng(2026);
    const draws = Array.from({ length: 20_000 }, () => gauss(r));
    const mean = sum(draws) / draws.length;
    const sd = Math.sqrt(sum(draws.map((d) => (d - mean) ** 2)) / draws.length);
    expect(Math.abs(mean)).toBeLessThan(0.03);
    expect(Math.abs(sd - 1)).toBeLessThan(0.03);
  });

  it("gives the same sequence as before for a fixed seed", () => {
    const copy = (rand: () => number) => {
      const u = Math.max(1e-9, rand());
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
    };
    const [r, again] = [rng(42), rng(42)];
    for (let i = 0; i < 100; i++) expect(gauss(r)).toBe(copy(again));
  });
});
