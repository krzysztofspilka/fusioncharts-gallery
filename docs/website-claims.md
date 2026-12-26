# What the website claims, and where it comes from

Every number and promise on the website's pages, with its source. Check this list before launch and once a year after that. When a source changes, change the copy file in the last column.

The website's pages are the ones in `src/lib/website/pages.ts`. The demos keep their own sources, in `docs/real-world-data/`.

## Numbers

| Claim | Source | Copy |
| --- | --- | --- |
| 800,000 developers, since 2002 | fusioncharts.com, home page and About | `proof.ts` |
| 28,000 customers in 118 countries | fusioncharts.com, home page and Customers | `company.ts`, `pages.ts` |
| 4.4 out of 5 on G2 | [FusionCharts on G2](https://www.g2.com/products/fusioncharts/reviews), an average of 35 reviews | `proof.ts` |
| 4.3 out of 5 on Capterra | [FusionCharts on Capterra](https://www.capterra.com/p/76391/FusionCharts/), an average of 25 reviews | `proof.ts` |
| Over 100 chart types and 2,000 maps | fusioncharts.com, and the map list this site ships | `home.ts`, `company.ts` |
| Over 100 partners | fusioncharts.com, Partners | `company.ts`, `partners.ts` |
| AI spending by year, 2025 to 2030 | [Gartner, Forecast: AI Spending, Worldwide, 3Q26](https://www.gartner.com/en/documents/8479345), October 2026. The yearly totals are in [Software Strategies Blog's analysis](https://softwarestrategiesblog.com/) of the same edition | `src/lib/ask/known.ts` |
| AI spending by market, 2026 and 2027 | Gartner's press release of November 12, 2026, linked in the answer | `src/lib/ask/known.ts` |
| Plan prices and limits | cart.fusioncharts.com. The prices are in `src/lib/plans.ts` only | `src/lib/plans.ts` |
| Platinum Support price | fusioncharts.com, Support plans | `src/lib/plans.ts` |

## Customers

| Claim | Source | Copy |
| --- | --- | --- |
| Company names and logos | The customer list published on fusioncharts.com. The marks are from Simple Icons. Ask each company before a paid campaign uses its logo | `proof.ts`, `company.ts` |
| Quotes from Dell, Paessler and Spider Strategies | The customer stories on fusioncharts.com, word for word | `home.ts`, `company.ts` |
| What each customer built | Its own story on fusioncharts.com | `stories.ts` |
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
| FusionTime: millions of points, grouping, range selection, panels, events and work done in the browser | fusioncharts.com, FusionTime | `products.ts` |
| FusionMaps: over 2,000 maps, markers, connectors, drill down, custom maps such as a stadium or a plane's seats | fusioncharts.com, FusionMaps and the pages under /fusionmaps/features | `products.ts` |
| FusionGrid: every feature, its frameworks and browsers, and its own license for each developer | fusioncharts.com, FusionGrid | `products.ts` |
| FusionExport: works with any chart library, on your own servers, on a schedule, with SDKs and a command line tool | fusioncharts.com, FusionExport | `products.ts` |
| FusionLens: the three labels, the working, what it refuses to answer, and that it runs in the browser | The public page Lens had before. The two pictures show the product itself, with sample data | `products.ts` |

The grid on the FusionGrid page draws the medal table of the packed bubble demo. Its sources are with that demo's data, in `docs/real-world-data/`.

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
| Sales, support and general email addresses | fusioncharts.com, Contact | `links.ts` |
| Support portal | fusioncharts.com, Contact and Support | `links.ts` |
| Product Update Center: an account and downloads, with the email used to buy | The front page of puc.fusioncharts.com | `company.ts`, `enterprise.ts` |

## The free trial

| Claim | Source | Copy |
| --- | --- | --- |
| 14 days, every chart and map, no credit card | The old trial page, whose form asks for no card, and the license terms | `trial.ts` |
| Help with setting up at no cost | The old trial page: free onboarding assistance | `trial.ts` |
| Ryan Jeffords of Dell on our support | The old trial page | `trial.ts` |
| Output of the six largest economies in 2025 | World Bank, https://data.worldbank.org/indicator/NY.GDP.MKTP.CD, updated 16 December 2026. The same order in the IMF's figures | `trial.ts` |

## Figures the AI Builder knows

Each has its page here and in `src/lib/ask/known.ts`. The counts of Starlink customers are the latest each source had, so their dates differ.

| Figure | Source |
| --- | --- |
| Spending on AI to 2030 | Gartner, document 8479345 |
| Electricity use of data centers to 2035 | IEA, CC BY 4.0, 16 April 2026: https://www.iea.org/data-and-statistics/charts/electricity-consumption-by-data-centres-2020-2035 |
| Output of the G20 countries in 2025 | World Bank, https://data.worldbank.org/indicator/NY.GDP.MKTP.CD, updated 16 December 2026 |
| Starlink in all, 13.6 million | SpaceX, third quarter of 2026: https://indiantelevision.com/iworld/starlink-reaches-13-6-million-customers-as-satellite-broadband-expands/ |
| United States | FCC, November 2025: https://docs.fcc.gov/public/attachments/DA-26-471A1.pdf |
| Brazil | Anatel, October 2026: https://teletime.com.br/02/12/2026/banda-larga-outubro-claro-starlink/ |
| Australia | ACCC, June 2026: https://ts2.tech/en/australias-accc-says-starlink-reached-789000-broadband-services/ |
| Canada | July 2025: https://driveteslacanada.ca/news/starlink-subscriber-count-in-canada-tops-500000/ |
| United Kingdom | Ofcom, 2026: https://newspaceeconomy.ca/2026/12/06/what-does-connected-nations-2026-reveal-about-satellite-broadband-in-the-uk/ |
| Chile | Subtel, September 2026: https://www.subtel.gob.cl/wp-content/uploads/2026/12/1_SERIES_CONEXIONES_INTERNET_FIJA_SEP26_091126.xlsx |
| Colombia | MinTIC, June 2026: https://ipuntotv.com/Notas%202/N_14184.html |
| Nigeria | NCC, third quarter of 2026: https://ncc.gov.ng/internet-service-operator-data |
| Costa Rica | Sutel, 2025: https://www.elfinancierocr.com/tecnologia/quien-es-quien-en-internet-fijo-para-las-viviendas/AOV6ZA2GXJGGXITHBMBAQDJUFU/story/ |
| Kenya | Communications Authority, September 2026: https://www.ca.go.ke/sites/default/files/2026-12/Sector%20Statistics%20Report%20Q1%20FY%202026-2027%20Designed.pdf |
| Paraguay | Conatel, July 2026: https://www.ultimahora.com/conatel-autoriza-aumentar-velocidades-de-internet-satelital-de-starlink |
| Botswana | March 2026: https://www.bwtechzone.com/2026/12/starlink-has-more-than-doubled-its.html |
| Ghana | NCA, September 2025: https://nca.org.gh/wp-content/uploads/2026/01/Q3-2025-Statistical-Bulletin.pdf |
| Norway | End of 2025, homes only: https://dinside.dagbladet.no/data/eksploderer-i-norge-utenfor-norsk-kontroll/85344209 |
| Sri Lanka | June 2026: https://www.dailymirror.lk/business-news/Sri-Lankas-data-appetite-surges-29-in-2Q-as-satellite-broadband-gains-momentum/273-348820 |
| Georgia | ComCom, June 2026: https://comcom.ge/en/yvela-siaxle/working-meeting-between-comcom-and-spacex.page |
| Rwanda | RURA, March 2026: https://www.rura.rw/fileadmin/user_upload/RURA/Documents/Sectors/ICT/Statistics/Quarterly_publication/ICT_Sector_Statistics_Report_as_of_the_First_Quarter_2026.pdf |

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

## AI pages, to check on launch day

The MCP server and the skills are described as they are planned, in `src/lib/website/ai-tools.ts`. The pages go live together with them.

- `https://mcp.fusioncharts.com/mcp` answers, and each setup sample connects.
- `github.com/fusioncharts/skills` is public, and both install commands work.
- The names of the tools and skills match what shipped.
- Every tool only reads.
- `check_chart` works on a chart without its values.

The AI Builder is live. It runs in the browser without a language model, and sends nothing that a visitor types or pastes.
