import { DESCRIPTIONS } from "@/lib/discovery/descriptions";
import { PLAYGROUNDS, PLAYGROUNDS_TAGLINE, PLAYGROUNDS_TITLE } from "@/lib/integrations/playgrounds";
import { sourceMarkdown } from "@/lib/data-sources/markdown";
import { integrationMarkdown } from "@/lib/integrations/markdown";
import { API_PAGES, getApiPage, signature, type ApiField } from "@/lib/docs/api";
import { landingGroups } from "@/lib/docs/nav";
import { DOCS_ROOT, docHref, OUTLINE, sectionHref, settingsHref } from "@/lib/docs/outline";
import { DOC_SECTIONS, getDocPage } from "@/lib/docs/pages";
import { placeOf, settingGroups, SETTING_TYPES, findSetting, type Setting } from "@/lib/docs/reference";
import { settingsPageOf } from "@/lib/docs/setting-types";
import { describeDoc } from "@/lib/docs/describe";
import { DOC_FRAMEWORKS } from "@/lib/docs/frameworks";
import { DOCS_TITLE } from "@/lib/docs/home";
import { chartParts, infoOf, partsOf, programTabs, type Part } from "@/lib/docs/render";
import { settingsDescription, settingsTitle, TYPE_GROUPS } from "@/lib/docs/type-names";
import { fence, heading, inline, link, section, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";

/** The Markdown twins of the docs: the written pages nearly as they are written, and the reference pages as lists. */

/** Site links in Markdown text, made absolute, so they work wherever the text ends up. */
const absolute = (text: string, site: MarkdownSite) => text.replace(/\]\((\/[^)\s]*)\)/g, (_, path: string) => `](${site.url(path)})`);

const settingLine = ({ name, text, type, range, default: fallback }: Setting, site: MarkdownSite) =>
  `- \`${name}\` (${[type, range].filter(Boolean).join(", ")}): ${absolute(text.replace(/\s*\n+\s*/g, " "), site)}${fallback ? ` Default: ${fallback}` : ""}`;

const frameworkNames = (ids: string[]) => ids.map((id) => DOC_FRAMEWORKS.find((framework) => framework.id === id)?.label ?? id);

/** The way back to the page a reader sees. */
const back = (path: string, site: MarkdownSite) => `- ${link("This page on the site", site.url(path))}`;

/** One code block of a page in plain Markdown: a table of settings as a list, an example as its options. */
function plainFence(info: string, code: string, site: MarkdownSite): string {
  const { lang, flags, values } = infoOf(info);
  if (lang === "settings") {
    const [type, object = null] = flags;
    const lines = code.split(/\s+/).filter(Boolean).map((name) => findSetting(type, name, object)).filter((setting) => setting !== null);
    return [...lines.map((setting) => settingLine(setting, site)), "", link("All settings", site.url(`${settingsHref(settingsPageOf(type))}.md`))].join("\n");
  }
  if (lang === "tiles") return absolute(code.replace(/^(\s*- \[[^\]]+\]\([^)]+\))\s+/gm, "$1: "), site);
  if (lang === "source") return sourceMarkdown([...flags][0], site);
  if (lang === "integration") return integrationMarkdown([...flags][0], site);
  if (flags.has("program")) return programTabs({ title: "", source: code, height: 400 }).map((tab) => `${tab.label}, \`${tab.title}\`:\n\n${fence(tab.lang, tab.code)}`).join("\n\n");
  if (flags.has("parts")) return chartParts(code).parts.map(({ name, href, text }, i) => absolute(`${i + 1}. ${href ? `[${name}](${href})` : `**${name}**`} ${text}`, site)).join("\n");
  const block = fence(lang || "text", code);
  if (flags.has("example")) {
    const rows = /^ {2}data: "([\w.-]+)"/m.exec(code)?.[1];
    return rows ? `${block}\n\n${link(`The rows of ${rows}`, site.url(`/docs/data/${rows}`))}` : block;
  }
  const name = [values.get("tab"), values.has("title") && `\`${values.get("title")}\``].filter(Boolean).join(", ");
  return name ? `${name}:\n\n${block}` : block;
}

/** A page's own Markdown, with the parts only the site can draw written out in plain Markdown. */
const plain = (parts: Part[], site: MarkdownSite): string =>
  parts
    .map((part) => {
      if (part.kind === "text") return absolute(part.text, site).trim();
      if (part.kind === "fence") return plainFence(part.info, part.code, site);
      return `**${frameworkNames(part.frameworks).join(", ")}:**\n\n${plain(part.parts, site)}`;
    })
    .join("\n\n");

const fieldLines = (title: string, fields: ApiField[], site: MarkdownSite) =>
  fields.length ? ["", `${title}:`, "", ...fields.map(({ name, type, text, optional }) => `- \`${name}\`${type.length ? ` (${type.join(" or ")}${optional ? ", optional" : ""})` : ""}: ${absolute(text.replace(/\s*\n+\s*/g, " "), site)}`)] : [];

function apiTwin(slug: string, site: MarkdownSite): string {
  const { title, description, items } = getApiPage(slug)!;
  const path = docHref("api", slug);
  return twin({ title, description, path, type: "docs" }, site, [description, "", back(path, site)], items.map((item) => [
    heading(2, item.params ? `\`${signature(item)}\`` : `\`${item.name}\``),
    "",
    ...(item.deprecated ? ["Deprecated.", ""] : []),
    absolute(item.text, site),
    ...fieldLines("Parameters", item.params ?? [], site),
    ...fieldLines("Event data", item.data ?? [], site),
    ...fieldLines("Returns", item.returns ? [{ name: item.returns.type.join(" or "), type: [], text: item.returns.text }, ...(item.returns.fields ?? [])] : [], site),
    ...(item.examples ?? []).flatMap(({ caption, code }) => ["", ...(caption ? [caption, ""] : []), fence("js", code)]),
  ]));
}

function settingsTwin(type: string, site: MarkdownSite): string {
  return twin({ title: settingsTitle(type), description: settingsDescription(type), path: settingsHref(type), type: "docs" }, site, [settingsDescription(type), "", back(settingsHref(type), site)], settingGroups(type).map(({ label, object, settings }) => section(label, `Goes in \`${placeOf(object)}\`.`, "", ...settings.map((setting) => settingLine(setting, site)))));
}

function homeTwin(site: MarkdownSite): string {
  return twin({ title: DOCS_TITLE, description: DESCRIPTIONS[DOCS_ROOT], path: DOCS_ROOT, type: "docs" }, site, [DESCRIPTIONS[DOCS_ROOT], "", back(DOCS_ROOT, site)], [
    section(PLAYGROUNDS_TITLE, `${PLAYGROUNDS_TAGLINE}. Every one opens the same example, and the buttons are on the live page.`, "", ...PLAYGROUNDS.map(({ name }) => `- ${name}`)),
    ...DOC_SECTIONS.map(({ section: { label, about }, pages }) => section(label, about, "", ...pages.map((page) => pageLine(page, site)))),
  ]);
}

function settingsIndexTwin(site: MarkdownSite): string {
  const description = "The settings of every chart type, each on a page of its own.";
  return twin({ title: "Chart settings", description, path: docHref("api", "settings"), type: "docs" }, site, [description, "", back(docHref("api", "settings"), site)], TYPE_GROUPS.map(({ label, types }) => section(label, ...Object.entries(types).map(([type, name]) => `- ${twinLink(name, settingsHref(type), site)}: \`${type}\``))));
}

const pageLine = ({ label, path }: { label: string; path: string }, site: MarkdownSite) => `- ${twinLink(label, path, site)}: ${inline(describeDoc(path))}`;

function landingTwin({ slug, label, about, description }: (typeof OUTLINE)[number], site: MarkdownSite): string {
  const path = sectionHref(slug);
  const groups = landingGroups(slug);
  return twin({ title: label, description, path, type: "docs" }, site, [about, "", back(path, site)], groups.map((group) => section(group.label, ...group.pages.map((page) => pageLine(page, site)))));
}

/** The twin of any docs page, by its address without the base path, or null for one that isn't written. */
export function docTwin(path: string, site: MarkdownSite): string | null {
  if (path === DOCS_ROOT) return homeTwin(site);
  const landing = OUTLINE.find(({ slug }) => sectionHref(slug) === path);
  if (landing) return landingTwin(landing, site);
  const page = getDocPage(path);
  if (page) return twin({ title: page.title, description: page.description, path, type: "docs" }, site, [page.description, "", back(path, site)], [[plain(partsOf(page.markdown.split("\n")), site)]]);
  if (path === docHref("api", "settings")) return settingsIndexTwin(site);
  if (path === settingsHref("map")) return settingsTwin("map", site);
  const type = SETTING_TYPES.find((name) => settingsHref(name) === path);
  if (type) return settingsTwin(type, site);
  const slug = API_PAGES.find((entry) => docHref("api", entry.slug) === path)?.slug;
  return slug ? apiTwin(slug, site) : null;
}
