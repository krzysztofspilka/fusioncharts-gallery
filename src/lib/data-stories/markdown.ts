import { DATA_STORIES, DATA_STORIES_DESCRIPTION, DATA_STORIES_TAGLINE, DATA_STORIES_TITLE, dataStoryHref, getDataStory } from "@/lib/data-stories";
import { loadStory } from "@/lib/data-stories/load";
import { inline, itemLine, link, section, table, twin, type MarkdownSite } from "@/lib/markdown/format";
import { ROUTES } from "@/lib/routes";

/** The Markdown twins of the Data stories section: the overview and each story with the numbers behind its charts. */

export function dataStoriesTwin(site: MarkdownSite): string {
  const path = ROUTES.dataStories;
  return twin(
    { title: DATA_STORIES_TITLE, description: DATA_STORIES_DESCRIPTION, path, type: "landing" },
    site,
    [`${DATA_STORIES_TAGLINE}.`, "", `- Live page: ${link(DATA_STORIES_TITLE, site.url(path))}`],
    [section("Stories", ...DATA_STORIES.map((story) => itemLine(story.title, story.line, dataStoryHref(story.slug), site)))],
  );
}

export async function dataStoryTwin(slug: string, site: MarkdownSite): Promise<string> {
  const story = getDataStory(slug);
  if (!story) throw new Error(`No data story for "${slug}"`);
  const path = dataStoryHref(slug);
  const { headline, lead, figures, scenes, meaning, about, sources } = await loadStory(slug);
  const paragraphs = (list: readonly string[]) => list.flatMap((paragraph, i) => (i ? ["", paragraph] : [paragraph]));
  return twin(
    { title: story.title, description: story.description, path, type: "landing" },
    site,
    [`**${headline}**`, "", lead, "", ...figures.map(({ value, label }) => `- ${value}: ${label}`), `- Live page: ${link(story.title, site.url(path))}`],
    [
      ...scenes.flatMap(({ steps, table: numbers }) => [
        ...steps.map((step) => section(step.title, step.text)),
        section(
          numbers.caption,
          table(
            numbers.head.map(inline),
            numbers.rows.map((row) => row.map(inline)),
          ),
        ),
      ]),
      ...(meaning.length ? [section("What it means", ...paragraphs(meaning))] : []),
      section("About the numbers", ...paragraphs(about)),
      ...(sources.length ? [section("Sources", ...sources.map((source) => `- ${link(source.name, source.url)}`))] : []),
    ],
  );
}

/** Every twin of the section by its page's path, for the registry in `lib/markdown`. */
export const DATA_STORY_TWINS: Record<string, (site: MarkdownSite) => string | Promise<string>> = Object.fromEntries([
  [ROUTES.dataStories, dataStoriesTwin],
  ...DATA_STORIES.map((story) => [dataStoryHref(story.slug), (site: MarkdownSite) => dataStoryTwin(story.slug, site)]),
]);
