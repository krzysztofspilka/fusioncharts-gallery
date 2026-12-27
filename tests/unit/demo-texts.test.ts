import { describe, expect, it } from "vitest";
import { GROUPS } from "@/lib/catalog";
import { getContent } from "@/lib/catalog/content";
import { DATA_SOURCE_PAGES } from "@/lib/data-sources/pages";
import { INTEGRATIONS } from "@/lib/integrations";
import { integrationAbout } from "@/lib/integrations/about";
import { MAP_EXAMPLES } from "@/lib/map-demos";

/** The rules of docs/writing-demos.md that a machine can check. Each test lists every problem it finds. */

const BANNED: [RegExp, string][] = [
  [/\b([Yy]ou|[Yy]ours?|[Yy]ourself|[Ww]e|[Oo]urs?|us|[Ll]et's)\b/, "speaks to the reader"],
  [/\b(simply|just|easily|seamless(ly)?|powerful|leverage|robust|perfect(ly)?|great|nice|story|eye)\b/, "a word to avoid"],
  [/\b\w+(n't|'re|'ll|'ve|'d)\b|\b(it|that|there|here|what|who)'s\b/i, "a contraction"],
  [/[—·!?]/, "a sign to avoid"],
  [/\bv?\d+\.\d+\.\d+/, "a version number"],
];
const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter(Boolean);

function prose(text: string, where: string, most = 3): string[] {
  const found = BANNED.flatMap(([rule, name]) => (rule.test(text) ? [`${name}, "${text.match(rule)![0]}"`] : []));
  if (!text.endsWith(".")) found.push("no full stop at the end");
  if (sentences(text).length > most) found.push(`more than ${most} sentences in a paragraph`);
  for (const sentence of sentences(text)) {
    if (/^(It|This one|They)\b/.test(sentence)) found.push(`starts with "${sentence.split(" ")[0]}": ${sentence}`);
    if (sentence.split(/\s+/).length > 30) found.push(`over 30 words: ${sentence}`);
    // Three things in one sentence have two commas and an "and".
    if (/\w, [^,.;]{1,40}, (and|or) /.test(sentence)) found.push(`a list in a sentence: ${sentence}`);
  }
  return found.map((problem) => `${where}: ${problem}`);
}

function points(list: readonly string[] | undefined, [least, most]: readonly [number, number], where: string): string[] {
  if (!list || list.length < least || list.length > most) return [`${where}: needs ${least} to ${most} points`];
  const names = list.map((point) => point.split(":")[0].toLowerCase());
  return list.flatMap((point, i) => [
    ...(/^[A-Z0-9][^:]{1,44}: \S.{8,}[^.]$/.test(point) ? [] : [`${where}: not "Name: what it is" without a full stop: ${point}`]),
    ...(point.length > 140 ? [`${where}: over 140 characters: ${point}`] : []),
    ...(names.indexOf(names[i]) < i ? [`${where}: the same name twice: ${point}`] : []),
    ...BANNED.flatMap(([rule, name]) => (rule.test(point) ? [`${where}: ${name}: ${point}`] : [])),
  ]);
}

describe("texts under the demos", () => {
  for (const group of GROUPS) {
    it(`charts, ${group.id}`, () => {
      const problems = group.items.flatMap(({ slug }) => {
        const { description, components, bestFor } = getContent(slug)!;
        const paragraphs = description.split("\n\n");
        return [
          ...(paragraphs.length === 2 || paragraphs.length === 3 ? [] : [`${slug}: needs two or three paragraphs`]),
          ...(/^This example /.test(paragraphs[1] ?? "") ? [] : [`${slug}: the second paragraph starts with "This example"`]),
          ...paragraphs.flatMap((text) => prose(text, slug)),
          ...points(components, [3, 6], `${slug}, components`),
          ...points(bestFor, [4, 6], `${slug}, bestFor`),
        ];
      });
      expect(problems).toEqual([]);
    });
  }

  it("maps", () => {
    const problems = MAP_EXAMPLES.flatMap(({ slug, summary, about, bestFor, fit, elements }) => [
      ...(about.length === 2 || about.length === 3 ? [] : [`${slug}: needs two or three paragraphs`]),
      ...[summary, ...about, ...(fit ? [fit] : [])].flatMap((text) => prose(text, slug, 4)),
      ...elements.flatMap(({ name, text }) => prose(text, `${slug}, ${name}`)),
      ...points(bestFor, [4, 6], slug),
    ]);
    expect(problems).toEqual([]);
  });

  it("integrations", () => {
    const problems = INTEGRATIONS.flatMap(({ slug }) => {
      const { what, gain, bestFor } = integrationAbout(slug);
      return [...prose(what, slug), ...prose(gain, slug), ...points(bestFor, [4, 5], slug)];
    });
    expect(problems).toEqual([]);
  });

  it("data sources", () => {
    const problems = DATA_SOURCE_PAGES.flatMap(({ slug, about }) => [...prose(about.what, slug), ...prose(about.gain, slug), ...points(about.bestFor, [4, 5], slug)]);
    expect(problems).toEqual([]);
  });
});
