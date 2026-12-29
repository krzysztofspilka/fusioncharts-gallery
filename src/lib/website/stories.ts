import { ROUTES } from "@/lib/routes";
import { TRIAL } from "@/lib/website/links";
import type { Part, Point, WebsitePage } from "@/lib/website/types";

/**
 * The customer stories, at /customers/<slug>. They were first published on fusioncharts.com. The facts and the quotes
 * come from there, the quotes word for word. Most stories are some years old, so a number that has moved on since is
 * told as it was when the story was written.
 *
 * `story-pages.ts` lists the pages for search and the sitemap, and needs a line for each story here.
 */
interface Quote {
  text: string;
  name: string;
  from: string;
}

interface Story {
  slug: string;
  company: string;
  /** What they built, in one line, for the Customers page. */
  built: string;
  description: string;
  hero: Pick<WebsitePage["hero"], "heading" | "line" | "shape">;
  /** What the company makes, then what it was looking for, then what it did with FusionCharts. */
  makes: readonly string[];
  needed: readonly string[];
  did?: readonly string[];
  /** The charts it uses, when the story tells what each one is for. */
  charts?: readonly Point[];
  /** One said about the need, and one about the result. A story may have only the second. */
  quotes: readonly [Quote, Quote] | readonly [Quote];
}

export const STORIES: readonly Story[] = [
  {
    slug: "paessler",
    company: "Paessler",
    built: "Live charts of a network, for the people who keep it running.",
    description: "How Paessler gave PRTG Network Monitor a clear new interface with FusionCharts, with live charts that show a network problem as it happens.",
    hero: { heading: "How Paessler shows a network live", line: "Charts that make a problem easy to see, as it happens.", shape: "sound" },
    makes: ["Paessler makes PRTG Network Monitor. It checks that every part of a network is up, and measures the traffic.", "When this story was written, 150,000 people used it."],
    needed: ["PRTG warns people when something goes wrong, so its live data has to be clear at a glance. It also keeps results over a long time, which helps a team plan. Both needed charts."],
    did: [
      "After a few months of looking, the team tried FusionCharts and found all it needed. They added it to PRTG's web interface themselves, with the help guides.",
      "The people who use PRTG took to the new interface. It also makes a good first impression, which matters for a product people try before they buy.",
    ],
    quotes: [
      { text: "Our software delivers real time monitoring data for alerting and controlling. So it's very important to offer the data in a clean and easily understandable way.", name: "Dirk Paessler", from: "CEO of Paessler" },
      { text: "FusionCharts helped us quickly create a shiny, all-new user interface for our monitoring software.", name: "Dirk Paessler", from: "CEO of Paessler" },
    ],
  },
  {
    slug: "spider-strategies",
    company: "Spider Strategies",
    built: "Scorecards that help large organizations follow their strategy.",
    description: "How Spider Strategies puts an organization's key numbers in dashboards and scorecards, and why its team chose FusionCharts to draw them.",
    hero: { heading: "How Spider Strategies keeps a plan in view", line: "Dashboards and scorecards for large organizations.", shape: "stairs" },
    makes: ["Spider Strategies makes web tools that help organizations find problems and fix them.", "When this story was written, its customers included Starbucks Canada and the US Army."],
    needed: ["A large organization sets its goals, then needs to know if it is on track. Spider Strategies shows the key numbers in dashboards and scorecards, as they change."],
    did: [
      "The team spent several days comparing charting components before it chose FusionCharts. The looks convinced them first, and the price settled it.",
      "FusionCharts now draws the performance data in their web app. In sales presentations, its opening animations always go over well.",
    ],
    quotes: [
      { text: "Visualizing data in the software is absolutely critical, and charting is at the core of this requirement.", name: "Scott O'Reilly", from: "Software Architect at Spider Strategies" },
      { text: "The initial animations always go over well during sales presentations.", name: "Scott O'Reilly", from: "Software Architect at Spider Strategies" },
    ],
  },
  {
    slug: "sinequa",
    company: "Sinequa",
    built: "Dashboards over enterprise search, fed by 120 connectors.",
    description: "How Sinequa turns the results of enterprise search into dashboards people can act on. Click a chart, and it runs the next search for you.",
    hero: { heading: "How Sinequa turns search into dashboards", line: "Click a chart, and it runs the next search for you.", shape: "orbit" },
    makes: ["Sinequa makes a search platform for some of the world's largest companies. It searches data of every kind, from email to databases."],
    needed: [
      "Sinequa wanted dashboards for data that doesn't come in neat rows, such as documents. That data arrives in very large amounts, through 120 connectors.",
      "The charts had to work in every browser and on every device. They also had to let people filter the data, and drill down into it.",
    ],
    did: ["Of the products Sinequa reviewed, FusionCharts had the most complete offer. Ready demos and quick support helped, and so did the list of its customers."],
    charts: [
      { title: "Charts that listen", text: "In a call center, Sinequa turns each call into text and finds out how the customer felt. The team uses the charts to improve its training." },
      { title: "Charts that filter", text: "Every part of a graphic is clickable. A click narrows down a large set of data." },
      { title: "Charts that search", text: "People move through the results by clicking. Each click runs a query, with nothing to type." },
    ],
    quotes: [
      { text: "This was particularly challenging because of the 120 indexing connectors that pull in extremely high volumes of data, and the complex data types we handle.", name: "Luc Manigot", from: "COO of Sinequa" },
      { text: "Sinequa provides Extended BI capabilities on any kind of unstructured data, thanks to FusionCharts.", name: "Luc Manigot", from: "COO of Sinequa" },
    ],
  },
  {
    slug: "sysaid",
    company: "SysAid",
    built: "A live view of IT for the managers who run it.",
    description: "How SysAid gives IT managers one live dashboard of everything they look after, with FusionCharts gauges that change in real time.",
    hero: { heading: "How SysAid shows managers the state of IT", line: "One dashboard, always up to date.", shape: "rope" },
    makes: ["SysAid makes software for IT help desks and customer service teams.", "When this story was written, over 50,000 organizations used it."],
    needed: ["IT managers want to see how everything is doing in one place. SysAid gives them a dashboard that changes in real time. What they need to see changes quickly too, so the charts had to be flexible."],
    did: [
      "A quick search brought up many charting products. FusionCharts stood out because it was easy to test and to understand. It also had a license for software makers.",
      "The dashboard uses FusionCharts and its live gauges. The team found them very simple to add.",
    ],
    quotes: [
      { text: "The flexibility of the charts is a must on our side as our needs are dynamic and rapidly change.", name: "Oded Moshe", from: "Director of Product Management at SysAid" },
      { text: "Our users responded well when we upgraded to the new version where the look and feel have improved, and they were happy.", name: "Oded Moshe", from: "Director of Product Management at SysAid" },
    ],
  },
  {
    slug: "bankers-lab",
    company: "BankersLab",
    built: "Games that teach bankers how lending works.",
    description: "How BankersLab teaches banking with games that run on FusionCharts. Players set a forecast by dragging a point on a chart.",
    hero: { heading: "How BankersLab teaches banking with games", line: "Players set a forecast by dragging a point on a chart.", shape: "columns" },
    makes: ["BankersLab trains people who work in banks. Its Labs products are games in which teams run a virtual bank and compete with each other.", "Players learn to manage loans such as mortgages. They make a decision, and see right away what it does to their customers."],
    needed: [
      "The charts had to do more than show numbers. BankersLab wanted players to act on the chart itself, and set a forecast for unemployment by dragging its points.",
      "All of it had to work the same way on a computer and on a phone.",
    ],
    did: ["BankersLab reviewed almost every charting library it could find. FusionCharts scored highest for what its charts can do, and they looked good on every device."],
    charts: [
      { title: "Line charts", text: "They follow results over time. The dotted part is a forecast, and players drag its points." },
      { title: "Heat maps", text: "They sort results into groups, and give each group a color of its own." },
      { title: "Marimekko charts", text: "They are rare in this field. BankersLab chose one for the insight it gives at once." },
    ],
    quotes: [
      { text: "A rich dashboard is the most important element of the user experience.", name: "Michelle Katics", from: "CEO of BankersLab" },
      { text: "FusionCharts provides us not just visualization, but new ways to consider visualization.", name: "Kurt Gingher", from: "CTO of BankersLab" },
    ],
  },
  {
    slug: "practo",
    company: "Practo",
    built: "Analytics for clinics, from treatments to costs.",
    description: "How Practo helps clinics in India compare their treatments and understand their costs, with analytics drawn by FusionCharts.",
    hero: { heading: "How Practo helps clinics read their numbers", line: "Analytics for people whose day is full of patients.", shape: "bloom" },
    makes: ["Practo helps clinics in India run their day. Appointments and patient records are in one place, next to the clinic's finances.", "When this story was written, over 500 doctors used it."],
    needed: ["A clinic wants to know how it is doing. Practo's analytics compare what different treatments bring in, and show where the money goes."],
    did: [
      "The team took two weeks to choose. They read what other developers had written, and built sample charts with different libraries.",
      "FusionCharts takes its data as JSON, so it was very easy to add. Clinics liked how the charts present their data.",
    ],
    quotes: [
      { text: "I feel that the documentation is the best among all libraries or frameworks that we have ever used.", name: "Shashank ND", from: "Co-founder and CEO of Practo" },
    ],
  },
  {
    slug: "clicktale",
    company: "ClickTale",
    built: "Reports on what visitors do, from thousands of visits.",
    description: "How ClickTale turns thousands of website visits into reports that a business can use, with FusionCharts graphs and maps.",
    hero: { heading: "How ClickTale explains what visitors do", line: "Thousands of visits, added up into graphs and maps.", shape: "weave" },
    makes: ["ClickTale shows online businesses how people use their websites. It records whole visits, down to each click, so a business can make its site easier to use.", "When this story was written, over 35,000 businesses relied on it."],
    needed: ["ClickTale adds up thousands of visits into reports, and many of them need a chart. The team wanted a ready-made charting component, so its developers could work on their own product."],
    did: [
      "After several weeks of looking, ClickTale chose FusionCharts. It had many kinds of charts, and they worked with code in the browser and on the server. The license left room to grow.",
      "The team built its graphs and maps from the documentation and the samples, and needed no support at all.",
    ],
    quotes: [
      { text: "Being an analytics suite, we need to generate a lot of reports, many of which require charts.", name: "Arik Yavilevich", from: "CTO of ClickTale" },
      { text: "FusionCharts took care of all our charting needs, allowing us to focus all our attention on our actual product.", name: "Arik Yavilevich", from: "CTO of ClickTale" },
    ],
  },
  {
    slug: "solarworld",
    company: "SolarWorld",
    built: "A portal that shows owners what their solar panels produce.",
    description: "How SolarWorld shows the owners of its solar panels the power they produce, by the hour or by the year, with FusionCharts.",
    hero: { heading: "How SolarWorld shows owners their solar power", line: "By the hour or by the year, on a computer or a phone.", shape: "ring" },
    makes: ["SolarWorld makes solar panels, and the power systems built around them. Its Suntrol system records what the panels produce. The Suntrol Portal shows it to their owners."],
    needed: ["Owners look at their power by the hour or by the year. SolarWorld wanted charts that let them click from one to the other. Many owners use a phone or a tablet, so the charts had to work there too."],
    did: ["The team put ten weeks of work into the choice. FusionCharts was fairly easy to add, and its charts for phones needed no extra code.", "Owners liked the new charts from the first day, and the team has recommended FusionCharts to others."],
    quotes: [{ text: "We have been using FusionCharts for 6 months now and it has helped us a lot.", name: "Carsten Hellweg", from: "Systems Engineer at SolarWorld" }],
  },
  {
    slug: "giveindia",
    company: "GiveIndia",
    built: "A map that shows donors where their money went.",
    description: "How GiveIndia shows donors where their money went, with a map and a pie chart from FusionCharts in place of a table.",
    hero: { heading: "How GiveIndia shows donors where money goes", line: "A map and a pie chart, where there used to be a table.", shape: "globe" },
    makes: ["GiveIndia raises money from donors in India and abroad, and passes it on to organizations it has checked with care. Each donor gets a report on how their gifts were used."],
    needed: ["Many donors had given to different causes, in different states. Their reports were tables, and hard to take in. GiveIndia wanted something clearer that people would also like to share."],
    did: ["GiveIndia had seen FusionCharts on another website, and liked how it looked. Donors now have a section called My impact."],
    charts: [
      { title: "A map of India", text: "It shows where a donor has given. Point at a place to see the amount, and the organization it went to." },
      { title: "A pie chart", text: "It shows how the gifts divide between causes." },
    ],
    quotes: [{ text: "Neat, clean, colorful layout, data would also show up when we moved the cursor over the charts. We realized it was just the thing we were looking for and went ahead with it.", name: "Dhaval Udani", from: "CEO of GiveIndia" }],
  },
  {
    slug: "wufoo",
    company: "Wufoo",
    built: "Reports that turn the answers in a form into charts.",
    description: "How Wufoo turns the answers people collect with web forms into charts they design themselves, drawn by FusionCharts.",
    hero: { heading: "How Wufoo turns answers into charts", line: "Build a form, collect the answers and see what they say.", shape: "book" },
    makes: ["Wufoo lets people build web forms without writing code. It collects the answers, and turns them into reports."],
    needed: ["In Wufoo's report builder, people choose what to show and design each chart. The team needed charts that work fast, with many kinds to choose from."],
    did: [
      "The team tried charting tools for six months before it chose FusionCharts. It fit easily into the technologies they already used.",
      "People who use Wufoo noticed the speed. They could also print a single chart, which was new.",
    ],
    quotes: [
      { text: "We use charting in our reporting features to help users visualize the data that they've collected through our forms.", name: "Kevin Hale", from: "Co-founder of Infinity Box, the makers of Wufoo" },
      { text: "We are amazed at the fact that we could generate beautiful graphs and visualizations without having to fight the system.", name: "Kevin Hale", from: "Co-founder of Infinity Box, the makers of Wufoo" },
    ],
  },
  {
    slug: "avangate",
    company: "Avangate",
    built: "Sales reports for companies that sell software online.",
    description: "How Avangate helps software companies understand their sales, with FusionCharts reports built right into its platform.",
    hero: { heading: "How Avangate shows its clients what sells", line: "Sales reports for companies that sell software online.", shape: "columns" },
    makes: ["Avangate helps software companies sell their products online. Its platform has a store, and tools to manage the partners who sell for them."],
    needed: ["Avangate wanted its clients to understand their sales and earn more, so it built reports into the platform. Clients can see their data in different ways, and export it for their own presentations."],
    did: [
      "Good looks were first on Avangate's list. After a week of searching, the team chose FusionCharts for its looks and its interactivity.",
      "The documentation answered 95% of their questions, and they found the rest in the forum. Clients were pleased with the way the charts show their reports.",
    ],
    quotes: [
      { text: "Since we help companies sell their products, it was imperative that we build a reporting module to help our clients analyze their sales data and understand how to increase their revenues.", name: "Ciprian Lupeanu", from: "Development Team Leader at Avangate" },
      { text: "FusionCharts is a remarkable product as it makes our reports stunning and easy to understand.", name: "Laurentiu Ghenciu", from: "VP, Global Sales and Marketing at Avangate" },
    ],
  },
  {
    slug: "deskaway",
    company: "DeskAway",
    built: "Gantt charts for teams that work together online.",
    description: "How DeskAway shows a team where its project stands, with an interactive Gantt chart from FusionCharts that brought its data to life.",
    hero: { heading: "How DeskAway shows where a project stands", line: "Gantt charts for teams that work together online.", shape: "stairs" },
    makes: ["DeskAway is a web tool for teams who work together from anywhere. It helps them avoid lost files, and keeps it clear who does what.", "Synage, a startup in Mumbai, built it. When this story was written, it had customers in 40 countries."],
    needed: ["Teams wanted to see how their projects were shaping up. For that, DeskAway needed an interactive Gantt chart."],
    did: [
      "The developers had heard about FusionCharts from other people. They checked that it worked with their software, then built it into their reports.",
      "The documentation was easy to follow, and the support team answered promptly.",
    ],
    quotes: [
      { text: "Our charting requirement was centered around the Gantt chart, as we wanted to portray project information in the most effective manner.", name: "Sahil Parikh", from: "Founder of Synage, the makers of DeskAway" },
      { text: "FusionCharts is like Disney and Pixar for our app. It brought our data to life.", name: "Sahil Parikh", from: "Founder of Synage, the makers of DeskAway" },
    ],
  },
  {
    slug: "opteq",
    company: "Opteq",
    built: "Live dashboards of the traffic on a network.",
    description: "How Opteq shows the traffic on a network as it changes, with live charts and gauges from FusionCharts on one dashboard.",
    hero: { heading: "How Opteq makes network traffic visible", line: "Live dashboards for the people who manage a network.", shape: "weave" },
    makes: ["Opteq makes tools that show what moves through a network, and help keep it secure. Its main product, Opteq iQ, brings them together in one system."],
    needed: ["When someone changes a setting on a network, they need to see the effect at once. Opteq wanted live dashboards that were easy to add to its own system, which is written in PHP."],
    did: [
      "Opteq tested many of the most highly rated products, and chose FusionWidgets, the live charts and gauges of the FusionCharts suite.",
      "Good examples and help files made it very easy to add, and the support team was quick. Opteq counts the result among its strengths.",
    ],
    quotes: [
      { text: "Charting contributes to the ease of use and the visibility of data that the software is monitoring and managing.", name: "Paul Blakey", from: "CEO of Opteq" },
      { text: "We have been using FusionWidgets in our product for more than 3 years and highly recommend it to any developer who needs powerful and meaningful real-time graphics to enhance their product offerings.", name: "Paul Blakey", from: "CEO of Opteq" },
    ],
  },
  {
    slug: "its-tertiary-software",
    company: "ITS Tertiary Software",
    built: "Dashboards that show universities the service they get.",
    description: "How ITS Tertiary Software shows universities in Africa the service they are getting, on dashboards drawn with FusionCharts.",
    hero: { heading: "How ITS shows universities the work it does", line: "One dashboard for its own team, and one for its clients.", shape: "book" },
    makes: ["ITS Tertiary Software makes the software that universities in Africa run on, from student records to payroll."],
    needed: ["ITS built two dashboards. One shows its managers how the business is meeting its goals. The other shows clients the service they are getting.", "Both needed more than everyday charts. They use Gantt charts and gauges too."],
    did: [
      "With FusionCharts, the developers could put a dashboard together whenever one was needed. They worked from the documentation and the forum, where answers came quickly.",
      "Clients can now check for themselves that ITS did what it agreed to do.",
    ],
    quotes: [
      { text: "The dashboard contains charts, so the clients immediately get an idea of what we have done for them.", name: "Vaughn Dumas", from: "Service Excellence Coordinator at ITS Tertiary Software" },
      { text: "I'd recommend FusionCharts to anyone who would like to get a charting project up and running. It is a great product backed by excellent support.", name: "Vaughn Dumas", from: "Service Excellence Coordinator at ITS Tertiary Software" },
    ],
  },
  {
    slug: "rhinocarhire",
    company: "RhinoCarHire.com",
    built: "Travel guides with charts of what a rental car costs.",
    description: "How RhinoCarHire.com helps travelers follow the price of a rental car, with FusionCharts charts in its travel guides.",
    hero: { heading: "How RhinoCarHire helps travelers compare prices", line: "Charts inside thousands of travel guides.", shape: "globe" },
    makes: ["RhinoCarHire.com is a website where travelers rent cars. When this story was written, it covered more than 20,000 places on four continents."],
    needed: ["The site also has 6,000 pages of travel guides. Charts in many of them help travelers follow prices, and compare one type of car with another. They had to work with Kentico, the system that runs the site."],
    did: [
      "The team chose FusionCharts for its looks and its smooth animation. Building a chart was straightforward, and so was changing it.",
      "The code samples and documentation covered all they needed. Customers liked the charts, and so did partners.",
    ],
    quotes: [
      { text: "We have added charts to many of these travel guides to help customers review car hire statistics and analyze pricing trends.", name: "Phil Partridge", from: "Marketing Manager at RhinoCarHire.com" },
      { text: "We found that code samples and documentation are very well done and complete.", name: "Phil Partridge", from: "Marketing Manager at RhinoCarHire.com" },
    ],
  },
  {
    slug: "enterprise-software-solutions",
    company: "Enterprise Software Solutions",
    built: "Charts and maps for reports that hold a lot of data.",
    description: "How Enterprise Software Solutions makes large reports easier to understand, with charts and maps from FusionCharts.",
    hero: { heading: "How BI Companion makes big reports readable", line: "Charts and maps for reports that hold a lot of data.", shape: "knot" },
    makes: ["Enterprise Software Solutions makes BI Companion. It lets people build reports over large amounts of data by dragging and dropping, with no technical skills."],
    needed: ["Some of those reports hold so much data that they are hard to take in. Charts and maps help people analyze them."],
    did: [
      "The team compared several products, and found that FusionCharts had the most mature product line. The number of its maps and their quality helped them decide.",
      "BI Companion now uses FusionCharts and FusionMaps throughout. Adding them was straightforward, and the FusionCharts developers were eager to help.",
    ],
    quotes: [
      { text: "Visualizing this data using charts and maps helps the end user with his/her analysis.", name: "Ivan Ivanov", from: "Project Manager at Enterprise Software Solutions" },
      { text: "FusionCharts is a nice and easy-to-integrate product with a professional look and feel.", name: "Ivan Ivanov", from: "Project Manager at Enterprise Software Solutions" },
    ],
  },
  {
    slug: "intelestream",
    company: "Intelestream",
    built: "Charts in the reports of a CRM for smaller companies.",
    description: "How Intelestream made the reports in intelecrm, its CRM for smaller companies, easier to understand with FusionCharts.",
    hero: { heading: "How Intelestream adds charts to its CRM", line: "Reports that are easier to read are worth more.", shape: "orbit" },
    makes: ["Intelestream builds business software on open source. One of its products, intelecrm, helps small and mid-sized companies look after their customers."],
    needed: ["intelecrm has a reporting module called ireports. Intelestream added charts to it, so people can understand their data more easily."],
    quotes: [
      { text: "Incorporating charts in this module increases the value of the reporting module by representing data in a visually appealing way that is easy to use and understand by the end user.", name: "Laura Engel", from: "Intelestream" },
      { text: "FusionCharts has allowed us to enhance intelecrm by providing a sophisticated and high quality reporting and charting engine that will ultimately increase the return on investment for our customers.", name: "Laura Engel", from: "Intelestream" },
    ],
  },
];

export const storyHref = (slug: string): string => `${ROUTES.customers}/${slug}`;

function storyPage({ slug, company, description, hero, makes, needed, did, charts, quotes }: Story): WebsitePage {
  const result = quotes.at(-1)!;
  const parts: Part[] = [
    { kind: "text", id: "company", heading: "What they make", paragraphs: makes },
    { kind: "text", id: "need", heading: "What they needed", paragraphs: needed },
  ];
  if (quotes.length > 1) parts.push({ kind: "quote", id: "why", ...quotes[0] });
  if (did) parts.push({ kind: "text", id: "result", heading: "What they did with FusionCharts", paragraphs: did });
  if (charts) parts.push({ kind: "points", id: "charts", heading: "What the charts do", items: charts });
  parts.push({ kind: "quote", id: "words", ...result });
  return {
    path: storyHref(slug),
    title: company,
    description,
    hero: { ...hero, actions: [TRIAL, { label: "See all customers", href: ROUTES.customers }] },
    parts,
    closing: { heading: { first: "Your story", second: "can start today" }, line: "Try FusionCharts free for 14 days.", action: TRIAL },
  };
}

export const STORY_WEBSITE: readonly WebsitePage[] = STORIES.map(storyPage);
