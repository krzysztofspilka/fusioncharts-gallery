import type { Copy, Real, Series, Source } from "@/lib/real-data/types";

/** A series on the main value axis, and how it is drawn there. */
interface Part extends Series {
  plot: "column" | "line" | "area";
}

/** A line on the second value axis, with that axis's name, unit and limits. */
export interface Rate extends Series, Pick<Copy, "suffix" | "range"> {
  axis: string;
}

/** Columns, lines or areas on the main value axis, and an optional line on a second one. */
export interface Combo {
  categories: readonly string[];
  series: readonly Part[];
  rate?: Rate;
}

/** Stacks side by side in every category, such as women and men in each field, with a line on a second axis. */
export interface GroupedCombo {
  categories: readonly string[];
  groups: readonly { name: string; stacks: readonly Series[] }[];
  rate: Rate;
}

/** One value axis per measure, each with its own unit. */
export interface Axes {
  categories: readonly string[];
  axes: readonly { title: string; suffix: string; series: Series }[];
}

const KAKAPO: readonly Source[] = [
  { name: "NZ Department of Conservation: a new milestone, 2026", url: "https://www.doc.govt.nz/news/media-releases/2026-media-releases/kakapo-population-reaches-new-milestone/" },
  { name: "Otago Daily Times (RNZ): population soars to 325, 2026", url: "https://www.odt.co.nz/news/national/delight-as-kakapo-population-soars-to-325-q5a6d7mj" },
  {
    name: "NZ Department of Conservation: a bumper season, 2022",
    url: "https://www.doc.govt.nz/news/media-releases/2022-media-releases/bumper-breeding-season-boosts-kakapo-population/",
  },
  { name: "Otago Daily Times (Reuters): population boost, 2022", url: "https://odt.co.nz/news/national/big-population-boost-kakapo" },
  { name: "RNZ: a new high of 213 birds, 2019", url: "https://www.rnz.co.nz/news/ourchangingworld/547124/kakapo-population-hits-new-high-of-213-birds" },
  { name: "1News: record after a bumper season, 2019", url: "https://www.1news.co.nz/2019/09/17/kakapo-population-reaches-record-after-bumper-breeding-season-despite-infection" },
  { name: "RNZ: the voice of the kākāpō, 2020", url: "https://www.rnz.co.nz/news/ourchangingworld/547190/voice-of-the-kakapo-8-success" },
];

const NORWAY: readonly Source[] = [
  { name: "Electrek: Norway's electric share in 2020", url: "https://electrek.co/2021/01/07/all-electric-cars-market-share-norway-2020/" },
  { name: "electrive: Norway in 2021", url: "https://www.electrive.com/2022/01/04/norway-marks-13803-new-bev-registrations-over-december" },
  { name: "Tek.no: new cars in 2022", url: "https://www.tek.no/nyheter/nyhet/i/XbRAem/ekstremt-elbilrush-paa-tampen-av-2022" },
  { name: "Teknisk Ukeblad: new cars in 2023", url: "https://www.tu.no/artikler/nybilsalget-gikk-ned-med-47-000-i-fjor/541795" },
  { name: "OFV via NTB: new cars in 2024", url: "https://kommunikasjon.ntb.no/pressemelding/18372813/nybilsalget-i-2024-9-av-10-nye-personbiler-var-elbiler" },
  { name: "Tek.no: new cars in 2025", url: "https://www.tek.no/nyheter/nyhet/i/oEpQBW/elbilsalget-eksploderte-i-norge-i-2025" },
  { name: "OFV: new cars in December 2025", url: "https://ofv.no/bilsalget/bilsalget-i-desember-2025" },
  { name: "Norwegian EV Association via NTB: 2025", url: "https://kommunikasjon.ntb.no/pressemelding/18763598/2025-ble-et-elektrisk-jubelar?publisherId=15519297" },
  { name: "Statistics Norway: table 14020, first-time registrations", url: "https://data.ssb.no/api/v0/en/table/14020" },
  { name: "Wikipedia: Plug-in electric vehicles in Norway", url: "https://en.wikipedia.org/wiki/Plug-in_electric_vehicles_in_Norway" },
];

const DAYLIGHT: readonly Source[] = [
  { name: "US Naval Observatory: Sun data for Tromsø, 21 June 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=69.6492,18.9553&tz=0" },
  { name: "Sunrise-Sunset.org: day length in Edinburgh, 21 June 2026", url: "https://api.sunrise-sunset.org/json?lat=55.9533&lng=-3.1883&date=2026-06-21&formatted=0" },
  { name: "timeanddate.com: Sun in Tromsø, June 2026", url: "https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026" },
  { name: "timeanddate.com: Sun in Edinburgh, June 2026", url: "https://www.timeanddate.com/sun/uk/edinburgh?month=6&year=2026" },
];

const UK: readonly Source[] = [
  { name: "DESNZ: DUKES 2026, table 5.6", url: "https://assets.publishing.service.gov.uk/media/6a6a3616862aaf18d9c629eb/DUKES_5.6.xlsx" },
  {
    name: "Ember via Our World in Data: UK electricity by source",
    url: "https://ourworldindata.org/grapher/electricity-prod-source-stacked.csv?country=~GBR&csvType=filtered&useColumnShortNames=true",
  },
  { name: "DESNZ: DUKES 2026, chapter 5", url: "https://assets.publishing.service.gov.uk/media/6aba96e8997a4b2950ccf02c/DUKES_2026_Chapter_5.pdf" },
];

const TWIC = "https://theweekinchess.com/chessnews/events/";
const CHESS365 = "https://www.365chess.com/tournaments/";
const WIKI = "https://en.wikipedia.org/wiki/World_Chess_Championship_";

const CHESS: readonly Source[] = [
  { name: "FIDE: chief arbiter's report on the 2008 match", url: "https://www.fide.com/images/stories/NEWS_2008/79th_fide_congress/annex_25_2008.pdf" },
  { name: "Wikipedia: World Chess Championship 2008", url: `${WIKI}2008` },
  { name: "The Week in Chess: the 2010 match", url: `${TWIC}world-chess-championship-2010` },
  { name: "Wikipedia: World Chess Championship 2010", url: `${WIKI}2010` },
  { name: "The Week in Chess: the 2012 match", url: `${TWIC}world-chess-championship-2012` },
  { name: "Wikipedia: World Chess Championship 2012", url: `${WIKI}2012` },
  { name: "The Week in Chess: the 2013 match", url: `${TWIC}fide-world-chess-championship-anand-carlsen-2013` },
  { name: "365Chess: the 2013 match", url: `${CHESS365}WCh_2013_2013/40272` },
  { name: "The Week in Chess: the 2014 match", url: `${TWIC}world-chess-championship-2014` },
  { name: "365Chess: the 2014 match", url: `${CHESS365}WCh_2014_2014/40773` },
  { name: "The Week in Chess: the 2016 match", url: `${TWIC}world-chess-championship-2016` },
  { name: "365Chess: the 2016 match", url: `${CHESS365}WCh_2016_2016/41792` },
  { name: "365Chess: the 2018 match", url: `${CHESS365}World_Championship_Match_2018_2018/42992` },
  { name: "Wikipedia: World Chess Championship 2018", url: `${WIKI}2018` },
  { name: "365Chess: the 2021 match", url: `${CHESS365}World_Chess_Championship_2021_2021/44700` },
  { name: "Wikipedia: World Chess Championship 2021", url: `${WIKI}2021` },
  { name: "The Week in Chess: the 2023 match", url: `${TWIC}world-chess-championship-2023` },
  { name: "365Chess: the 2023 match", url: `${CHESS365}FIDE_World_Championship_2023_2023/45623` },
  { name: "The Week in Chess: the 2024 match", url: `${TWIC}fide-world-chess-championship-2024` },
  { name: "365Chess: the 2024 match", url: `${CHESS365}FIDE_World_Championship_2024_2024/46715` },
  { name: "The Week in Chess: the 2026 match", url: `${TWIC}world-chess-championship-2026` },
  { name: "365Chess: the 2026 match", url: `${CHESS365}FIDE_World_Championship_2026_2026/48114` },
  { name: "FIDE: Javokhir Sindarov is the new World Champion", url: "https://www.fide.com/javokhir-sindarov-is-the-new-world-champion/" },
];

/** The classical games of every world title match since 2008: decisive games stack by the winner's colour, and draws are the line. */
const CHESS_DATA: Combo = {
  categories: ["2008", "2010", "2012", "2013", "2014", "2016", "2018", "2021", "2023", "2024", "2026"],
  series: [
    { name: "White wins", plot: "column", values: [2, 4, 2, 1, 4, 1, 0, 2, 5, 3, 1] },
    { name: "Black wins", plot: "column", values: [2, 1, 0, 2, 0, 1, 0, 2, 1, 2, 3] },
    { name: "Draws", plot: "line", values: [7, 7, 10, 7, 7, 10, 12, 7, 8, 9, 9] },
  ],
};

const CENTENARIANS: readonly Source[] = [
  { name: "Japan's health ministry: centenarians by year, 2026", url: "https://www.mhlw.go.jp/content/12304250/001752502.pdf" },
  { name: "The Japan Times: centenarians, 2020", url: "https://japantimes.co.jp/news/2020/09/15/national/centenarians-80000-japan-aging" },
  { name: "The Japan Times: centenarians, 2021", url: "https://japantimes.co.jp/news/2021/09/14/national/japan-centenarian-record" },
  { name: "Nippon.com: centenarians, 2022", url: "https://nippon.com/en/japan-data/h01443" },
  { name: "The Japan Times: centenarians, 2023", url: "https://japantimes.co.jp/news/2023/09/15/japan/centenarians-record-number" },
  { name: "The Japan Times: centenarians, 2024", url: "https://japantimes.co.jp/news/2024/09/17/japan/japan-record-centenarians" },
  { name: "All India Radio: centenarians, 2025", url: "https://www.newsonair.gov.in/japans-centenarian-population-hits-record-99763" },
  { name: "Nippon.com: centenarians top 100,000, 2026", url: "https://www.nippon.com/en/japan-data/h02902/" },
];

const CENTENARIAN_DATA: Combo = {
  categories: ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
  series: [
    { name: "Women", plot: "column", values: [70975, 76450, 80161, 81589, 83958, 87784, 94298] },
    { name: "Men", plot: "column", values: [9475, 10060, 10365, 10550, 11161, 11979, 13379] },
  ],
  rate: { name: "Women's share", axis: "Women's share", suffix: "%", range: { min: 0, max: 100 }, values: [88.2, 88.4, 88.6, 88.6, 88.3, 88.0, 87.6] },
};

const CENTENARIAN_COPY = {
  caption: "Japan's centenarians: nearly nine in ten are women",
  source: ["Japan's health ministry", "The Japan Times"],
  xAxis: "Year (count each September)",
  yAxis: "People aged 100 or over",
  range: { min: 0, max: 120000, steps: 4 },
} as const;

const CHESS_COPY = {
  caption: "World chess title matches: most games end in a draw",
  source: ["The Week in Chess", "365Chess"],
  xAxis: "World title match",
  yAxis: "Classical games",
  range: { min: 0, max: 15, steps: 5 },
} as const;

const CHESS_NOTE = "Classical games only: four matches went on to rapid tiebreaks, which are left out. A match stops once one player can't be caught, so some are short of 12 or 14 games.";

/**
 * Real data for the Combination & Dual Axis demos with columns, lines and areas, keyed by slug. Every number and
 * source comes from `docs/real-world-data/line-combination.md`, where the notes explain each choice.
 */
export const COMBINATION: Readonly<Record<string, Real<Combo>>> = {
  "combination-chart": {
    copy: { caption: "The kākāpō comeback: 51 birds to 325", source: ["NZ Department of Conservation", "RNZ"], xAxis: "Breeding season", yAxis: "Kākāpō (birds)" },
    data: {
      categories: ["1995 (start)", "2019", "2022", "2026"],
      series: [
        { name: "Chicks added", plot: "column", values: [null, 71, 55, 90] },
        { name: "Population after the season", plot: "line", values: [51, 213, 252, 325] },
      ],
    },
    note: "Chicks join the official count at 150 days old. Kākāpō don't breed every year, so the seasons are years apart.",
    sources: KAKAPO,
  },
  "dual-axis": {
    copy: { caption: "Norway: new cars going electric", source: ["OFV", "Statistics Norway"], xAxis: "Year", yAxis: "New battery-electric cars", suffix: "K", range: { min: 0, max: 200, steps: 4 } },
    data: {
      categories: ["2020", "2021", "2022", "2023", "2024", "2025"],
      series: [{ name: "New battery-electric cars", plot: "column", values: [77, 114, 138, 105, 114, 172] }],
      rate: { name: "Share of new cars", axis: "Share of new cars", suffix: "%", range: { min: 0, max: 100 }, values: [54.3, 64.5, 79.3, 82.4, 88.9, 95.9] },
    },
    note: "Counts are thousands of new private cars, as the road traffic information council (OFV) reports them. For 2025 the national register gives about 169,600.",
    sources: NORWAY,
  },
  "combination-3d": {
    copy: { caption: "Kākāpō: how each breeding season adds up", source: ["NZ Department of Conservation", "RNZ"], xAxis: "Breeding season", yAxis: "Kākāpō (birds)" },
    data: {
      categories: ["2019", "2022", "2026"],
      series: [
        { name: "Chicks added", plot: "column", values: [71, 55, 90] },
        { name: "Population after the season", plot: "line", values: [213, 252, 325] },
        { name: "Birds from earlier seasons", plot: "area", values: [142, 197, 235] },
      ],
    },
    note: "Birds from earlier seasons is the population after the season less that season's chicks. Chicks join the count at 150 days old.",
    sources: [
      { name: "NZ Department of Conservation: a new milestone, 2026", url: "https://www.doc.govt.nz/news/media-releases/2026-media-releases/kakapo-population-reaches-new-milestone/" },
      { name: "Otago Daily Times (RNZ): from 235 birds to 325, 2026", url: "https://www.odt.co.nz/news/national/delight-as-kakapo-population-soars-to-325-q5a6d7mj" },
      {
        name: "NZ Department of Conservation: from 197 to 252, 2022",
        url: "https://www.doc.govt.nz/news/media-releases/2022-media-releases/bumper-breeding-season-boosts-kakapo-population/",
      },
      { name: "Otago Daily Times: population boost, 2022", url: "https://odt.co.nz/news/national/big-population-boost-kakapo" },
      { name: "RNZ: a new high of 213 birds, 2019", url: "https://www.rnz.co.nz/news/ourchangingworld/547124/kakapo-population-hits-new-high-of-213-birds" },
      { name: "1News: record after a bumper season, 2019", url: "https://www.1news.co.nz/2019/09/17/kakapo-population-reaches-record-after-bumper-breeding-season-despite-infection" },
    ],
  },
  "dual-axis-3d": {
    copy: { caption: "Norway's new cars: electric against the rest", source: ["OFV", "Statistics Norway"], xAxis: "Year", yAxis: "New cars registered", suffix: "K", range: { min: 0, max: 200, steps: 4 } },
    data: {
      categories: ["2020", "2021", "2022", "2023", "2024", "2025"],
      series: [
        { name: "Battery-electric", plot: "column", values: [77, 114, 138, 105, 114, 172] },
        { name: "Petrol, diesel and hybrid", plot: "column", values: [65, 63, 36, 22, 14, 7] },
      ],
      rate: { name: "Electric share", axis: "Electric share", suffix: "%", range: { min: 0, max: 100 }, values: [54.3, 64.5, 79.3, 82.4, 88.9, 95.9] },
    },
    note: "Thousands of new private cars. The second column is every other new car, with plug-in and ordinary hybrids counted in it.",
    sources: NORWAY,
  },
  "column-line-3d": {
    copy: {
      caption: "Daylight: the far north against the equator",
      source: ["US Naval Observatory", "Sunrise-Sunset.org"],
      xAxis: "Month (21st day, 2026)",
      yAxis: "Daylight",
      suffix: " h",
      range: { min: 0, max: 24, steps: 4 },
    },
    data: {
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [
        { name: "Tromsø", plot: "column", values: [2.9, 8.4, 12.4, 17.0, 24, 24, 24, 17.1, 12.5, 8.3, 2.8, 0] },
        { name: "Edinburgh", plot: "column", values: [8.0, 10.1, 12.3, 14.7, 16.7, 17.6, 16.7, 14.7, 12.3, 10.0, 7.9, 7.0] },
        { name: "Singapore", plot: "line", values: [12.1, 12.1, 12.1, 12.2, 12.2, 12.2, 12.2, 12.2, 12.1, 12.1, 12.1, 12.1] },
      ],
    },
    note: "Tromsø's 24 hours are the midnight sun, and its 0 is the polar night. Near the equator the day stays close to 12 hours all year.",
    sources: DAYLIGHT,
  },
  "column-line-3d-dual-axis": {
    copy: { caption: "UK wind and solar power, 2010–2025", source: ["DESNZ", "Ember"], xAxis: "Year", yAxis: "Generation", suffix: " TWh", range: { min: 0, max: 120, steps: 4 } },
    data: {
      categories: ["2010", "2013", "2016", "2019", "2022", "2025"],
      series: [
        { name: "Wind", plot: "column", values: [10.3, 28.4, 37.2, 63.8, 80.2, 86.5] },
        { name: "Solar", plot: "column", values: [0.0, 2.0, 10.4, 12.4, 14.0, 20.1] },
      ],
      rate: { name: "Wind and solar share", axis: "Share of UK generation", suffix: "%", range: { min: 0, max: 40 }, values: [2.7, 8.5, 14.0, 23.3, 29.0, 36.3] },
    },
    note: "Solar made 0.04 TWh in 2010, which rounds to 0. The share is of all electricity generated in the UK.",
    sources: UK,
  },
  "stacked-column-line": {
    copy: CHESS_COPY,
    data: CHESS_DATA,
    note: CHESS_NOTE,
    sources: CHESS,
  },
  "stacked-column-line-dual-axis": {
    copy: CENTENARIAN_COPY,
    data: CENTENARIAN_DATA,
    note: "Counted each September from residents' registers. Women's share eases a little as more men reach 100.",
    sources: CENTENARIANS,
  },
  "stacked-column-3d-line": {
    copy: CHESS_COPY,
    data: CHESS_DATA,
    note: CHESS_NOTE,
    sources: CHESS,
  },
  "stacked-column-3d-line-dual-axis": {
    copy: CENTENARIAN_COPY,
    data: CENTENARIAN_DATA,
    note: "Counted each September from residents' registers. Women's share eases a little as more men reach 100.",
    sources: CENTENARIANS,
  },
  "stacked-area-line-dual-axis": {
    copy: { caption: "UK power: renewables pass half", source: ["DESNZ", "Ember"], xAxis: "Year", yAxis: "Generation", suffix: " TWh", range: { min: 0, max: 400, steps: 4 } },
    data: {
      categories: ["2010", "2013", "2016", "2019", "2022", "2025"],
      series: [
        { name: "Fossil and other", plot: "area", values: [293.8, 234.5, 184.5, 151.3, 142.1, 104.7] },
        { name: "Nuclear", plot: "area", values: [62.1, 70.6, 71.7, 56.2, 47.4, 35.9] },
        { name: "Renewables", plot: "area", values: [26.2, 53.2, 83.0, 119.8, 135.2, 153.0] },
      ],
      rate: { name: "Renewable share", axis: "Renewable share of generation", suffix: "%", range: { min: 0, max: 80 }, values: [6.9, 14.9, 24.5, 36.6, 41.6, 52.1] },
    },
    note: "Renewables are wind and solar plus bioenergy and hydro. The share is of electricity generated in the UK, so imports are left out.",
    sources: UK,
  },
  "dual-axis-spline": {
    copy: {
      caption: "Longest days when the Sun is farthest",
      source: ["NASA JPL", "US Naval Observatory"],
      xAxis: "Month (1st day, 2026)",
      yAxis: "Distance from the Sun",
      suffix: "M km",
      range: { min: 146, max: 154, steps: 8 },
    },
    data: {
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [{ name: "Distance from the Sun", plot: "line", values: [147.1, 147.4, 148.2, 149.5, 150.7, 151.7, 152.1, 151.8, 151.0, 149.8, 148.5, 147.5] }],
      rate: {
        name: "Daylight in Edinburgh",
        axis: "Daylight in Edinburgh",
        suffix: " h",
        range: { min: 0, max: 24 },
        values: [7.1, 8.7, 10.7, 13.1, 15.4, 17.2, 17.5, 16.1, 13.8, 11.5, 9.2, 7.4],
      },
    },
    note: "Seasons come from the tilt of Earth's axis, not from its distance to the Sun. South of the equator the two curves would run opposite ways.",
    sources: [
      {
        name: "NASA JPL Horizons: Earth–Sun distance, 2026",
        url: "https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='10'&CENTER='500@399'&START_TIME='2026-01-01'&STOP_TIME='2026-12-02'&STEP_SIZE='1%20MO'&QUANTITIES='20'",
      },
      { name: "timeanddate.com: Sun in London, January 2026", url: "https://www.timeanddate.com/sun/uk/london?month=1&year=2026" },
      { name: "US Naval Observatory: Sun data for Edinburgh, 1 July 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-07-01&coords=55.9533,-3.1883&tz=0" },
      { name: "Sunrise-Sunset.org: day length in Edinburgh, 1 July 2026", url: "https://api.sunrise-sunset.org/json?lat=55.9533&lng=-3.1883&date=2026-07-01&formatted=0" },
    ],
  },
};

const NOBEL: Real<GroupedCombo> = {
  copy: { caption: "Women among Nobel science laureates", source: ["Nobel Prize Outreach", "Wikipedia"], xAxis: "Decade", yAxis: "Laureates", range: { min: 0, max: 40, steps: 4 } },
  data: {
    categories: ["1990s", "2000s", "2010s", "2020–2026"],
    groups: [
      {
        name: "Physics",
        stacks: [
          { name: "Women", values: [0, 0, 1, 2] },
          { name: "Men", values: [22, 28, 25, 16] },
        ],
      },
      {
        name: "Chemistry",
        stacks: [
          { name: "Women", values: [0, 1, 1, 3] },
          { name: "Men", values: [18, 24, 26, 15] },
        ],
      },
      {
        name: "Medicine",
        stacks: [
          { name: "Women", values: [1, 4, 2, 2] },
          { name: "Men", values: [19, 22, 22, 14] },
        ],
      },
    ],
    rate: { name: "Women's share", axis: "Women's share of laureates", suffix: "%", range: { min: 0, max: 20 }, values: [1.7, 6.3, 5.2, 13.5] },
  },
  note: "2020–2026 covers seven years, not ten. A laureate who won twice in one field is counted twice.",
  sources: [
    { name: "Nobel Prize Outreach: physics prizes since 1990", url: "https://api.nobelprize.org/2.1/nobelPrizes?limit=200&nobelPrizeYear=1990&yearTo=2026&nobelPrizeCategory=phy" },
    { name: "Wikipedia: Nobel laureates in Physics", url: "https://en.wikipedia.org/wiki/List_of_Nobel_laureates_in_Physics" },
    { name: "Wikipedia: Nobel laureates in Chemistry", url: "https://en.wikipedia.org/wiki/List_of_Nobel_laureates_in_Chemistry" },
    { name: "Wikipedia: Nobel laureates in Physiology or Medicine", url: "https://en.wikipedia.org/wiki/List_of_Nobel_laureates_in_Physiology_or_Medicine" },
    { name: "Wikipedia: female Nobel laureates", url: "https://en.wikipedia.org/wiki/List_of_female_Nobel_laureates" },
  ],
};

/** The grouped demos, which share their data so that only the line style differs. */
export const COMBINATION_GROUPED: Readonly<Record<string, Real<GroupedCombo>>> = {
  "stacked-grouped-column-line": NOBEL,
  "stacked-grouped-column-spline": NOBEL,
};

/** The multi-axis demo. */
export const COMBINATION_AXES: Readonly<Record<string, Real<Axes>>> = {
  "multi-axis-line": {
    copy: { caption: "Eight planets on three scales", source: ["IMCCE", "NASA"], xAxis: "Planet, in order from the Sun" },
    data: {
      categories: ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"],
      axes: [
        { title: "Distance from the Sun", suffix: "M km", series: { name: "Distance from the Sun", values: [57.9, 108.2, 149.6, 227.9, 778.3, 1429.4, 2875.0, 4504.5] } },
        { title: "Length of year", suffix: " yr", series: { name: "Length of year", values: [0.24, 0.62, 1.0, 1.88, 11.86, 29.46, 84.02, 164.77] } },
        { title: "Mean density", suffix: " g/cm³", series: { name: "Mean density", values: [5.43, 5.24, 5.51, 3.93, 1.33, 0.69, 1.27, 1.64] } },
      ],
    },
    note: "Distance is the average across each orbit, and a year is one trip around the Sun. Saturn is less dense than water, so it would float.",
    sources: [
      { name: "IMCCE (Paris Observatory): characteristics of the planets", url: "https://promenade.imcce.fr/fr/pages1/19.html" },
      { name: "NASA: Planetary Fact Sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/" },
      { name: "Wikipedia: rounded objects of the Solar System", url: "https://en.wikipedia.org/wiki/List_of_gravitationally_rounded_objects_of_the_Solar_System" },
    ],
  },
};
