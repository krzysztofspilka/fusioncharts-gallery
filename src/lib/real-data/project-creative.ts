import type { Real } from "@/lib/real-data/types";

/** One page load: each request's start, and how long each phase took, in milliseconds. */
export interface PageLoad {
  page: string;
  phases: readonly string[];
  requests: readonly { file: string; start: number; phases: readonly number[] }[];
}

/**
 * Real data for the Project group's creative demos, keyed by slug. Only the creative builders import it, so it loads
 * with them. The page load was recorded once, in Chrome, and its times are stored as they were measured.
 */
export const PROJECT_CREATIVE = {
  "network-waterfall": {
    copy: { caption: "The 1989 proposal for the Web, loading today", source: ["one recorded visit on 23 December 2026"], yAxis: "Time since the page started", suffix: " ms" },
    data: {
      page: "https://www.w3.org/History/1989/proposal.html",
      phases: ["Connecting", "Waiting", "Downloading"],
      requests: [
        { file: "proposal.html", start: 0, phases: [331.4, 128.1, 7.3] },
        { file: "arch1990.gif", start: 467.8, phases: [2.9, 146.7, 0.5] },
        { file: "Image1.gif", start: 467.9, phases: [2.9, 154.5, 5.5] },
        { file: "Image2.gif", start: 468, phases: [3.5, 149.3, 3.8] },
        { file: "Image3.gif", start: 468.1, phases: [3.5, 153.2, 0.4] },
      ],
    } satisfies PageLoad,
    note: "Tim Berners-Lee's March 1989 proposal, the paper that started the Web, as W3C keeps it today. The times come from one visit in Chrome on 23 December 2026, as the browser's own resource timing measured them, and every load is different. The four diagrams share the page's connection, so their first phase is only the moment before the request goes out.",
    sources: [
      { name: "W3C: Information Management, a Proposal", url: "https://www.w3.org/History/1989/proposal.html" },
      { name: "CERN: Tim Berners-Lee's proposal", url: "http://info.cern.ch/Proposal.html" },
      { name: "W3C: a little history of the World Wide Web", url: "https://www.w3.org/History.html" },
      { name: "W3C: Resource Timing", url: "https://www.w3.org/TR/resource-timing/" },
    ],
  },
} satisfies Record<string, Real>;
