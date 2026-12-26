import { ROUTES } from "@/lib/routes";
import { MCP_SETUP, MCP_TOOLS, SKILLS, SKILLS_SETUP, SKILLS_URL } from "@/lib/website/ai-tools";
import { DEMOS, TRIAL } from "@/lib/website/links";
import type { WebsitePage } from "@/lib/website/types";
import type { Shape } from "@/components/website/strips.shaders";

/** The chart in the example is live on the AI page. The areas are in millions of square kilometers. */
const REPLY = `{
  "type": "bar2d",
  "dataSource": {
    "chart": {
      "caption": "Land area by continent",
      "numberSuffix": "M km²",
      "theme": "nova-light",
      "bgAlpha": "0",
      "showBorder": "0",
      "paletteColors": "#7c5cff,#28d9c5,#f5a623,#ff6b9d"
    },
    "data": [
      { "label": "Asia", "value": 44.6 },
      { "label": "Africa", "value": 30.4 },
      { "label": "North America", "value": 24.7 },
      { "label": "South America", "value": 17.8 }
    ]
  }
}`;

/** A request the AI Builder answers as soon as it opens. */
const ask = (title: string, text: string, shape: Shape) => ({ title, text, shape, href: `${ROUTES.aiBuilder}#ask=${encodeURIComponent(title)}` });

export const AI: WebsitePage = {
  path: ROUTES.ai,
  title: "FusionCharts for AI",
  description: "An MCP server, skills and a chart builder, so the AI tools your team uses write FusionCharts code that works.",
  hero: {
    heading: "Ask for a chart. Get the right one.",
    line: "FusionCharts gives your AI tools what they need to write charts that work.",
    shape: "weave",
    rows: [
      ask("Compare sales by region", "Columns", "columns"),
      ask("Show each market's share", "A doughnut chart", "ring"),
      ask("Put our customers on a map", "A world map", "globe"),
      ask("Plot the share price", "Candlesticks", "candles"),
    ],
    actions: [
      { label: "Connect your assistant", href: ROUTES.aiMcp },
      { label: "Try the AI Builder", href: ROUTES.aiBuilder },
    ],
  },
  parts: [
    {
      kind: "feature",
      id: "mcp",
      picture: { chart: "nightingale-rose", ask: "Show the hours of sunshine by month" },
      heading: "It looks things up",
      text: "The MCP server lets your assistant search our docs, then check the chart it wrote.",
      link: { label: "Set up the MCP server", href: ROUTES.aiMcp },
    },
    {
      kind: "feature",
      id: "skills",
      picture: { shape: "bloom" },
      heading: "It knows the job",
      text: "Skills teach your assistant how we build things, from a single chart to a whole dashboard.",
      link: { label: "Browse the skills", href: ROUTES.aiSkills },
    },
    {
      kind: "answer",
      id: "products",
      heading: "Answer in charts",
      text: "Building an AI product? Your model returns a few lines of JSON, and FusionCharts draws them. People can then point at a bar or save the chart.",
      json: REPLY,
    },
    {
      kind: "points",
      id: "today",
      heading: "More ways to start",
      items: [
        { title: "AI Builder", text: "Describe a chart or paste your data. You get a live chart, and its code for your framework.", link: { label: "Open the AI Builder", href: ROUTES.aiBuilder } },
        { title: "Build with AI", text: "Every demo has a prompt you can paste into your own assistant. It rebuilds that exact chart.", link: { label: "Pick a demo", href: ROUTES.charts } },
        { title: "Pages for machines", text: "Every page here has a Markdown copy. Add .md to its address, or start from llms.txt.", link: { label: "Open llms.txt", href: "/llms.txt" } },
      ],
    },
    {
      kind: "questions",
      id: "questions",
      items: [
        { q: "Which assistants does it work with?", a: "Any that support MCP or skills, such as Claude Code and Cursor." },
        { q: "Do I need a FusionCharts license?", a: "You can start with the free trial. A license removes the trial mark from your charts." },
        { q: "Does the server see my code?", a: "It sees what your assistant sends it, such as a chart to check. It can't open your files." },
        { q: "Can I use the AI Builder at work?", a: "Yes. It runs in your browser, so what you type and paste stays with you. Check the code before you ship it, as you would with any other." },
      ],
    },
  ],
  closing: {
    heading: { first: "Your next chart", second: "is one question away" },
    line: "Try FusionCharts free for 14 days.",
    actions: [TRIAL, { label: "Connect your assistant", href: ROUTES.aiMcp }],
  },
};

export const AI_MCP: WebsitePage = {
  path: ROUTES.aiMcp,
  title: "MCP server",
  description: "Connect Claude Code, Cursor or VS Code to FusionCharts, so your assistant can search the docs and check its charts.",
  hero: {
    heading: "Give your assistant a direct line",
    line: "One address connects it to every FusionCharts page, demo and map.",
    shape: "sound",
    actions: [
      { label: "Set it up", href: "#setup" },
      { label: "See the tools", href: "#tools" },
    ],
  },
  parts: [
    { kind: "code", id: "setup", heading: "Set it up", text: "It takes one command or one small file.", samples: MCP_SETUP },
    {
      kind: "points",
      id: "tools",
      heading: "What it can do",
      text: "Your assistant decides when to use each tool. You only ask for the chart.",
      items: MCP_TOOLS.map(({ name, text }) => ({ title: name, text })),
    },
    {
      kind: "points",
      id: "safety",
      heading: "What your security team will ask",
      items: [
        { title: "What can it change?", text: "Nothing. Every tool only reads." },
        { title: "What does it read?", text: "The public FusionCharts docs and demos, plus what your assistant sends with a request." },
        { title: "Can we check a chart without its data?", text: "Yes. The options are enough, so your assistant can leave the values out." },
      ],
      link: { label: "Read about our security", href: ROUTES.security },
    },
  ],
  closing: {
    heading: { first: "Connected?", second: "Ask for a chart" },
    line: "Skills take your assistant one step further.",
    actions: [{ label: "Browse the skills", href: ROUTES.aiSkills }, DEMOS],
  },
};

export const AI_SKILLS: WebsitePage = {
  path: ROUTES.aiSkills,
  title: "Skills",
  description: "Skills that teach your AI assistant to build FusionCharts charts, dashboards and maps the way our own team does.",
  hero: {
    heading: "Teach your assistant our craft",
    line: "Each skill is a short guide it reads before it starts to work.",
    shape: "bloom",
    actions: [
      { label: "Add the skills", href: "#setup" },
      { label: "View them on GitHub", href: SKILLS_URL },
    ],
  },
  parts: [
    { kind: "points", id: "skills", heading: "Six skills", items: SKILLS.map(({ title, text }) => ({ title, text })) },
    { kind: "code", id: "setup", heading: "Add them to your project", samples: SKILLS_SETUP },
    {
      kind: "points",
      id: "good",
      heading: "Good to know",
      items: [
        { title: "They are plain text", text: "Read a skill before you add it. You can change it to match how your team works." },
        { title: "They work with the MCP server", text: "A skill says how to do the job, and the server looks up the details.", link: { label: "Set up the MCP server", href: ROUTES.aiMcp } },
      ],
    },
  ],
  closing: {
    heading: { first: "Good charts", second: "can be taught" },
    line: "Add the skills, then ask for your first dashboard.",
    actions: [{ label: "Set up the MCP server", href: ROUTES.aiMcp }, DEMOS],
  },
};
