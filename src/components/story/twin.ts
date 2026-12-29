import { DESCRIPTIONS } from "@/lib/discovery/descriptions";
import { BUILT_WITH, CHAPTERS, MADE_TEXT, MADE_TITLE, OPENING, QUOTES, SOURCES_TITLE, STORY_DESCRIPTION, STORY_TITLE, type Credit, type Quote, type QuoteKey } from "@/components/story/copy";
import type { ChapterModel, StoryModel } from "@/components/story/model";
import { heading, inline, link, section, sentence, table, twin, type MarkdownSite } from "@/lib/markdown/format";
import { ROUTES } from "@/lib/routes";

/** The story is the home page. */
const SHOWCASE_PATH = ROUTES.showcase;

function quoteLines(q: Quote): string[] {
  return [`> ${inline(q.text)}`, ">", `> ${q.who}, ${q.work}. ${q.cite}`, ""];
}

function figureLines(chapter: ChapterModel, site: MarkdownSite): string[] {
  const lines = chapter.figure ? [heading(3, "The chart"), "", sentence(chapter.alt)] : [heading(3, "Data")];
  for (const t of chapter.tables) lines.push("", sentence(t.caption), "", table(t.head, t.rows));
  if (chapter.demos.length) lines.push("", `In the gallery: ${chapter.demos.map((d) => link(d.title, site.url(d.href))).join(" and ")}.`);
  return lines;
}

function chapterSection(chapter: ChapterModel, index: number, site: MarkdownSite): string[] {
  const copy = CHAPTERS[index];
  const screens = copy.screens.flatMap((s) => (s.quote ? quoteLines(QUOTES[s.quote]) : s.line ? [s.line, ""] : []));
  return section(
    `${index + 1}. ${chapter.headline}`,
    `**${chapter.number}** ${chapter.unit}.`,
    "",
    ...(chapter.line ? [chapter.line, ""] : []),
    ...screens,
    ...figureLines(chapter, site),
  );
}

const creditLines = (items: Credit[]) => items.map((c) => `- ${c.url ? link(c.name, c.url) : c.name}: ${c.role.charAt(0).toLowerCase() + c.role.slice(1)}. ${c.licence}.`);

function sourcesSection(model: StoryModel): string[] {
  const chapterLines = model.chapters.flatMap((c) => [
    heading(3, c.headline),
    "",
    ...c.notes.map((n) => sentence(n)),
    ...(c.notes.length ? [""] : []),
    ...c.sources.map((s) => `- ${link(s.name, s.url)}`),
    "",
  ]);
  const quoteLines = (Object.keys(QUOTES) as QuoteKey[]).flatMap((k) => {
    const q = QUOTES[k];
    return [`- ${q.who}, ${q.work}. ${q.cite} Checked against ${q.sources.map((s) => link(s.name, s.url)).join(" and ")}.`];
  });
  return section(SOURCES_TITLE, ...chapterLines, heading(3, "Quotations"), "", ...quoteLines, "", heading(3, MADE_TITLE), "", ...MADE_TEXT.flatMap((p) => [p, ""]), heading(3, "Built with"), "", ...creditLines(BUILT_WITH.software), "", heading(3, "Data licenses"), "", ...creditLines(BUILT_WITH.data));
}

/** The story as Markdown: every chapter's words, each chart's data as tables, every quotation and every source. */
export function showcaseTwin(model: StoryModel, site: MarkdownSite): string {
  return twin(
    { title: STORY_TITLE, description: DESCRIPTIONS[SHOWCASE_PATH], path: SHOWCASE_PATH, type: "landing" },
    site,
    [
      `**${OPENING.heading}**`,
      "",
      sentence(STORY_DESCRIPTION),
      "",
      ...quoteLines(QUOTES[OPENING.quote]),
      `- The story with its live charts: ${link(STORY_TITLE, site.url(SHOWCASE_PATH))}`,
      "- Every number has two independent sources, listed at the end.",
    ],
    [
      ...model.chapters.map((c, i) => chapterSection(c, i, site)),
      sourcesSection(model),
    ],
  );
}
