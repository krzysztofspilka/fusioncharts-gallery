/**
 * The MCP server and the skills, as the website presents them. NOT LIVE YET: both are being built, and the pages go out
 * with them. Before launch, make each address below answer and check every tool and skill against what shipped.
 *
 * Both addresses belong to FusionCharts, its own domain and its own GitHub organization, so nobody else can take them
 * before launch. Don't put a package name here until FusionCharts has published it: until then anyone could.
 */
const MCP_URL = "https://mcp.fusioncharts.com/mcp";
const SKILLS_REPO = "fusioncharts/skills";
export const SKILLS_URL = `https://github.com/${SKILLS_REPO}`;

export const MCP_TOOLS: readonly { name: string; text: string }[] = [
  { name: "search_docs", text: "Finds the right page in the FusionCharts docs." },
  { name: "find_chart", text: "Suggests chart types that suit your data and your question." },
  { name: "get_example", text: "Returns a working demo, with its data and its code." },
  { name: "check_chart", text: "Reads a chart's JSON and says which option to fix." },
  { name: "draw_chart", text: "Draws the chart as a picture, so the assistant can look at its own work." },
  { name: "find_map", text: "Finds a map by the name of a place, with the ID of each region." },
];

const config = (extra: object) => JSON.stringify({ mcpServers: { fusioncharts: { ...extra, url: MCP_URL } } }, null, 2);

export const MCP_SETUP = [
  { label: "Claude Code", lead: "Run this in your terminal.", lang: "bash", code: `claude mcp add --transport http fusioncharts ${MCP_URL}` },
  { label: "Cursor", lead: "Add this to .cursor/mcp.json.", lang: "json", code: config({}) },
  { label: "VS Code", lead: "Add this to .mcp.json in your project.", lang: "json", code: config({ type: "http" }) },
  { label: "Other tools", lead: "Any tool that takes a remote MCP server needs only the address.", lang: "text", code: MCP_URL },
] as const;

export const SKILLS: readonly { title: string; name: string; text: string }[] = [
  { title: "Build a chart", name: "fusioncharts-chart", text: "Picks a chart type, writes it for your framework and checks that it draws." },
  { title: "Lay out a dashboard", name: "fusioncharts-dashboard", text: "Puts the number people need first, then arranges the charts around it." },
  { title: "Put data on a map", name: "fusioncharts-map", text: "Finds the right map and matches your place names to its regions." },
  { title: "Match your brand", name: "fusioncharts-theme", text: "Turns your colors and fonts into a theme every chart can use." },
  { title: "Make it accessible", name: "fusioncharts-accessibility", text: "Adds keyboard control, then writes the text a screen reader speaks." },
  { title: "Move to the latest version", name: "fusioncharts-upgrade", text: "Reads the change log and updates your charts to match." },
];

export const SKILLS_SETUP = [
  { label: "Any assistant", lead: "Run this in your project. It asks which assistants you use.", lang: "bash", code: `npx skills add ${SKILLS_REPO}` },
  { label: "Claude Code", lead: "Type this in Claude Code, then pick the skills you want.", lang: "text", code: `/plugin marketplace add ${SKILLS_REPO}` },
] as const;
