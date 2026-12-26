/**
 * The website's palette. A tone is a pale ground and two stronger colors for what stands on it. Its colors are in
 * `website.css`. A pattern is a chart drawn as a flat shape, in the colors of the tone it stands on.
 */
const TONES = ["violet", "sky", "mint", "sun", "peach", "rose"] as const;
export type Tone = (typeof TONES)[number];

const PATTERNS = ["columns", "dots", "waves", "cells", "rings", "candles"] as const;
export type Pattern = (typeof PATTERNS)[number];

/** Where a page starts in the palette, so that two pages don't open with the same color. */
export const firstTone = (path: string): number => [...path].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);

export const toneAt = (i: number): Tone => TONES[i % TONES.length];
/** Patterns keep another order than tones, so a color doesn't always bring the same one. */
export const patternAt = (i: number): Pattern => PATTERNS[(i + Math.floor(i / TONES.length)) % PATTERNS.length];
