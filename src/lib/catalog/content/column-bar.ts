import type { ChartContent } from "@/lib/catalog/types";

export const columnBarContent: Record<string, ChartContent> = {
  "column-chart": {
    description:
      "A column chart draws one upright bar for each thing you compare, and the taller the bar, the bigger the number. You read it by looking along the tops: which one stands out, and by how much. This one puts the highest peak of each continent side by side. Everest is nearly 1,900 m taller than Aconcagua, the next in line, while the last two peaks are only 8 m apart. Keep it to about a dozen columns. If your names are long or the list is really a ranking, turn it into a bar chart. If the categories are dates, a line usually reads better.",
    bestFor: {
      intro: "It answers the most common question in any report: who has more, and is the difference big or small?",
      points: [
        "Retail: units sold in each store last month",
        "Marketing: leads from each channel",
        "HR: people in each department",
        "Manufacturing: defects found on each production line",
        "Support: tickets opened for each product",
      ],
    },
  },
  "bar-chart": {
    description:
      "Turn a column chart on its side and you get a bar chart. The names get all the room they need on the left, and the eye goes down the list the way it reads a page. Sort it, and you have a ranking. Here it shows how long eight mammals sleep. The little brown bat gets almost 20 hours a day and the horse under three, with people in between at eight. Sorting matters more than color or style: an unsorted bar chart makes the reader do the work. For a series of months, stay with upright columns, because people expect time to run from left to right.",
    bestFor: {
      intro: "Reach for it when the reader wants to know who is at the top of the list and who is at the bottom.",
      points: [
        "Sales: your ten largest customers by revenue",
        "Surveys: answers to one question, most common first",
        "Finance: cost centers ranked by spend",
        "Web: pages with the most visits",
        "Procurement: suppliers by number of late deliveries",
      ],
    },
  },
  "multi-series-column": {
    description:
      "Grouped columns put two or more measures next to each other in every category, one color for each. Read it twice: inside a group to see who leads, then across the groups to see whether the gap holds. The example sets the men's and women's world records in the four jumps next to each other. The gap grows with the distance, from 0.35 m in the high jump to 2.55 m in the triple jump. Two or three series work well. With five, the groups turn into a fence, and a line for each series is kinder to the reader.",
    bestFor: {
      intro: "Use it when two or three numbers belong to the same category and the reader should see them side by side.",
      points: [
        "Finance: budget next to actual for each quarter",
        "Retail: this year next to last year, month by month",
        "Sales: new and repeat orders in each region",
        "HR: people hired and people who left, by department",
        "Education: results before and after a course, by subject",
      ],
    },
  },
  "multi-series-bar": {
    description:
      "This is the grouped column chart lying down. Each category gets a small bundle of horizontal bars, so long names fit on one line and nobody has to tilt their head. In the example every lake has two bars, its deepest point and its average depth. Lake Erie stands out: even its deepest point, 64 m, is less than half the average depth of Lake Superior. Keep the bundles to two or three bars, and sort the rows by the bar that matters most. If only the difference between the two bars counts, a dumbbell chart shows it with less ink.",
    bestFor: {
      intro: "It compares two or three numbers for each row when the row names are too long for columns.",
      points: [
        "HR: survey scores by department, this year and last",
        "Retail: sales in each city against the same month a year ago",
        "Projects: planned and actual hours for each team",
        "Education: average grade in each subject for two classes",
        "Logistics: promised and real delivery times by carrier",
      ],
    },
  },
  "stacked-column": {
    description:
      "Stacked columns build each total out of its parts. The full height is the sum, and each colored block is one part's contribution. This example shows Britain's electricity over fifteen years. Coal gave 107.6 TWh in 2010 and nothing at all in 2025, while renewables grew to more than half of the total. The column as a whole got shorter too, which a chart of shares would hide. Only the block at the bottom sits on a flat line, so put the part you care about most there. When readers need to compare the middle blocks precisely, grouped columns are the better pick.",
    bestFor: {
      intro: "Pick it when the total matters and people will ask right away what it is made of.",
      points: [
        "Finance: revenue each quarter, split by product line",
        "Marketing: leads each month, split by channel",
        "Support: open tickets each week, split by priority",
        "Energy: power generated each year, split by source",
        "HR: headcount each year, split by contract type",
      ],
    },
  },
  "stacked-bar": {
    description:
      "A stacked bar lays the total out flat and cuts it into pieces. You compare the full lengths first, then look at how each one is divided. Here every bar is a triathlon format, split into its three legs. The bike leg takes close to four fifths of the distance at every length, and the swim hardly shows. That tells you something about the race, but remember that distance is not effort: another measure would cut the same bars differently. Use this layout when the row names are long. If only the split counts and the totals would distract, use a 100% stacked bar.",
    bestFor: {
      intro: "It shows how big each row is and what fills it, with space for a proper name on every row.",
      points: [
        "Budgeting: spend by type for each department",
        "Sales: open deals by stage for each team",
        "Logistics: shipments by status for each depot",
        "Projects: hours by phase for each client",
        "IT: storage by file type on each server",
      ],
    },
  },
  "stacked-grouped-column": {
    description:
      "Here each category holds more than one column, and each of those columns is a stack. It sounds like a lot, but you read it in two steps: compare the totals inside a group, then look at what changed in the mix. The example has two columns per nation, Tokyo 2020 and Paris 2024, stacked by medal color. Great Britain won 124 medals both times. The total hides the real news, because eight more of them were gold in Paris. Two columns to a group and three parts to a stack are about the limit. Beyond that, split it into two stacked charts.",
    bestFor: {
      intro: "It answers two questions at once: did the total change, and did the mix behind it change too?",
      points: [
        "Sales: new and repeat revenue by region, this year against last",
        "Manufacturing: good and rejected units by line, for each shift",
        "Healthcare: planned and emergency admissions by hospital, for two years",
        "Finance: planned and actual spend by department, each split by cost type",
        "HR: full-time and part-time staff by site, for two years",
      ],
    },
  },
  "multi-series-stacked-bar": {
    description:
      "Every row holds several bars, and every bar is built from parts. Lying flat, it leaves room for names, which is why it suits things with proper names. The rows here are the four Grand Slam tournaments. Each player has a color, and the shade gets darker with each decade. One bar jumps out: Rafael Nadal's 14 titles at Roland-Garros, eight of them in the 2010s. It rewards a reader who stays with it for a minute. For a slide that is up for ten seconds, show only the totals in a grouped bar and keep this one for the report.",
    bestFor: {
      intro: "Use it when each row has two or three groups to compare and each group has its own makeup.",
      points: [
        "Sales: new and renewal revenue by region, one bar per product",
        "Logistics: on-time and late deliveries by warehouse, one bar per carrier",
        "HR: staff by site and contract type, one bar per year",
        "Finance: planned and actual costs by department, split by type",
        "Sport: goals by club and competition, one bar per season",
      ],
    },
  },
  "overlapped-column": {
    description:
      "Overlapped columns put two numbers in the same spot, one in front of the other. The wide pale column is the reference, and the narrow solid one is what really happened. If the solid column sticks out at the top, the goal was beaten. You see it without reading a number. All four countries here beat their 2020 target for renewable energy. Sweden did it by 11 points, Austria by 2.5. The trick only works for numbers that belong together, such as a target and its result. For two unrelated measures, use grouped columns, or people will look for a link that isn't there.",
    bestFor: {
      intro: "It shows whether each result reached the number it was meant to reach.",
      points: [
        "Sales: revenue against quota for each rep",
        "Finance: spend against budget each month",
        "Manufacturing: units made against units planned, by plant",
        "Fundraising: money raised against the goal of each campaign",
        "Fitness: steps walked against the daily goal",
      ],
    },
  },
  "overlapped-bar": {
    description:
      "Think of it as a progress bar for each row. The pale band is the goal and the solid bar inside it is the count so far. While the solid bar stays within the band, you are not there yet. Nepal's tigers show how that feels over time. In 2018 the count stood at 235, just short of the goal of 250. By 2022 it was 355. The goal has to come first in the data, because the first series is drawn widest. If the goal is the same in every row, as it is here, a plain bar chart with one line at 250 also does the job.",
    bestFor: {
      intro: "It tells you how far along each row is, and which rows have already passed their goal.",
      points: [
        "Projects: hours used against hours planned, by workstream",
        "Warehousing: space in use against capacity, by site",
        "Sales: closed revenue against forecast, by account manager",
        "Conservation: animals counted against the recovery goal",
        "Hiring: roles filled against roles approved, by team",
      ],
    },
  },
  "column-3d": {
    description:
      "This is a column chart with some depth added. You read it by the height of the front face. The extra side is there for looks. The example shows the ten tallest buildings in the world, and the Burj Khalifa stands 149 m above the runner-up. Look at the other end, though. The last three buildings are within 2 m of each other, and in 3D you can't tell them apart. That is the price of depth. Use it on a title slide or a poster, and switch to flat columns when anyone will compare values that are close.",
    bestFor: {
      intro: "It suits a short list with big differences, in a setting where the look counts as much as the number.",
      points: [
        "Sales: revenue by region on the opening slide of a review",
        "Events: visitors per day on a screen in the lobby",
        "Education: students per program on an open-day poster",
        "Marketing: campaign results in a client presentation",
        "Real estate: homes sold per district in a brochure",
      ],
    },
  },
  "bar-3d": {
    description:
      "A 3D bar chart is a ranking with a bit of weight to it. The names sit on the left, and the depth makes the bars look solid. Follow the front edge of each bar to its value. This one ranks the main mirrors of the largest optical telescopes. Two of them share first place at 11 m, and the last of the eight is still over 8 m across. Differences that small are easy to miss once you add depth, so print the values on the bars or go back to the flat version when the order is close.",
    bestFor: {
      intro: "Choose it for a short ranking that people will look at on a slide rather than study at a desk.",
      points: [
        "Sales: top regions in a yearly presentation",
        "Sport: team standings on a broadcast graphic",
        "Surveys: the most common answers on a report cover",
        "Tourism: most visited museums in a city guide",
        "Finance: largest cost centers in a summary deck",
      ],
    },
  },
  "multi-series-column-3d": {
    description:
      "Grouped columns with depth, for when the chart goes on a slide. Each group holds one column per series, and the front faces carry the values. The example counts solar eclipses over five half-centuries. In every one of them there are more annular eclipses, where a ring of sunlight stays visible, than total ones. In the last century it was close, 37 against 36 in its first half, and depth tends to blur a difference like that. Flat grouped columns take the same data, so you can switch between the two by changing only the chart type. Do that whenever exact values matter.",
    bestFor: {
      intro: "It sets two or three series next to each other for an audience that sees the slide once.",
      points: [
        "Finance: budget and actual by quarter in a board pack",
        "Retail: this season against last in a kickoff deck",
        "Marketing: spend and leads by channel in a client review",
        "Sales: results by region for two product families",
        "Tourism: arrivals by season for two years",
      ],
    },
  },
  "multi-series-bar-3d": {
    description:
      "Two or three solid-looking bars for every row, with the names written out in full. The example compares five famous mountains by height and by prominence, which is how far a peak rises above the pass that links it to higher ground. K2 is the surprise. It is the second-highest mountain on Earth, yet its prominence is less than half its height, because it is joined to other high peaks. Gaps that wide survive the third dimension. Small ones don't, so keep this chart for clear stories and use flat grouped bars for close numbers.",
    bestFor: {
      intro: "Use it to present two measures per row when the names are long and the differences are wide.",
      points: [
        "HR: survey scores by department for two years, in a briefing",
        "Retail: store sales by city, this year and last",
        "Education: results by subject for two year groups",
        "Projects: planned and actual hours by team, for a steering meeting",
        "Tourism: summer and winter visitors by resort",
      ],
    },
  },
  "stacked-column-3d": {
    description:
      "Blocks piled up to a total, drawn with depth. You read the full height for the sum and each color for its part. The four columns here are sets of adult teeth. A pig has 44, a cat only 30, and most of that difference sits in the molars at the top. All four species have exactly four canines, and it takes a second look to see that, because the blocks start at different heights. Stacks are hard to compare in the middle, and depth makes it harder. Keep the parts few, and use the flat version when someone will measure the blocks.",
    bestFor: {
      intro: "It presents a few totals and their parts when the picture has to carry a room.",
      points: [
        "Finance: revenue by product line over a few quarters",
        "Energy: power by source over a few years",
        "Marketing: leads by channel in a quarterly review",
        "Support: tickets by priority in a team briefing",
        "Logistics: parcels by size class for each depot",
      ],
    },
  },
  "stacked-bar-3d": {
    description:
      "Horizontal totals, cut into parts and given some depth. The example shows how the Apollo crews spent their time on the Moon. Every row is one landing, split into moonwalks and hours inside the lander. On Apollo 11 the walk lasted 2.5 hours. By Apollo 17 it was 22.1 hours, almost nine times as long, spread over a stay of 75. Because the first part starts at the same line in every row, you can still compare it well in 3D. The second part you can only estimate. If that one matters, put it first or switch to flat bars.",
    bestFor: {
      intro: "Good for showing how a few totals split in two or three, with full names beside them.",
      points: [
        "Budgeting: spend by type for each department, in a deck",
        "Sales: deals by stage for each team in a summary",
        "Projects: finished and remaining work by workstream",
        "Logistics: delivered and open shipments by depot",
        "Education: classroom and home study hours by course",
      ],
    },
  },
  "pareto": {
    description:
      "A Pareto chart helps you decide what to fix first. It sorts the causes from largest to smallest and adds a line that keeps a running total up to 100%. Follow the line to the point where it goes flat. Everything to the left of that point deserves your time, and the rest can wait. The example uses the salt in seawater: chloride and sodium alone make up 86% of it. In a factory those would be your two defects to work on this month. If your columns are all about the same height, no few causes stand out. A sorted bar chart says so more plainly.",
    bestFor: {
      intro: "It answers what every improvement meeting is about: which few causes make most of the trouble?",
      points: [
        "Quality: defects by type, before you plan the next fix",
        "Support: tickets by root cause",
        "Maintenance: hours of downtime by machine",
        "Finance: revenue by customer, to see how much rests on a few",
        "Software: errors by module after a release",
      ],
    },
  },
  "pareto-3d": {
    description:
      "The same idea as the flat Pareto chart, with columns that have depth. The causes stand in order of size, and the line adds them up. Here the causes are the elements in your body. Oxygen and carbon already reach 83.5%, and after nitrogen the line barely climbs, because the other seven add less than 4% together. That shape is what you look for: a steep start and a long flat tail. The depth makes the line harder to match with the columns. Take the flat version if people will read percentages from it.",
    bestFor: {
      intro: "It presents the few causes that matter most to people who were not in the analysis.",
      points: [
        "Quality: defect types in a management review",
        "Operations: reasons for downtime in a plant report",
        "Sales: revenue by customer on a board slide",
        "Support: causes of complaints in a quarterly update",
        "Safety: types of incidents in a site briefing",
      ],
    },
  },
  "log-column": {
    description:
      "A logarithmic column chart squeezes a huge range of values into one picture. Every main gridline is ten times the one below it, so a step up means \"ten times more\", not \"a bit more\". It lets this example show a day on Jupiter, 0.41 Earth days, beside a year on Neptune, 60,190 Earth days. On a normal axis the days would vanish. It also reveals an odd one: on Mercury the day lasts longer than the year. Write \"log scale\" on the axis, because most readers compare the heights as they are. When your values sit within a factor of ten, a normal column chart is more honest.",
    bestFor: {
      intro: "It keeps tiny and huge values readable on the same chart.",
      points: [
        "IT: requests per service, from a handful to millions",
        "Science: concentrations that change by powers of ten",
        "Finance: revenue of business units, from the smallest to the largest",
        "Public health: cases per region, from villages to large cities",
        "Media: views per video, from a hundred to a million",
      ],
    },
  },
  "log-stacked-column": {
    description:
      "This chart stacks parts on an axis where each main gridline is ten times the last. It shows totals that a normal axis could never fit together, such as the 15 brightest stars and more than 3,000 faint ones. Trust the full height of each column, not the parts. The southern sky has more stars in every column here, yet its block on top looks thinner than the northern one below it. That is the log scale at work: the same number of stars takes less room higher up. If the split is your point, use a 100% stacked column instead.",
    bestFor: {
      intro: "It shows totals that differ by factors of ten, with a rough idea of what is in them.",
      points: [
        "Astronomy: stars by brightness, north and south",
        "IT: log entries by severity, split by data center",
        "Finance: revenue by segment for companies of every size",
        "Energy: installed capacity by source, from small to large countries",
        "Public health: cases by age group in regions of all sizes",
      ],
    },
  },
  "inverse-column": {
    description:
      "On this chart the axis runs downward. Zero sits at the top and the columns hang from it, so a short column is a good result. That suits anything where less is better. The example shows world records for solving puzzles against the clock. The Skewb, on the left, is done in 0.73 seconds, while the standard cube takes 5.62 seconds with one hand. The average of five solves always hangs lower than the single best, as you would expect. Say in the axis title that lower is better. If people see the chart only for a moment, sorted bars on a normal axis are safer.",
    bestFor: {
      intro: "It ranks results where the smallest number wins.",
      points: [
        "Support: time to first reply by team",
        "Sport: finishing times or league positions",
        "Search: the position of your pages in the results",
        "Quality: defects per thousand units by plant",
        "IT: response time by service",
      ],
    },
  },
  "negative-columns": {
    description:
      "These columns start at zero and go either way: up for a plus, down for a minus. The direction is the first thing you see, and the color repeats it. Qiqihar, a city in north-east China, shows it well. From November to March its monthly average stays below freezing. Between January and July it climbs by almost 42 degrees. Always keep zero on the axis, or the columns lose their meaning. When you have many periods, such as daily profit over a year, an area around zero reads more calmly than hundreds of columns.",
    bestFor: {
      intro: "It answers two things together: did it go up or down, and by how much?",
      points: [
        "Finance: profit or loss each quarter",
        "Budgeting: over or under plan by department",
        "Sales: growth against last year by region",
        "Treasury: money in minus money out, by month",
        "Weather: monthly temperature around freezing point",
      ],
    },
  },
  "population-pyramid": {
    description:
      "A population pyramid shows how old a group of people is, with one side for men and one for women. Each row is an age band, and the youngest are at the top here. Look at the overall shape first. Many children mean a young population, and a bulge in the middle means many people of working age. Iceland has that bulge, and its largest band is 30 to 39. Then compare the two sides. Men outnumber women in every band up to 59, and after that it turns around. For the age mix of a single group, a histogram is all you need.",
    bestFor: {
      intro: "It answers who is in this population, by age and by sex, in one look.",
      points: [
        "HR: the age of your workforce, men and women",
        "Healthcare: patients by age band and sex",
        "City planning: who will need schools and who will need care",
        "Insurance: policyholders by age and gender",
        "Marketing: customers by age, in two regions",
      ],
    },
  },
  "data-labels": {
    description:
      "Data labels print the number on the column itself, so nobody has to guess it from the axis. That changes how people use the chart. The columns still show the order, and the labels answer the follow-up question right away. This one shows five long-distance trails, with the length written in white inside each column. The Continental Divide Trail is 4,989 km, almost five times the Bibbulmun Track in Australia. With labels on, you can often drop the gridlines. With more than about ten columns the numbers start to crowd each other, and then a table next to a clean chart does a better job.",
    bestFor: {
      intro: "Turn labels on when people will quote the exact number and not just the order.",
      points: [
        "Finance: revenue by quarter in a board deck",
        "Sales: headline figures by region in a monthly email",
        "Marketing: campaign results in a printed report",
        "Operations: output by line on a wall screen",
        "Nonprofits: money raised by event in a yearly report",
      ],
    },
  },
  "rotated-labels": {
    description:
      "Long names under a column chart soon run into each other, and this is one way out: slant them. Here twelve moons share one axis, each with its planet in brackets, and every name can still be read. The data is worth a look too. Four of Jupiter's moons are among the six largest, and the top two of all are bigger than the planet Mercury. Slanted text is slower to read, though, so treat it as a fix, not a default. If you are free to choose, turn the chart into horizontal bars and the problem goes away.",
    bestFor: {
      intro: "Use it when you must keep upright columns and the names no longer fit underneath.",
      points: [
        "Sales: revenue by country, with the names in full",
        "Retail: turnover by store address",
        "Education: results by course title",
        "Purchasing: orders by supplier name",
        "Media: viewers by program title",
      ],
    },
  },
  "100-stacked-column": {
    description:
      "Every column here has the same height, 100%, so all you see is the mix. The question changes from \"how much?\" to \"which share?\", and that makes periods of different size easy to compare. The data is the UK's electricity again, the same as in the stacked column demo. This time one message comes through: renewables went from 7% to 52% in fifteen years, while coal went from 28% to nothing. What you can't see is that the country also generated about a quarter less. If the total matters to your reader, show it in the caption or use normal stacked columns.",
    bestFor: {
      intro: "It shows how a mix changes over time when the totals would only distract.",
      points: [
        "Sales: share of revenue by channel, each quarter",
        "Marketing: where your traffic comes from, month by month",
        "Energy: the share of each power source, year by year",
        "HR: office work and remote work over time",
        "IT: browser versions in use, month by month",
      ],
    },
  },
  "100-stacked-bar": {
    description:
      "Each row is stretched to 100% and cut into shares, so rows compare fairly whatever their size. The names have space on the left, which is why survey results so often look like this. Here the rows are gemstones, split by the weight of the elements in them. Diamond is one solid bar of carbon. Ruby, which looks nothing like metal, is 53% aluminum. Compare the parts that touch the left or right edge, since those start from a straight line. The ones in the middle are harder to judge. If it is only one row, a donut or a single sentence will do.",
    bestFor: {
      intro: "It compares what things are made of, row by row, without the size getting in the way.",
      points: [
        "Surveys: the answers to each question, from agree to disagree",
        "HR: answers to the yearly survey by team",
        "Retail: product mix in each store",
        "Finance: cost types in each project",
        "Food: what each product is made of, by weight",
      ],
    },
  },
  "patterned-columns": {
    description:
      "Patterned columns use dots and stripes as well as color. It looks like a small thing until the report comes out of a black-and-white printer, or a reader finds red and green hard to tell apart. About one man in twelve does. The example compares two space missions that measured what the universe is made of. Planck came a year after WMAP's final result, and put dark energy a little lower and dark matter a little higher. You can tell the two missions apart without the colors. Two or three patterns are plenty. With more, the page starts to flicker.",
    bestFor: {
      intro: "Use it whenever color alone should not decide whether someone understands the chart.",
      points: [
        "Government: publications that must meet accessibility rules",
        "Education: worksheets that get printed in black and white",
        "Finance: actual figures in solid color, forecasts in stripes",
        "Research: figures for a journal that prints without color",
        "Reporting: audited and unaudited numbers side by side",
      ],
    },
  },
  "diverging-stacked-bar": {
    description:
      "This chart puts two sides back to back. Votes against go to the left of zero and votes for go to the right, so you see at once which way a row leans. The rows are the state conventions that voted on the US Constitution, in the order they ratified. Three of them, Delaware first, had no vote against. Later it got tight: New York passed it by three votes and Rhode Island by two. The lengths show votes, so big conventions get long bars. When you want to compare opinion rather than numbers, turn each row into percentages first.",
    bestFor: {
      intro: "It answers how strongly each row leans, and to which side.",
      points: [
        "HR: agree and disagree for every survey statement",
        "Product: happy and unhappy ratings by feature",
        "Politics: votes for and against, by region",
        "Marketing: positive and negative comments by campaign",
        "Support: solved and reopened tickets by team",
      ],
    },
  },
  "column-with-target-line": {
    description:
      "Here a column chart gets one extra line, drawn across at the number that counts. Every column then answers a yes or no question: did it reach the line? In this example the line is 100 m and the columns are the tallest known trees of five species. Four of them make it, though the Sitka spruce does so by only 20 cm. The giant sequoia falls 5.1 m short, so it gets a different color. The line carries its own label, and you can leave the legend out. If every column has its own target, one line can't work. Then you need overlapped columns.",
    bestFor: {
      intro: "It shows which of your results cleared one shared bar.",
      points: [
        "Sales: monthly revenue against the plan",
        "Support: reply times against the promised limit",
        "Manufacturing: daily output against the quota",
        "Finance: spending against the monthly budget",
        "Health: daily readings against the safe limit",
      ],
    },
  },
  "highlighted-column": {
    description:
      "One column gets the color and the others step back into gray. It is still a normal column chart, but now it has an opinion: this is the one to look at. The example uses it for the meteor showers of the year. The Geminids in December reach 150 meteors an hour at their peak, half as many again as the Perseids that everyone knows from August. Only that column carries a value. Write a title that says the same thing as the color. If you can't decide which column to highlight, you may not have one message yet, and an ordinary column chart is more honest.",
    bestFor: {
      intro: "Use it when the chart exists to make one point.",
      points: [
        "Sales: the best month of the year, in a slide",
        "Marketing: the channel that brought most of the leads",
        "HR: the team with the highest turnover",
        "Manufacturing: the shift with the most defects",
        "Journalism: the country the story is about",
      ],
    },
  },
  "lollipop-chart": {
    description:
      "A lollipop chart swaps the column for a thin stem with a dot on top. The value is at the center of the dot. It carries the same information as a column chart and weighs far less on the page, which helps when you have many bars of similar height. This one counts foggy days at Milan's city airport. December has 14 of them on average, while June and July have next to none. The worst month gets its own color. Dots are a bit harder to compare than flat tops, so when small differences matter, go back to columns.",
    bestFor: {
      intro: "It compares many values where solid columns would look like a wall.",
      points: [
        "Sales: revenue by month over two or three years",
        "Web: visits by page",
        "Surveys: average score for each question",
        "Weather: days with rain or fog in each month",
        "Support: tickets closed by agent",
      ],
    },
  },
  "dumbbell-chart": {
    description:
      "Two dots and a bar between them: that is a dumbbell. The dots are two values for the same thing, and the length of the bar is the gap, which is what you came for. This example marks the least and the most daylight in a year for seven cities, ordered from the equator to the north. In Singapore the dots sit on top of each other. In London they are almost nine hours apart, and in Tromsø the full 24. Sort the categories, and the gaps tell a story by themselves. With three values or more for each category, a line for each series is easier to follow.",
    bestFor: {
      intro: "It answers how far apart two values are, and where that gap is widest.",
      points: [
        "HR: pay of two groups in the same role",
        "Retail: the price of a product in two shops",
        "Education: scores at the start and at the end of a course",
        "Real estate: asking price and selling price by district",
        "Healthcare: a measure before and after treatment",
      ],
    },
  },
  "variable-width-column": {
    description:
      "In this chart the width counts as well as the height. Height is one measure and width is another, so the area is the two multiplied. In the example a column is an ocean, as wide as its share of the surface and as tall as its average depth. The area is the water inside. The Pacific holds half of it. The Arctic Ocean covers 4.3% of the surface but is so shallow that it holds only 1.4%. People are not used to reading widths, so explain it in the caption. If the area means nothing in your data, draw two ordinary charts.",
    bestFor: {
      intro: "Use it when a rate makes sense only next to the size of the group behind it.",
      points: [
        "Economics: income per person by number of people",
        "Sales: margin by share of revenue",
        "Energy: cost per unit by amount produced",
        "HR: average pay by team size",
        "Marketing: conversion rate by number of visitors",
      ],
    },
  },
};
