# What the website claims, and where it comes from

Every number and promise on the website's pages, with its source. Check this list before launch and once a year after that. When a source changes, change the copy file in the last column.

The website's pages are the ones in `src/lib/website/pages.ts`. The demos keep their own sources, in `docs/real-world-data/`.

## Numbers

| Claim | Source | Copy |
| --- | --- | --- |
| 800,000 developers, since 2002 | fusioncharts.com, home page and About | `proof.ts` |
| 28,000 customers in 118 countries | fusioncharts.com, home page and Customers | `company.ts`, `pages.ts` |
| 4.4 out of 5 on G2 | [FusionCharts on G2](https://www.g2.com/products/fusioncharts/reviews), an average of 35 reviews, seen again in December 2026 | `proof.ts` |
| 4.3 out of 5 on Capterra | [FusionCharts on Capterra](https://www.capterra.com/p/76391/FusionCharts/), an average of 25 reviews | `proof.ts` |
| Over 100 chart types and 2,000 maps | fusioncharts.com, and the map list this site ships | `home.ts`, `company.ts` |
| Over 100 partners | fusioncharts.com, Partners | `company.ts`, `partners.ts` |
| Plan prices and limits | cart.fusioncharts.com. The prices are in `src/lib/plans.ts` only | `src/lib/plans.ts` |
| Platinum Support price | fusioncharts.com, Support plans | `src/lib/plans.ts` |
| 515,000 readings in one chart | Counted in the file the demo `half-a-million-points` loads: 514,998 of the 527,040 minutes of 2024 have a valid reading | `workbench.ts` |

## Customers

| Claim | Source | Copy |
| --- | --- | --- |
| Company names and logos | The customer list published on fusioncharts.com. The marks are from Simple Icons. Ask each company before a paid campaign uses its logo | `proof.ts`, `company.ts` |
| Quotes from Dell, Paessler and Spider Strategies | The customer stories on fusioncharts.com, word for word | `home.ts`, `company.ts` |
| What each customer built | Its own story on fusioncharts.com | `stories.ts` |
| Quotes from ClickTale, Practo and ITS Tertiary Software on Pricing | The same quotes as in their stories, word for word. The last is the second sentence of what Vaughn Dumas said | `pricing.ts` |
| Public license agreements, two filled in security questionnaires, support in every plan and accessible charts, on Pricing | The Licensing, Security, Support and Accessibility pages of this site. Their sources are under "Security, license and support" | `pricing.ts` |
| Quotes in the customer stories | The same story on fusioncharts.com, word for word. A quote that starts in the middle of a sentence has its first letter made a capital | `stories.ts` |
| Numbers in the customer stories, such as how many people used the product | The same story. The stories carry no date, so each number is told as it was "when this story was written" | `stories.ts` |
| Kurt Gingher, CTO of BankersLab, said the quote about new ways to consider visualization | The text of the story. The box beside it shows the same words with Michelle Katics, so ask BankersLab before using the quote elsewhere | `stories.ts` |
| Laura Engel of Intelestream, with no title | Her story calls her CFO in one place and CEO in another. Its last two sections repeat Paessler's story, so ours leaves them out | `stories.ts` |

## Products

| Claim | Source | Copy |
| --- | --- | --- |
| What FusionCharts does: drill down, zoom, target lines, number formats, annotations, themes, legends, export and events | fusioncharts.com, FusionCharts and the pages under /features | `products.ts` |
| A first chart in 15 minutes | fusioncharts.com, FusionCharts | `products.ts` |
| Quote from Mike McColl, FooTelePros | fusioncharts.com, FusionCharts, word for word | `products.ts` |
| FusionStock: millions of points, grouping, range selection, panels, events and work done in the browser | fusioncharts.com, whose page calls the same engine FusionTime | `products.ts` |
| FusionMaps: over 2,000 maps, markers, connectors, drill down, custom maps such as a stadium or a plane's seats | fusioncharts.com, FusionMaps and the pages under /fusionmaps/features | `products.ts` |
| FusionGrid: every feature, its frameworks and browsers, and its own license for each developer | fusioncharts.com, FusionGrid | `products.ts` |
| FusionExport: works with any chart library, on your own servers, on a schedule, with SDKs and a command line tool | fusioncharts.com, FusionExport | `products.ts` |

The grid on the FusionGrid page draws the medal table of the packed bubble demo. Its sources are with that demo's data, in `docs/real-world-data/`.

## Home

The dashboards on Home and the charts in the chat are demos of this site. Their sources are with the demos' data, in `docs/real-world-data/`.

| Claim | Source | Copy |
| --- | --- | --- |
| Power from wind and solar in Germany, month by month | The data of the demo `multi-series-area`, named under the chart | `workbench.ts` |
| FusionDev AI is in beta, turns a description or pasted data into a chart, and gives its code for React, TypeScript, Angular or HTML | [The tool's own page](https://www.fusioncharts.com/askfusiondev-ai) | `home.ts`, `Assistant.tsx` |
| The answers in the chat: UK coal power at zero by 2025 with ten times the wind and solar of 2010, Everest at 8,849 meters, and 95 percent carbon dioxide on Mars | The data each demo draws | `home.ts` |
| Quote from Scott O'Reilly, Software Architect at Spider Strategies | His company's story on fusioncharts.com, word for word | `home.ts` |
| Support in every plan, with priority in the Enterprise plans | fusioncharts.com, Support plans, and cart.fusioncharts.com | `home.ts` |
| A price that doesn't depend on how many people see the charts | The plans on cart.fusioncharts.com, which count developers and applications | `home.ts` |

## Data stories

Each story is on fusioncharts.com, under /datastories, and its numbers come from that page's charts. The words are our own. Each story names where its numbers came from first, and says the year they end.

| Story | Named source | Numbers end |
| --- | --- | --- |
| `clean-water-access-around-the-world` | National Geographic | 2015 |
| `worlds-top-cities-for-people-and-planet` | National Geographic, from the Arcadis Sustainable Cities Index. The old page gave no year. Its ranks match the news about the 2016 edition | 2016 |
| `gasoline-prices-around-the-world` | Bloomberg | Second quarter of 2018 |
| `summers-are-getting-hotter` | The New York Times | 2015 |
| `what-is-really-warming-the-world` | Bloomberg, with findings from NASA's Goddard Institute for Space Studies | 2005 for the model, 2014 for the measurements |
| `immigration-to-us` | Metrocosm | 2013 |
| `how-americans-die` | Bloomberg | 2010 |
| `unemployment-rate-in-the-usa` | The Wall Street Journal | June 2015 |
| `jobs-gain-and-loss` | The Wall Street Journal | March 2017 |
| `ratios-of-inequity` | Tableau | 2016 |
| `performance-of-tech-ipos` | The New York Times | 2012 |

## Security, license and support

| Claim | Source | Copy |
| --- | --- | --- |
| Drawing a chart sends nothing to FusionCharts | Measured: the demos contact only their own server while they draw | `enterprise.ts` |
| Export may use an export server | The export guide in the docs. The default mode falls back to it | `enterprise.ts` |
| Security program, yearly penetration test, training | Idera's Security and Risk Assessment Overview, linked on the page | `enterprise.ts` |
| Warranty, renewal, notice and liability | The two master agreements, linked on the page | `enterprise.ts`, `pricing.ts` |
| Support levels | fusioncharts.com, Support plans | `enterprise.ts` |
| Screen readers with their browsers, WCAG 2.0 and Section 508, and that the extension is in beta | The [accessibility extension's page](https://www.fusioncharts.com/extensions/accessibility) on fusioncharts.com. Its table dates from the old Edge and Internet Explorer | `enterprise.ts` |
| Keyboard shortcuts of a chart | Measured: each key pressed in a real browser on the installed library. The old page has the arrows of a chart with several series the wrong way around | `enterprise.ts` |
| Over 50 chart types with keyboard and screen reader support | Measured: 55 types drawn with the extension on, each with a name on its points | `enterprise.ts` |
| Contrast of the Nova themes | Measured on their own backgrounds. The lowest is 5.28 for text and 3.42 for shapes in Nova Light, and 6.13 and 4.83 in Nova Dark | `enterprise.ts` |
| Accessible presets and the contrast check | The Theme Editor: `src/lib/builder/presets.ts` and `a11y.ts` | `enterprise.ts` |
| VPAT reports | Idera's [Web Accessibility Statement](https://www.ideracorp.com/Legal/Web-Accessibility-Statement) says many of its products offer one | `enterprise.ts` |
| Every release on the Enterprise timeline, with its date and first point | The change log on fusioncharts.com, kept in `src/lib/report.ts` | `enterprise.ts` |
| World records in five field events, in the keyboard chart | World Athletics and Guinness World Records, the data of the pattern demo | `src/lib/real-data/column-bar.ts` |
| Sales, support and general email addresses | fusioncharts.com, Contact | `links.ts` |
| Support portal | fusioncharts.com, Contact and Support | `links.ts` |
| Product Update Center: an account and downloads, with the email used to buy | The front page of puc.fusioncharts.com | `company.ts`, `enterprise.ts` |

## The free trial

| Claim | Source | Copy |
| --- | --- | --- |
| 14 days, every chart and map, no credit card | The old trial page, whose form asks for no card, and the license terms | `trial.ts` |
| Help with setting up at no cost | The old trial page: free onboarding assistance | `trial.ts` |
| Ryan Jeffords of Dell on our support | The old trial page | `trial.ts` |
| Dirk Paessler of Paessler on functions and looks | The Paessler story on fusioncharts.com, word for word | `trial.ts` |

## Partners and resellers

| Claim | Source | Copy |
| --- | --- | --- |
| What partners get, who we look for and how clients receive the software | fusioncharts.com, Partners | `partners.ts` |
| Resellers, with each one's level, address and website | fusioncharts.com, Resellers, December 2026. The records there date from 2018, so check with the partner team that each one is still a reseller, and that its website still belongs to it | `resellers.ts` |
| No contact people | The old page held names and email addresses that it didn't show. Never add them | `resellers.ts` |

## Guides

The guides under Resources are our own words. The old pages at the same addresses gave the subject and the facts.

| Claim | Source | Copy |
| --- | --- | --- |
| How to read each kind of chart, and when to use it | fusioncharts.com, Resources, the guide at the same address | `guides/charts.ts` |
| Data in each live chart | The demo it shows, which names its own source | `guides/charts.ts`, `guides/practice.ts` |
| Stephen Few designed the bullet graph | fusioncharts.com, Resources, Bullet graph | `guides/charts.ts` |
| Edward Tufte named sparklines, and William Cleveland's work gave the 45 degree rule | fusioncharts.com, Resources, Spark charts | `guides/charts.ts` |
| Wayne Eckerson's three layers of a dashboard | fusioncharts.com, Resources, Conceptualizing an effective business dashboard | `guides/dashboards.ts` |
| Cleartrip's four dashboards, drawn with FusionCharts | fusioncharts.com, Resources, the Cleartrip story. It is old, so the page tells it in the past tense | `guides/dashboards.ts` |
| What Server Density learned | fusioncharts.com, Resources, an interview with the company. It doesn't say which charts the company used, so the page doesn't either | `guides/dashboards.ts` |
| What each white paper covers | fusioncharts.com, Resources, the sign-up page of that paper. We have not seen the papers themselves | `guides/papers.ts` |
| Every setting in a code sample | Run with the FusionCharts package in a browser | `guides/practice.ts`, `guides/dashboards.ts` |

The website names no certification. Add one only with the auditor's report for FusionCharts itself in hand.

## AI tools, to check on launch day

The docs under `/docs/ai` and one answer on the Enterprise page describe the MCP server and the skills as they are planned. Neither is live yet, so check these points before the site is public.

- `https://mcp.fusioncharts.com/mcp` answers, and each setup sample connects.
- `github.com/fusioncharts/skills` is public, and both install commands work.
- The names of the tools and skills match what shipped.
- Every tool only reads.
- `check_chart` works on a chart without its values.

FusionLens has no page. The menu shows it in gray, as a product still to come.
