import type { ChartContent } from "@/lib/catalog/types";

export const customContent: Record<string, ChartContent> = {
  "choropleth-globe": {
    description:
      "Countries on a globe, each in the color of its value. A flat map stretches the north, and a globe doesn't, so the sizes are honest. The price is that you see only half the world at a time, so turn it with the mouse. The example shows how much of each country's electricity came from renewables in 2024. Brazil is in the top step, above 80%, and so are Iceland and Norway. Large countries catch the eye although the color says nothing about their size. In the gray ones the two sources disagree. If your readers must see every country at once, use a flat map.",
    bestFor: {
      intro: "It answers how countries compare, in a picture people like to touch.",
      points: [
        "Energy: share of clean power by country",
        "Public health: vaccination rates",
        "Education: how many children finish school",
        "Finance: interest rates around the world",
        "Annual reports: revenue by country",
      ],
    },
  },
  "violin-plot": {
    description:
      "A violin is fat where many values are and thin where there are few. So you see the shape of your data, which an average hides. The dark bar inside marks the middle half, and the white dot is the median. The example weighs 342 penguins. The Gentoo violin has two bellies, one near 4,800 grams and one near 5,500, because females and males differ in size. A box plot would have shown one plain box. The curve is smoothed, so it promises more than a handful of values can keep. Below about thirty per group, show the single points in a beeswarm.",
    bestFor: {
      intro: "It answers how values are spread, and whether there are really two groups in one.",
      points: [
        "Medicine: how patients react to a treatment",
        "HR: salaries by grade",
        "IT: response times of two versions",
        "Education: exam results by school",
        "Manufacturing: measurements by machine",
      ],
    },
  },
  "candlevolume": {
    description:
      "A candlestick chart where the candles have different widths. On a price chart the width is the volume, so you see how many shares stood behind a move. This example trades prices for the weather in Rotterdam. Each candle is a day: it opens with the temperature in the morning, closes with the one in the evening, and is as wide as the rain. The widest is 23 April 2023, with 23 mm. Dry days are thin lines. Because wide candles need room, the dates along the bottom aren't evenly spaced. If that disturbs you, use normal candles with volume columns below.",
    bestFor: {
      intro: "It shows how much was behind each move.",
      points: [
        "Trading: price moves with their volume",
        "Energy: power prices with the amount traded",
        "Commodities: a metal price and its turnover",
        "Weather: temperature of the day with its rain",
        "Crypto: a coin's price with its volume",
      ],
    },
  },
  "flame-chart": {
    description:
      "Read it from the bottom. The lowest block is everything, and the blocks on top show what it consists of, level by level. Width is time. Software teams use this chart to find slow code, but it fits anything with parts inside parts. The example is the Apollo 11 mission, 195 hours from launch to splashdown. The trip there and the trip back take more than two thirds. The moonwalk is a thin strip near the top: 2 hours and 31 minutes. If you only have one level, a simple bar chart says the same with less to explain.",
    bestFor: {
      intro: "It breaks down where the time went, to the smallest part.",
      points: [
        "Software: which function is slow",
        "Factories: steps inside a production run",
        "Projects: hours by phase and task",
        "Hospitals: what fills a day in the operating room",
        "Budgets: money instead of time, level by level",
      ],
    },
  },
  "partition-chart": {
    description:
      "Start on the left with the whole and move right, where it falls into smaller and smaller pieces. The height of a block is its value on every level, so you can compare across columns. The example is the history of the Earth, 4,567 million years. The era since the dinosaurs died out is the thinnest line at the bottom, 66 million years or 1.4%. It holds the same information as a sunburst, but the names stay horizontal and can be read. Very thin blocks lose their label, as you see at the bottom right. If there are dozens of those, a treemap uses the space better.",
    bestFor: {
      intro: "Use it when a whole breaks into parts, and those into smaller ones.",
      points: [
        "Finance: costs by division, then cost center",
        "IT: disk space by folder",
        "Retail: sales by category, then product",
        "Biology: species by family",
        "Web: pages by section of the site",
      ],
    },
  },
  "wind-rose": {
    description:
      "Meteorologists have used this one for a long time. Each petal points to where the wind comes from, and the longer it is, the more often that happens. The colors along the petal are the speeds. The example has five years of hourly reports from Gibraltar. Two petals dwarf the others: east with 26% of the hours and west with 21.5%. The strait works like a tunnel, so there is hardly any wind from north or south. Remember to say \"from\", since many people read the petals the wrong way. For the wind at this moment, use a compass.",
    bestFor: {
      intro: "It tells where the wind usually comes from, and how strong it is.",
      points: [
        "Airports: the direction of a new runway",
        "Architecture: where to put doors and terraces",
        "Energy: placing wind turbines",
        "Sailing: planning a race",
        "Industry: where smoke and smells will go",
      ],
    },
  },
  "dotted-globe": {
    description:
      "You know this globe from the top of many company websites: land drawn as dots on a dark ball. Here the dots also carry a number. All 5,000 are spread evenly over the Earth, and only those on land are shown. That leaves 1,455, or 29%, which is the share of the planet that is land. Drag it and see how empty the Pacific side is. It makes a good background for a headline. For values by place it has too little detail, so take the choropleth globe or the globe with bubbles.",
    bestFor: {
      intro: "It says \"worldwide\" without a single label.",
      points: [
        "Company sites: a picture behind the headline",
        "Telecom: coverage around the globe",
        "Education: how much of the Earth is water",
        "Events: the opening slide of a world meeting",
        "Logistics: a backdrop for shipping numbers",
      ],
    },
  },
  "globe-with-flight-arcs": {
    description:
      "Routes drawn as arcs over a turning globe. An arc follows the shortest way between two places, which on a flat map looks like a strange detour. Here the arcs are the 17 flights of Solar Impulse, the first plane to go round the world on sunlight alone. The thicker the line, the longer it was in the air. The fat orange one is the leg from Japan to Hawaii, almost 118 hours without landing. Arcs work up to a few dozen routes. With hundreds they turn into a ball of wool, so keep the main ones or use a flat flow map.",
    bestFor: {
      intro: "It shows where things travel, and which trips are the long ones.",
      points: [
        "Airlines: the routes out of one airport",
        "Shipping: lanes between ports",
        "Telecom: traffic between countries",
        "Trade: exports to the main partners",
        "Travel: the stops of one long journey",
      ],
    },
  },
  "globe-with-bubbles": {
    description:
      "Every circle sits on a place, and the bigger it is, the bigger the value. The size of the country plays no role, so a museum in Vatican City can stand out more than one in a huge country. The example has 12 of the most visited art museums in 2025. The Louvre leads with 9 million visitors. Turn the globe to Asia, and you find Shanghai in second place with 7 million. In Europe the circles crowd together, which is the weak spot of this chart. Hover to tell them apart. If the ranking is what you want, bars do it better.",
    bestFor: {
      intro: "It shows where the big ones are.",
      points: [
        "Retail: stores by revenue",
        "Tourism: visitors by city",
        "Science: earthquakes by strength",
        "Logistics: warehouses by volume",
        "HR: offices by number of people",
      ],
    },
  },
  "globe-with-3d-columns": {
    description:
      "Columns stand up from the globe like towers, and their length is the value. That fits the example well, since they are towers: the tallest building in each of 13 cities. Dubai is far ahead with 828 meters. Mecca follows with 601. Be careful with the lengths. A column at the edge of the globe shows its full side, and one that points at you looks like a dot. So the color repeats the height, and hovering gives the number. It draws a crowd at a trade show. In a report, use the globe with bubbles or a plain bar chart.",
    bestFor: {
      intro: "It shows a peak in a place, in a way people remember.",
      points: [
        "Real estate: tall buildings by city",
        "Population: people in the largest cities",
        "Trade shows: a picture for a big screen",
        "Energy: output of power plants by site",
        "Media: an opening shot for a report",
      ],
    },
  },
  "day-and-night-globe": {
    description:
      "Where is it dark right now? This globe answers with a shadow over the half that is turned away from the Sun. The border of the shadow is soft, because twilight comes in steps. The dot marks the place with the Sun straight above. The example is frozen at the December solstice of 2026, 20:50 in universal time. New York still has a little Sun and London has been dark for hours. The Arctic lies in the shadow all day long. With a globe you see only one side, so for a wall in an office the flat map is more useful.",
    bestFor: {
      intro: "It shows who has day and who has night, and how the season tilts the border.",
      points: [
        "Education: why there are seasons",
        "Support teams: which offices are awake",
        "Aviation: flights through the night",
        "Astronomy: when the sky is dark enough",
        "Energy: where solar panels are working",
      ],
    },
  },
  "day-and-night-map": {
    description:
      "The whole world on one flat map, with the night drawn over it. The shadow has the shape of a wave, and the wave changes with the season. This one shows the June solstice of 2026. The shadow doesn't reach the Arctic, where the Sun stays up all day. Around the South Pole it stays dark. Draw it again every minute, and you have the clock many control rooms have on the wall. The shape looks odd only because the map is flat. If you want to explain why, show the day and night globe next to it.",
    bestFor: {
      intro: "It answers where it is day and where it is night, all over the world at once.",
      points: [
        "Operations rooms: a world clock on the wall",
        "Support: when to hand over to the next office",
        "Shipping: ships that arrive in the dark",
        "Radio: when long distances work best",
        "Travel: is it a good time to call?",
      ],
    },
  },
  "pixel-map": {
    description:
      "A world made of little squares. The coastlines are gone and so are the small islands. That is a relief when only the big picture counts. The example colors the land by the hours of daylight on 21 June 2026. The bands run straight across, since daylight depends only on how far north you are. Cape Town gets 9 hours and 54 minutes and London 16 hours and 38. It loads fast and looks good small. Don't use it when people will search for their own country, because the small ones aren't there. A normal map does that better.",
    bestFor: {
      intro: "It shows a pattern across the world without the detail that gets in the way.",
      points: [
        "Weather: zones of heat or rain",
        "Company sites: a light map as decoration",
        "Research: forests and deserts",
        "Marketing: regions where you sell",
        "Education: climate zones",
      ],
    },
  },
  "world-map-projections": {
    description:
      "No flat map is right, because you can't press a ball flat without stretching it. This demo lets you see it happen. Pick another projection from the menu, and the same countries change their size and shape. Watch Greenland. Africa is 14 times larger, yet in Mercator the two look almost alike. Mercator is fine for finding your way in a city, which is why web maps use it. For coloring countries by value, take one that keeps areas close to the truth, such as Equal Earth. When size matters most, a globe is the only honest picture.",
    bestFor: {
      intro: "It shows how the map itself changes what you believe.",
      points: [
        "Education: a lesson on maps",
        "Design: choosing the map for a website",
        "Journalism: checking a map before it is printed",
        "Public health: maps where area must be fair",
        "Shipping: maps where direction matters",
      ],
    },
  },
  "word-cloud": {
    description:
      "The more often a word appears, the larger it is. You get the mood of a text in two seconds, and that's about all it can do. The example is the Universal Declaration of Human Rights. The words \"right\" and \"everyone\" stand out, with 33 and 30 uses. Small words such as \"the\" are left out, or they would win every time. Long words look bigger than they are, and colors have no meaning. If someone asks whether one word is more frequent than another, you need a bar chart. For a title slide or a first look, the cloud is fine.",
    bestFor: {
      intro: "It shows what a text is mostly about.",
      points: [
        "Surveys: open answers from customers",
        "Support: words in the tickets of a week",
        "Speeches: what a politician keeps repeating",
        "Workshops: ideas collected from the room",
        "Teaching: a first look at a book",
      ],
    },
  },
  "radar-heat-map": {
    description:
      "Take a heat map and bend it into a ring. The hours run around it as on a clock with 24 hours, and every ring is one month. The advantage is at midnight, where a straight heat map would cut the night in two. The example shows when it thunders in Singapore. The strong colors sit between two and six in the afternoon. April is the peak, with thunder in 17% of the reports between four and five o'clock. The outer cells are larger than the inner ones, which makes them look more important. When you need to read exact cells, use the flat version.",
    bestFor: {
      intro: "It shows at what hours of the day and in what months something happens.",
      points: [
        "Energy: use by hour and month",
        "Transport: traffic by hour and weekday",
        "Hospitals: arrivals through the day and the week",
        "Web: visits by hour and weekday",
        "Retail: sales through the day in each season",
      ],
    },
  },
  "voronoi-treemap": {
    description:
      "This treemap looks like a stained glass window. Every cell has its own odd shape, and the area is the value. Cells of one group lie together and share a color. The example is the world's coffee in 2024/25. Brazil fills 37% of the picture, more than twice as much as Vietnam. You feel that at once, but try to rank the small cells around the edge and you will give up. People stop and look at it, which is worth something on a poster. For work, take the normal treemap, where straight edges make the areas easier to compare.",
    bestFor: {
      intro: "It shows the big and the small parts of a whole, in a form people stop for.",
      points: [
        "Magazines: one big picture for a double page",
        "Food: harvest by country",
        "Finance: holdings by sector",
        "Exhibitions: a poster about a budget",
        "Marketing: market share by brand",
      ],
    },
  },
  "curved-columns": {
    description:
      "Here is a column chart in evening dress. Each column is wide at the foot and ends in a point, and only its height counts. In the example that shape makes sense, because every column is a mountain: the highest one on each continent. Everest leads with 8,849 meters. The last two, Vinson and Puncak Jaya, are only 8 meters apart, and without the labels you would never know. The overlaps are decoration. So keep the numbers on and the columns few. When the differences are small or the setting is serious, plain columns are the better choice.",
    bestFor: {
      intro: "It ranks a few things where looks matter as much as precision.",
      points: [
        "Travel: the highest towers or waterfalls",
        "Company sites: three numbers you are proud of",
        "Education: a chart children will remember",
        "Media: a picture for social posts",
        "Events: sales in a closing keynote",
      ],
    },
  },
  "pictorial-stacked": {
    description:
      "Take a shape that fits your subject and fill it with layers, one for each part. The example uses two human figures. The left one shows what you are made of by weight, and 65% of that is oxygen. The right one counts atoms, and there hydrogen wins with 61.3%. The same body gives two answers, which is a nice way to show how a measure changes the story. The height of a layer is the share, and the area isn't, because the body is wider in some places. So put the numbers next to it. For a serious comparison, use two stacked columns.",
    bestFor: {
      intro: "It answers what something is made of, with a picture of the thing itself.",
      points: [
        "Health: how much of the body is water",
        "Food: what is in a bottle or a can",
        "Energy: a battery and its materials",
        "Environment: what a trash bin contains",
        "Education: layers of the Earth or the air",
      ],
    },
  },
  "isotype-chart": {
    description:
      "Percentages leave people cold, but people understand people. This chart turns each share into a row of ten figures and colors as many as needed. The example asks what the world would be like with ten people in it. Nine would have electricity at home, and seven would use the internet. The last figure is only partly filled, so 74% is seven and a bit. Put the exact number at the end of the row, as here. It works for shares and small counts. For ten categories or more, or changes over time, use bars or a line.",
    bestFor: {
      intro: "It tells how many out of ten, in a way everybody gets.",
      points: [
        "Public health: how many are vaccinated",
        "Charities: how many people lack clean water",
        "Surveys: how many said yes",
        "Museums: signs that work without much reading",
        "HR: how many colleagues took part",
      ],
    },
  },
  "pictorial-bar": {
    description:
      "The bars are drawn as the thing you are talking about. Here it's batteries, and each is filled to the share of new cars that were fully electric in 2025. Norway's is nearly full at 95.9%. The next one, Denmark, is at 68.5%, and the British one isn't a quarter full. The reader needs no legend, because the picture says what it is about. Choose an object that can fill up, and keep it straight, since a round shape bends the scale. Six are about right. With twenty of them the drawings get in the way, and plain bars win.",
    bestFor: {
      intro: "It compares how full things are, with a picture that names the subject.",
      points: [
        "Energy: charge or storage by site",
        "Water: how full the reservoirs are",
        "Fundraising: how close each team is to its goal",
        "Cars: sales of electric models",
        "Food: bottles returned by city",
      ],
    },
  },
  "honeycomb-tile-map": {
    description:
      "Every country gets the same hexagon, put roughly where it belongs on the map. Small ones stop disappearing, and large ones stop shouting. The example shows when each country joined the European Union. Malta's tile is as big as the one for France, which is fair, because both are one member. The biggest wave is the orange one, with ten countries in 2004. People need a moment to find their country, so write the short name on each tile. If distance or neighbors matter, for a delivery route for instance, only a real map will do.",
    bestFor: {
      intro: "It compares regions fairly, whatever their size.",
      points: [
        "Politics: results by state or district",
        "Public health: rates by region",
        "Sales: performance by territory",
        "Education: results by country",
        "HR: offices by country",
      ],
    },
  },
};
