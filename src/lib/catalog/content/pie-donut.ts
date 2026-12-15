import type { ChartContent } from "@/lib/catalog/types";

export const pieDonutContent: Record<string, ChartContent> = {
  "pie-chart": {
    description:
      "A pie chart shows composition: each slice is a share of the whole, so rough proportions read at a glance. It works best with a small number of categories where the relative split — not precise value comparison — is the point.",
    bestFor: {
      intro: "Use it to show how a whole divides into a few parts when the rough split matters more than exact values.",
      points: [
        "Data: one measure split into two to six parts that add up to a whole",
        "Marketing: share of leads by acquisition channel",
        "Finance: revenue split by product line",
        "Surveys: share of respondents by answer",
        "HR: workforce share by contract type",
      ],
    },
  },
  "donut-chart": {
    description:
      "The donut chart frees its centre for a headline total or KPI while the ring carries composition. A clean dashboard choice when one number should lead and the breakdown supports it — total revenue in the middle, the mix around the edge.",
    bestFor: {
      intro: "Use it to show a split into parts with a headline figure in the centre, as in a dashboard tile.",
      points: [
        "Data: one measure split into a few parts, with a total or KPI to highlight",
        "Finance: revenue mix with the total in the centre",
        "Sales: share of pipeline by stage, with deal count centred",
        "Support: tickets by status, with open count in the middle",
        "Budgeting: spend by category, with remaining budget centred",
      ],
    },
  },
  "pie-3d": {
    description:
      "A 3D pie adds depth to the classic share-of-whole view. Reserve it for a small number of slices and dashboards where the extra dimension reads as polish. Depth can distort how large each slice looks, so use the flat pie when readers need to compare slices closely.",
    bestFor: {
      intro: "Use it in presentations to show a split of a few parts when a three-dimensional look suits the setting. Depth makes slices harder to compare exactly.",
      points: [
        "Data: one measure split into two to five parts that add up to a whole",
        "Marketing: channel share in a campaign review slide",
        "Finance: revenue by segment in a board deck",
        "Sales: market share by region in a presentation",
        "Education: enrolment by programme in a school report",
      ],
    },
  },
  "donut-3d": {
    description:
      "A 3D donut chart shows share-of-whole as a ring with depth, freeing the centre for a headline total while the slices carry composition. The added dimension gives dashboards and decks a polished look; reserve it for a small number of slices where relative proportion — not precise value comparison — is the point. Here it splits the same revenue-by-channel total into its five contributing slices, with smart labels and percentage values.",
    bestFor: {
      intro: "Use it in presentations for a split into a few parts with space for a headline figure. Depth makes slice sizes harder to compare exactly.",
      points: [
        "Data: one measure split into a few parts, with a total to show in the middle",
        "Finance: revenue mix with the total in the centre of a slide",
        "Marketing: budget split by channel in a review deck",
        "Sales: share of orders by region in a summary",
        "Operations: output share by plant in a management report",
      ],
    },
  },
  "pie-styling": {
    description:
      "A styling showcase built on the standard 2D pie: the same share-of-whole composition, dressed for a dashboard hero or marketing screenshot. Each slice has a gradient that fades toward a highlight for a glossy sheen. The leading slice is pulled out with a slicing gap. A custom starting angle rotates the layout for balance. Smart labels sit outside the ring on thin leader lines, so even small slices stay legible. None of this changes the chart type or data.",
    bestFor: {
      intro: "Use it when a pie is the hero of a dashboard or marketing page and styling matters as much as the data.",
      points: [
        "Data: one measure split into a few parts, with one part to emphasise",
        "Marketing: share of traffic by source with the leader highlighted",
        "Sales: revenue share by product in a launch summary",
        "Finance: cost split with the largest item pulled out",
        "Product: usage share by feature in a customer-facing report",
      ],
    },
  },
  "multi-level-pie": {
    description:
      "A multi-level pie chart draws concentric rings to show a hierarchy: parent categories sit in the inner ring and their children in the outer ring, each sized by its share. It shows how a total divides into groups and subgroups in a single view. Keep to a few parents and children, because small slices become hard to read. A pie or donut is simpler when there is only one level.",
    bestFor: {
      intro: "Use it to show how a total splits into groups and how each group splits further, in one view.",
      points: [
        "Data: a two-level hierarchy where children add up to their parent",
        "Finance: revenue by division, then by product within each division",
        "Sales: orders by region, then by country or channel",
        "HR: headcount by function, then by team",
        "Budgeting: spend by department, then by expense type",
      ],
    },
  },
  "funnel": {
    description:
      "A funnel chart shows how a quantity narrows across sequential stages. Conversion and drop-off between steps are obvious. The standard view for a sales flow. Use it when order matters and each stage is a subset of the one before; a pie chart is better for unordered shares.",
    bestFor: {
      intro: "Use it to show how a quantity narrows through ordered stages, so the biggest drop-offs stand out.",
      points: [
        "Data: counts that shrink through ordered stages, each stage no larger than the last",
        "Sales: leads narrowing to closed deals",
        "Marketing: visitors narrowing to paying customers",
        "Ecommerce: product views narrowing to orders",
        "HR: applicants narrowing to hires",
      ],
    },
  },
  "pyramid": {
    description:
      "A pyramid chart stacks proportional bands into a triangle, reading well for hierarchies and tiered populations where the base is largest. A compact alternative to a funnel. Use it for levels that build on each other, such as customer tiers or staffing grades, and keep to a handful of bands.",
    bestFor: {
      intro: "Use it to show tiers where each level builds on the one beneath, with the base usually the largest.",
      points: [
        "Data: a few ordered tiers with sizes or shares, widest at the base",
        "Sales: customer tiers by number of accounts",
        "HR: staff by seniority level",
        "Product: users by plan, from free to enterprise",
        "Education: students by level of attainment",
      ],
    },
  },
};
