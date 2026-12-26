import { str, surface, table } from "@/lib/builders/shared";
import { AGE, DEBUTS, DEBUTS_FROM, LARGEST, RAISED } from "@/lib/data-stories/data/tech-debuts";
import { hue, storySkin, years, type Hue } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep, StoryView } from "@/lib/data-stories/types";

const FIRST = DEBUTS_FROM;
const LAST = FIRST + DEBUTS.length - 1;
const YEARS = years(FIRST, LAST);
const BOOM = [1999, 2000];

/** Words beside a bubble, placed by hand where nothing else stands. */
type Label = { text: string; x: number; y: number; color: Hue };

/** One bubble per year: how old the typical company was, and how many there were. The labels hang on points that aren't drawn. */
const bubbles = (title: string, text: string, color: (year: number) => Hue | undefined, labels: readonly Label[]): StoryStep => ({
  title,
  text,
  source: ({ mode, narrow }: StoryView) => ({
    chart: {
      ...storySkin({ mode, narrow }),
      xAxisMinValue: str(FIRST - 2),
      xAxisMaxValue: str(LAST + 2),
      yAxisMinValue: "0",
      yAxisMaxValue: "18",
      yAxisName: narrow ? "" : "Age in years",
      bubbleScale: narrow ? "0.75" : "1.1",
      showLegend: "0",
      showValues: "1",
      use3DLighting: "0",
      drawQuadrant: "0",
    },
    categories: [{ category: (narrow ? [1980, 2000, 2020] : [1980, 1990, 2000, 2010, 2020]).map((year) => ({ label: String(year), x: String(year), showVerticalLine: "0" })) }],
    dataset: [
      {
        seriesname: "",
        showPlotBorder: "1",
        plotBorderColor: surface(mode),
        plotBorderThickness: "1",
        plotBorderAlpha: "100",
        // The quiet years first, so the picked ones lie on top.
        data: YEARS.map((label, i) => ({ label, year: Number(label), i }))
          .sort((a, b) => Number(!!color(a.year)) - Number(!!color(b.year)))
          .map(({ label, year, i }) => {
            const picked = color(year);
            return {
              x: label,
              y: str(AGE[i]),
              z: str(DEBUTS[i]),
              color: hue(mode, picked ?? "quiet"),
              alpha: picked ? "88" : "50",
              showValue: "0",
              tooltext: `${label}: ${DEBUTS[i]} companies, typical age ${AGE[i]} years`,
            };
          }),
      },
      {
        seriesname: "",
        showPlotBorder: "0",
        data: labels.map(({ text: name, x, y, color: ink }) => ({ x: str(x), y: str(y), z: "0.01", alpha: "0", showValue: "1", name, displayValue: name, valueFontColor: hue(mode, ink), toolText: " " })),
      },
    ],
  }),
});

const others = RAISED.map((billions, i) => (i === RAISED.length - 1 ? billions - LARGEST.SpaceX - LARGEST.Anthropic : billions));
/** Empty places after the last year, where the parts of its column get their names. */
const room = (narrow: boolean) => (narrow ? 17 : 11);
type Name = { text: string; at: number; year?: number; color: Hue };

/** One column per year, with the two largest of 2026 as parts of their own. The names hang on lines that aren't drawn. */
const money = (title: string, text: string, color: (year: number) => Hue, parts: { SpaceX: Hue; Anthropic: Hue }, names: readonly Name[]): StoryStep => ({
  title,
  text,
  source: ({ mode, narrow }: StoryView) => {
    const only = (value: number) => YEARS.map((_, i) => (i === YEARS.length - 1 ? { value: str(value) } : {}));
    return {
      chart: {
        ...storySkin({ mode, narrow }),
        showValues: "0",
        showLegend: "0",
        yAxisMinValue: "0",
        yAxisMaxValue: "250",
        numberPrefix: "$",
        numberSuffix: "B",
        labelStep: narrow ? "20" : "10",
        plotSpacePercent: "20",
        showPlotBorder: "0",
        drawAnchors: "0",
      },
      categories: [{ category: [...YEARS.map((label) => ({ label })), ...Array.from({ length: room(narrow) }, () => ({ label: " ", showLabel: "0" }))] }],
      dataset: [
        { seriesname: "Everyone else", data: others.map((value, i) => ({ value: value.toFixed(1), color: hue(mode, color(FIRST + i)) })) },
        { seriesname: "SpaceX", color: hue(mode, parts.SpaceX), data: only(LARGEST.SpaceX) },
        { seriesname: "Anthropic", color: hue(mode, parts.Anthropic), data: only(LARGEST.Anthropic) },
        ...names.map(({ text: displayValue, at, year, color: name }) => ({
          seriesname: "",
          renderAs: "line",
          lineAlpha: "0",
          alpha: "0",
          includeInLegend: "0",
          data: Array.from({ length: YEARS.length + room(narrow) }, (_, i) => (i === (year === undefined ? YEARS.length + Math.floor(room(narrow) / 2) : year - FIRST) ? { value: str(at), displayValue, showValue: "1", valuePosition: "above", valueFontColor: hue(mode, name), toolText: " " } : {})),
        })),
      ],
    };
  },
});

const isBoom = (year: number) => BOOM.includes(year);

export const STORY: StoryBody = {
  headline: "Two companies just outraised the dot-com boom",
  lead: "In 1999 and 2000, 631 tech companies sold shares to the public for the first time in the US. It became the picture of a boom. In 2026 two companies raised more than all of them did. The years in between show how much going public has changed.",
  figures: [
    { value: "631", label: "Tech companies went public in the two years of the dot-com boom" },
    { value: "$149 billion", label: "What they raised together, in the dollars of 2026" },
    { value: "$156 billion", label: "What SpaceX and Anthropic raised in 2026, just the two of them" },
  ],
  scenes: [
    {
      id: "age",
      name: "Tech companies that went public in the US, 1980 to 2026",
      measure: "Age of the typical company when it went public. The bigger the bubble, the more companies.",
      type: "bubble",
      packs: ["charts"],
      demo: "bubble-chart",
      steps: [
        bubbles("They used to come young", "Each bubble is a year. Through the 1980s and most of the 1990s, about a hundred tech companies went public each year. The typical one was between five and nine years old.", (year) => (year < 1999 ? "blue" : undefined), [{ text: "173 in 1983", x: 1985, y: 3.6, color: "blue" }, { text: "276 in 1996", x: 1993, y: 11, color: "blue" }]),
        bubbles("Then everyone came at once", "In 1999 it was 370, more than one a day. Half of them were four years old or younger. Only 14 in 100 were making a profit.", (year) => (isBoom(year) ? "orange" : undefined), [{ text: "370 in 1999", x: 1988, y: 3.4, color: "orange" }, { text: "261 in 2000", x: 2010, y: 4.6, color: "orange" }]),
        bubbles("After the crash, a trickle", "In 2001 only 24 companies went public, and 20 the year after. The bubbles have stayed small ever since, with an average of 37 a year. The big exception is 2021.", (year) => (year > 2000 ? "teal" : undefined), [{ text: "24 in 2001", x: 2002.5, y: 10.1, color: "teal" }, { text: "126 in 2021", x: 2015.5, y: 14.2, color: "teal" }]),
        bubbles("And they come later", "Since 2008 the typical company has been at least nine years old in every year but one, 2023. Many now grow up on money from private investors and go public when they are already large.", (year) => (year > 2007 ? "violet" : undefined), [{ text: "2023", x: 2023, y: 5.1, color: "violet" }]),
      ],
      table: table("Tech companies that went public in the US", ["Year", "Companies", "Typical age in years"], YEARS.map((year, i) => [year, String(DEBUTS[i]), String(AGE[i])])),
    },
    {
      id: "money",
      name: "Money raised by tech companies going public in the US, 1980 to 2026",
      measure: "Money raised in each year, in billions of 2026 dollars",
      type: "stackedcolumn2dline",
      packs: ["charts"],
      demo: "stacked-column",
      steps: [
        money("What the boom raised", "Now the same years in money, with inflation taken out. The 631 companies of 1999 and 2000 raised $149 billion in today's dollars. For two decades no year came close to either of them.", (year) => (isBoom(year) ? "orange" : "quiet"), { SpaceX: "quiet", Anthropic: "quiet" }, [{ text: "1999 and 2000", at: 86, year: 1998, color: "orange" }]),
        money("One year goes past them all", "In 2026, up to December 21, tech companies raised $206 billion. That is more than both boom years together. It is also as much as the ten years before it.", (year) => (isBoom(year) ? "orange" : year === LAST ? "violet" : "quiet"), { SpaceX: "violet", Anthropic: "violet" }, [{ text: "1999 and 2000", at: 86, year: 1998, color: "orange" }, { text: "2026", at: 208, year: LAST, color: "violet" }]),
        money("Two names make the difference", "SpaceX raised $75 billion in June, 24 years after it was founded. Anthropic raised $81 billion in November, after only five. All the other tech companies of the year raised $49 billion.", (year) => (isBoom(year) ? "orange" : year === LAST ? "teal" : "quiet"), { SpaceX: "blue", Anthropic: "pink" }, [{ text: "1999 and 2000", at: 86, year: 1998, color: "orange" }, { text: "Anthropic", at: 158, color: "pink" }, { text: "SpaceX", at: 80, color: "blue" }, { text: "The rest", at: 18, color: "teal" }]),
      ],
      table: table("Money raised by tech companies going public in the US, in billions of 2026 dollars", ["Year", "Money raised"], YEARS.map((year, i) => [year, `$${RAISED[i].toFixed(1)}`])),
    },
  ],
  meaning: [
    "Going public was once a step for young companies that needed money to grow. Most now take it later, and a few arrive as giants. So the years of fast growth mostly happen before the public can buy a share.",
    "These numbers show how much was raised. They don't show whether it was a good price, and they say nothing about what a share will be worth later. A large debut is no verdict on the company, and neither is a small one.",
  ],
  about: [
    "The counts and ages come from Jay Ritter, a professor at the University of Florida who has kept these lists for decades. He leaves out very small offers and foreign companies whose shares trade through a bank. The typical age is the middle one: half of the companies were older and half were younger.",
    "The money leaves out the extra shares that banks may sell in the days after. With them, both companies of 2026 raised more. All amounts are in the dollars of 2026, adjusted with the consumer price index. The year 2026 runs to December 21.",
    "Ten of the 32 companies of 2026 listed their shares without selling new ones. They count as companies here, and they raised no money.",
  ],
  sources: [
    { name: "Jay R. Ritter, University of Florida: IPO data, technology stocks", url: "https://site.warrington.ufl.edu/ritter/ipo-data/" },
    { name: "Renaissance Capital: US IPO market, 2026 annual review", url: "https://www.renaissancecapital.com/review/2026USReview_Press.pdf" },
    { name: "Nasdaq: Drivers of IPOs supportive to start 2026", url: "https://www.nasdaq.com/articles/drivers-ipos-supportive-start-2026" },
    { name: "US Securities and Exchange Commission: SpaceX prospectus, June 2026", url: "https://www.sec.gov/Archives/edgar/data/1181412/000162828026042639/spaceexplorationtechnologi.htm" },
    { name: "Anthropic: Pricing of the initial public offering, November 2026", url: "https://www.anthropic.com/news/anthropic-prices-initial-public-offering" },
  ],
};
