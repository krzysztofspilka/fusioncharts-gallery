import type { Real } from "@/lib/real-data/types";

/**
 * Money in and out from zero: each step adds its parts (positive values) or takes them away (negative values), one
 * after another in this order, so money in stacks up from the start of its step and money out down from it.
 */
export interface FlowSteps {
  steps: readonly { label: string; parts: readonly { name: string; value: number }[] }[];
  /** The last column, drawn from zero to where the steps end, and what it means. */
  total: { label: string; detail: string };
}

/**
 * Real data for the Time & Finance group's creative demos, keyed by slug. Only the creative builders import it, so it
 * loads with them. Every number and source comes from `docs/real-world-data/realtime-time-project.md`.
 */
export const TIME_FINANCE_CREATIVE = {
  "stacked-waterfall": {
    copy: { caption: "US federal revenue and spending, fiscal 2026", source: ["US Treasury", "CBO"], yAxis: "Billions of dollars" },
    data: {
      steps: [
        {
          label: "Main taxes",
          parts: [
            { name: "Income tax", value: 2845.53 },
            { name: "Payroll taxes", value: 1811.79 },
          ],
        },
        {
          label: "Other revenue",
          parts: [
            { name: "Corporate tax", value: 381.41 },
            { name: "Other receipts", value: 364.59 },
          ],
        },
        {
          label: "Benefits",
          parts: [
            { name: "Social Security", value: -1654.46 },
            { name: "Medicare", value: -1068.78 },
            { name: "Medicaid", value: -722.98 },
          ],
        },
        {
          label: "Defense, interest",
          parts: [
            { name: "Defense", value: -916.84 },
            { name: "Interest", value: -1142.28 },
          ],
        },
        { label: "Other costs", parts: [{ name: "Other programs", value: -1890.46 }] },
      ],
      total: { label: "Deficit", detail: "Revenue minus spending" },
    } satisfies FlowSteps,
    note: "Fiscal year 2026 ran from October 2025 to September 2026. Medicare is net of the premiums people pay, and interest is net interest on the public debt. Values are in billions of dollars, rounded, so parts may not add up exactly.",
    sources: [
      {
        name: "US Treasury: Monthly Treasury Statement, September 2026",
        url: "https://fiscaldata.treasury.gov/static-data/published-reports/mts/MonthlyTreasuryStatement_202609.pdf",
      },
      { name: "US Treasury: Monthly Treasury Statement data", url: "https://fiscaldata.treasury.gov/datasets/monthly-treasury-statement/" },
      { name: "Congressional Budget Office: Monthly Budget Review, fiscal year 2026", url: "https://www.cbo.gov/publication/61986" },
    ],
  },
} satisfies Record<string, Real>;
