import type { Categorical, Real, RealData, Source } from "@/lib/real-data/types";

/** Where the UK's electricity came from each year, in TWh. Two demos draw it: as amounts and as shares. */
const UK_MIX = {
  kind: "categorical",
  categories: ["2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"],
  series: [
    { name: "Coal", values: [107.6, 108.4, 142.8, 130.3, 100.2, 75.9, 30.7, 22.5, 16.8, 6.9, 5.7, 6.8, 5.9, 3.7, 2.0, 0.0] },
    { name: "Gas", values: [175.7, 146.5, 100.2, 95.8, 100.9, 99.9, 143.4, 136.7, 131.5, 133.1, 111.9, 122.8, 125.8, 101.7, 87.4, 93.2] },
    { name: "Nuclear", values: [62.1, 69.0, 70.4, 70.6, 63.7, 70.3, 71.7, 70.3, 65.1, 56.2, 50.2, 46.1, 47.4, 40.6, 40.6, 35.9] },
    { name: "Wind and solar", values: [10.3, 16.2, 21.2, 30.4, 36.0, 47.8, 47.6, 61.1, 69.6, 76.3, 88.2, 77.1, 94.2, 97.7, 98.6, 106.6] },
    { name: "Bioenergy and hydro", values: [15.9, 19.0, 20.0, 22.8, 28.5, 35.6, 35.4, 37.8, 40.5, 43.5, 45.4, 45.4, 41.0, 39.7, 45.9, 46.4] },
    { name: "Oil and other", values: [10.5, 8.8, 9.3, 8.4, 8.7, 9.4, 10.4, 9.7, 10.2, 11.3, 8.8, 9.7, 10.4, 10.9, 11.5, 11.5] },
  ],
} satisfies Categorical;

const UK_SOURCES: readonly Source[] = [
  { name: "DESNZ: DUKES 2026, table 5.6", url: "https://assets.publishing.service.gov.uk/media/6a6a3616862aaf18d9c629eb/DUKES_5.6.xlsx" },
  { name: "DESNZ: DUKES 2026, chapter 5", url: "https://www.gov.uk/government/statistics/electricity-chapter-5-digest-of-united-kingdom-energy-statistics-dukes" },
  {
    name: "Ember via Our World in Data: UK electricity by source",
    url: "https://ourworldindata.org/grapher/electricity-prod-source-stacked.csv?country=~GBR&csvType=filtered&useColumnShortNames=true",
  },
];

/**
 * Real data for the Line & Area demos whose builders load with every page, keyed by slug. Every number and source
 * comes from `docs/real-world-data/line-combination.md`, where the notes explain each choice.
 */
export const LINE_AREA = {
  "line-chart": {
    copy: { caption: "Women's share of Summer Olympic athletes", source: ["IOC", "Olympedia"], xAxis: "Summer Games", yAxis: "Women among athletes", suffix: "%", range: { min: 0, max: 50, steps: 5 } },
    data: {
      kind: "categorical",
      categories: ["1980", "1984", "1988", "1992", "1996", "2000", "2004", "2008", "2012", "2016", "2020", "2024"],
      series: [{ name: "Women among athletes", values: [21.5, 23.0, 26.1, 28.8, 34.0, 38.2, 40.7, 42.4, 44.2, 45.0, 47.8, 49.0] }],
      target: { value: 50, label: "Parity" },
    },
    note: "Shares are the IOC's. Olympedia's own athlete totals give the same shares within 0.2 points. Tokyo 2020 took place in 2021.",
    sources: [
      { name: "IOC: Women in the Olympic Movement", url: "https://stillmed.olympics.com/media/Documents/Olympic-Movement/Factsheets/Women-in-the-Olympic-Movement.pdf" },
      { name: "Olympedia: nations at Paris 2024", url: "https://www.olympedia.org/editions/63/countries" },
      { name: "Olympedia: nations at Moscow 1980", url: "https://www.olympedia.org/editions/20/countries" },
    ],
  },
  "multi-series-line": {
    copy: { caption: "India's literacy rate at each census", source: ["MoSPI", "PIB"], xAxis: "Census", yAxis: "Literacy rate", suffix: "%", range: { min: 0, max: 100, steps: 5 } },
    data: {
      kind: "categorical",
      categories: ["1951", "1961", "1971", "1981", "1991", "2001", "2011"],
      series: [
        { name: "Women", values: [8.9, 15.4, 22.0, 29.8, 39.3, 53.7, 64.6] },
        { name: "Men", values: [27.2, 40.4, 46.0, 56.4, 64.1, 75.3, 80.9] },
        { name: "Everyone", values: [18.3, 28.3, 34.5, 43.6, 52.2, 64.8, 73.0] },
      ],
    },
    note: "Rates up to 1971 cover people aged 5 and over, and later rates people aged 7 and over. 2011 uses the final census figures.",
    sources: [
      {
        name: "MoSPI: Women and Men in India 2016, chapter 3",
        url: "https://mospi.gov.in/sites/default/files/reports_and_publication/statistical_publication/social_statistics/WM16Chapter3.pdf",
      },
      { name: "PIB: Remarkable growth in literacy rate", url: "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2022/aug/doc20228176801.pdf" },
      { name: "Reserve Bank of India: Handbook of Statistics on Indian States", url: "https://www.rbi.org.in/scripts/PublicationsView.aspx?id=22070" },
      { name: "Ministry of Finance: Economic Survey 2017-18, table 9.4", url: "https://indiabudget.gov.in/budget2018-2019/economicsurvey2017-2018/appendixPDF/tab9.4.pdf" },
    ],
  },
  "area-chart": {
    copy: { caption: "Japan's centenarians pass 100,000", source: ["Japan's health ministry", "The Japan Times"], xAxis: "Year (count each September)", yAxis: "People aged 100 or over" },
    data: {
      kind: "categorical",
      categories: ["2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
      series: [{ name: "People aged 100 or over", values: [61568, 65692, 67771, 69785, 71274, 80450, 86510, 90526, 92139, 95119, 99763, 107677] }],
      target: { value: 100000, label: "100,000" },
    },
    note: "The count has risen every year since it began in 1963, when there were 153. About 88% of centenarians are women.",
    sources: [
      { name: "Japan's health ministry: centenarians by year, 2026", url: "https://www.mhlw.go.jp/content/12304250/001752502.pdf" },
      { name: "Nippon.com: centenarians top 100,000, 2026", url: "https://www.nippon.com/en/japan-data/h02902/" },
      { name: "Euronews: record number of centenarians, 2025", url: "https://www.euronews.com/health/2025/09/12/japan-sees-record-number-of-people-aged-100-or-older-and-most-are-women" },
      { name: "The Japan Times: centenarians, 2023", url: "https://japantimes.co.jp/news/2023/09/15/japan/centenarians-record-number" },
      { name: "The Japan Times: centenarians, 2021", url: "https://japantimes.co.jp/news/2021/09/14/national/japan-centenarian-record" },
      { name: "Nippon.com: centenarians top 70,000, 2019", url: "https://www.nippon.com/en/japan-data/h00540/" },
      { name: "Nippon.com: centenarians, 2018", url: "https://www.nippon.com/en/features/h00292" },
      { name: "The Jakarta Post: centenarians, 2018", url: "https://www.thejakartapost.com/life/2018/09/14/centenarians-in-japan-hit-record-69785-nearly-90-of-them-women.html" },
      { name: "Portal Japan: centenarians, 2017", url: "https://portaljapan.net/2017/09/japans-centenarians-hit-record-for-47th-straight-year" },
      { name: "The Japan Times: centenarians, 2016", url: "https://www.japantimes.co.jp/news/2016/09/13/national/aging-japan-now-65692-centenarians/" },
    ],
  },
  "multi-series-area": {
    copy: { caption: "Germany 2025: sun in summer, wind in winter", source: ["Bundesnetzagentur", "Fraunhofer ISE"], xAxis: "Month (2025)", yAxis: "Electricity fed into the grid", suffix: " TWh" },
    data: {
      kind: "categorical",
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [
        { name: "Wind", values: [15.7, 9.5, 8.4, 6.9, 9.7, 10.5, 7.7, 7.2, 12.1, 16.6, 12.7, 15.9] },
        { name: "Solar", values: [1.6, 3.0, 6.9, 9.0, 10.2, 10.5, 9.1, 9.7, 6.4, 3.6, 2.2, 1.5] },
      ],
    },
    note: "Wind counts onshore and offshore farms. Rooftop solar used where it is made never reaches the grid, so solar's real total is higher.",
    sources: [
      { name: "Bundesnetzagentur SMARD: monthly solar generation, 2025", url: "https://www.smard.de/app/chart_data/4068/DE/4068_DE_month_1735686000000.json" },
      { name: "Bundesnetzagentur SMARD: monthly onshore wind generation, 2025", url: "https://www.smard.de/app/chart_data/4067/DE/4067_DE_month_1735686000000.json" },
      {
        name: "Fraunhofer ISE Energy-Charts: public net generation, June 2025",
        url: "https://api.energy-charts.info/public_power?country=de&start=2025-06-01T00:00%2B01:00&end=2025-06-30T23:45%2B01:00",
      },
    ],
  },
  "stacked-area": {
    copy: { caption: "UK electricity by source, 2010–2025", source: ["DESNZ", "Ember"], xAxis: "Year", yAxis: "Generation", suffix: " TWh" },
    data: UK_MIX,
    note: "Coal fell from 142.8 TWh in 2012 to none at all in 2025. The total fell too, because the UK used less electricity.",
    sources: UK_SOURCES,
  },
  spline: {
    copy: {
      caption: "Earth is closest to the Sun in January",
      source: ["NASA JPL", "timeanddate.com"],
      xAxis: "Month (1st day, 2026)",
      yAxis: "Distance from the Sun",
      suffix: "M km",
      range: { min: 146, max: 153, steps: 7 },
    },
    data: {
      kind: "categorical",
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [{ name: "Distance from the Sun", values: [147.1, 147.4, 148.2, 149.5, 150.7, 151.7, 152.1, 151.8, 151.0, 149.8, 148.5, 147.5] }],
      target: { value: 149.6, label: "Average" },
    },
    note: "Earth is closest on 3 January, at 147.10 million km, and farthest on 6 July, at 152.09 million km.",
    sources: [
      {
        name: "NASA JPL Horizons: Earth–Sun distance, 2026",
        url: "https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='10'&CENTER='500@399'&START_TIME='2026-01-01'&STOP_TIME='2026-12-02'&STEP_SIZE='1%20MO'&QUANTITIES='20'",
      },
      { name: "timeanddate.com: Sun in London, January 2026", url: "https://www.timeanddate.com/sun/uk/london?month=1&year=2026" },
      { name: "timeanddate.com: perihelion and aphelion", url: "https://www.timeanddate.com/astronomy/perihelion-aphelion-solstice.html" },
    ],
  },
  "multi-series-spline": {
    copy: {
      caption: "Daylight from the Arctic to the equator",
      source: ["US Naval Observatory", "Sunrise-Sunset.org"],
      xAxis: "Month (21st day, 2026)",
      yAxis: "Daylight",
      suffix: " h",
      range: { min: 0, max: 24, steps: 4 },
    },
    data: {
      kind: "categorical",
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [
        { name: "Tromsø (69.6° N)", values: [2.9, 8.4, 12.4, 17.0, 24, 24, 24, 17.1, 12.5, 8.3, 2.8, 0] },
        { name: "Edinburgh (56.0° N)", values: [8.0, 10.1, 12.3, 14.7, 16.7, 17.6, 16.7, 14.7, 12.3, 10.0, 7.9, 7.0] },
        { name: "Singapore (1.3° N)", values: [12.1, 12.1, 12.1, 12.2, 12.2, 12.2, 12.2, 12.2, 12.1, 12.1, 12.1, 12.1] },
      ],
    },
    note: "Tromsø's 24 hours are the midnight sun, and its 0 is the polar night, when the Sun doesn't rise at all.",
    sources: [
      { name: "US Naval Observatory: Sun data for Tromsø, 21 June 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=69.6492,18.9553&tz=0" },
      { name: "Sunrise-Sunset.org: day length in Edinburgh, 21 June 2026", url: "https://api.sunrise-sunset.org/json?lat=55.9533&lng=-3.1883&date=2026-06-21&formatted=0" },
      { name: "timeanddate.com: Sun in Tromsø, June 2026", url: "https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026" },
      { name: "timeanddate.com: Sun in Edinburgh, June 2026", url: "https://www.timeanddate.com/sun/uk/edinburgh?month=6&year=2026" },
    ],
  },
  "spline-area": {
    copy: {
      caption: "Moonlight in December 2026, full on Christmas Eve",
      source: ["NASA JPL", "timeanddate.com"],
      xAxis: "Day of December 2026",
      yAxis: "Moon's disk lit",
      suffix: "%",
      range: { min: 0, max: 100, steps: 4 },
    },
    data: {
      kind: "categorical",
      categories: Array.from({ length: 31 }, (_, i) => String(i + 1)),
      series: [
        {
          name: "Disk lit",
          values: [
            52.9, 42.1, 32.0, 22.8, 15.0, 8.6, 4.0, 1.2, 0.2, 1.0, 3.5, 7.7, 13.5, 20.5, 28.7, 37.9, 47.7, 57.9, 68.2, 77.9, 86.6, 93.5, 98.1, 99.9, 98.6, 94.3, 87.6, 78.9,
            69.0, 58.5, 48.0,
          ],
        },
      ],
    },
    note: "Values are for 00:00 UT each day. The full Moon of 24 December is the closest of 2026, about 356,700 km away.",
    sources: [
      {
        name: "NASA JPL Horizons: the Moon, December 2026",
        url: "https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='301'&CENTER='500@399'&START_TIME='2026-12-01'&STOP_TIME='2026-12-31'&STEP_SIZE='1%20d'&QUANTITIES='10,20'",
      },
      { name: "timeanddate.com: Moon in London, December 2026", url: "https://www.timeanddate.com/moon/uk/london?month=12&year=2026" },
      { name: "timeanddate.com: Moon distances in 2026", url: "https://www.timeanddate.com/astronomy/moon/distance.html?year=2026&n=0" },
      { name: "US Naval Observatory: Moon phases in 2026", url: "https://aa.usno.navy.mil/api/moon/phases/year?year=2026" },
    ],
  },
  "multi-series-spline-area": {
    copy: { caption: "Finland's visitors from abroad peak in December", source: ["Statistics Finland", "Eurostat"], xAxis: "Month (2025)", yAxis: "Nights spent", suffix: "K" },
    data: {
      kind: "categorical",
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [
        { name: "Finnish residents", values: [922, 1124, 1217, 1152, 1174, 1743, 2529, 1593, 1326, 1312, 1063, 951] },
        { name: "Visitors from abroad", values: [681, 710, 609, 317, 422, 590, 726, 763, 481, 396, 503, 989] },
      ],
    },
    note: "Thousands of nights in accommodation establishments. Stays with friends and in private cottages are left out.",
    sources: [
      {
        name: "Statistics Finland: monthly nights spent, table 11iz",
        url: "https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__matk/statfin_matk_pxt_11iz.px/",
      },
      {
        name: "Eurostat: nights spent at tourist accommodation, monthly",
        url: "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/tour_occ_nim?format=JSON&lang=EN&geo=FI&unit=NR&nace_r2=I551-I553&c_resid=DOM&c_resid=FOR&sinceTimePeriod=2025-01",
      },
    ],
  },
  "stepped-line": {
    copy: {
      caption: "Pole vault records, one centimeter at a time",
      source: ["World Athletics", "Olympedia"],
      xAxis: "Year (record at year end)",
      yAxis: "Height",
      suffix: " m",
      range: { min: 5.9, max: 6.4, steps: 5 },
    },
    data: {
      kind: "categorical",
      categories: ["2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
      series: [
        { name: "World record", values: [6.16, 6.16, 6.16, 6.16, 6.16, 6.16, 6.18, 6.18, 6.21, 6.23, 6.26, 6.3, 6.31] },
        { name: "Olympic record", values: [5.97, 5.97, 6.03, 6.03, 6.03, 6.03, 6.03, 6.03, 6.03, 6.03, 6.25, 6.25, 6.25] },
      ],
    },
    note: "Each value is the record on 31 December. In 2025 the world record rose four times, from 6.26 m to 6.30 m.",
    sources: [
      {
        name: "Sky Sports: the 15th world record",
        url: "https://www.skysports.com/more-sports/athletics/news/29876/13519023/mondo-duplantis-pole-vaulter-sets-15th-world-record-as-he-registers-jump-of-6-31m-in-sweden",
      },
      { name: "World Athletics: world pole vault record in Uppsala", url: "https://worldathletics.org/news/report/duplantis-breaks-world-pole-vault-record-in-uppsala" },
      { name: "Wikipedia: men's pole vault world record progression", url: "https://en.wikipedia.org/wiki/Men%27s_pole_vault_world_record_progression" },
      { name: "Olympedia: Olympic record progression, men's pole vault", url: "https://www.olympedia.org/records/event_name/75" },
      { name: "Wikipedia: men's pole vault at Rio 2016", url: "https://en.wikipedia.org/wiki/Athletics_at_the_2016_Summer_Olympics_%E2%80%93_Men%27s_pole_vault" },
    ],
  },
  "log-axis-line": {
    copy: { caption: "Record digits: π against the largest Mersenne prime", source: ["MacTutor", "GIMPS"], xAxis: "Year (record at year end)", yAxis: "Digits (log scale)", scale: true },
    data: {
      kind: "categorical",
      categories: ["1950", "1960", "1970", "1980", "1990", "2000", "2010", "2020", "2025"],
      series: [
        { name: "Digits of π computed", values: [2037, 16167, 500000, 1001250, 1073740799, 206158430000, 5000000000000, 50000000000000, 314000000000000] },
        { name: "Digits of the largest known Mersenne prime", values: [39, 969, 3376, 13395, 65050, 2098960, 12978189, 24862048, 41024320] },
      ],
    },
    note: "Each value is the record on 31 December, and 2025 is the latest. Every prime here is a Mersenne prime, one less than a power of two.",
    sources: [
      { name: "MacTutor: A chronology of π", url: "https://mathshistory.st-andrews.ac.uk/HistTopics/Pi_chronology/" },
      { name: "Wikipedia: Chronology of computation of π", url: "https://en.wikipedia.org/wiki/Chronology_of_computation_of_%CF%80" },
      { name: "Alexander Yee: y-cruncher records", url: "https://www.numberworld.org/y-cruncher/" },
      { name: "GIMPS: List of known Mersenne primes", url: "https://www.mersenne.org/primes/" },
      { name: "PrimePages: Mersenne primes", url: "https://t5k.org/mersenne/index.html" },
    ],
  },
  "inverse-line": {
    copy: {
      caption: "Olympic 100 m freestyle: winning times",
      source: ["Olympedia", "Wikipedia"],
      xAxis: "Olympic Games",
      yAxis: "Winning time, faster is higher",
      suffix: " s",
      range: { min: 45, max: 55, steps: 5 },
    },
    data: {
      kind: "categorical",
      categories: ["2000", "2004", "2008", "2012", "2016", "2020", "2024"],
      series: [
        { name: "Men", values: [48.3, 48.17, 47.21, 47.52, 47.58, 47.02, 46.4] },
        { name: "Women", values: [53.83, 53.84, 53.12, 53.0, 52.7, 51.96, 52.16] },
      ],
    },
    note: "The men's 46.40 s in Paris was a world record. Tokyo 2020 took place in 2021, and in 2016 two women tied for gold.",
    sources: [
      { name: "Olympedia: men's 100 m freestyle, Paris 2024", url: "https://www.olympedia.org/results/2001516" },
      { name: "Olympedia: women's 100 m freestyle, Paris 2024", url: "https://www.olympedia.org/results/2001688" },
      { name: "Wikipedia: 100 metre freestyle", url: "https://en.wikipedia.org/wiki/100_metre_freestyle" },
    ],
  },
  "inverse-area": {
    copy: { caption: "Around the world under sail, in days", source: ["Vendée Globe", "bateaux.com"], xAxis: "Vendée Globe (year of finish)", yAxis: "Days, fewer is higher", suffix: " days" },
    data: {
      kind: "categorical",
      categories: ["1993", "1997", "2001", "2005", "2009", "2013", "2017", "2021", "2025"],
      series: [
        { name: "Solo race winner", values: [110.1, 105.9, 93.2, 87.4, 84.1, 78.1, 74.1, 80.2, 64.8] },
        { name: "Crewed record", values: [79.3, 71.6, 71.6, 50.7, 50.7, 45.6, 41.0, 41.0, 41.0] },
      ],
    },
    note: "The solo race is the Vendée Globe, sailed alone without stopping. The crewed record is the Jules Verne Trophy as it stood at the end of each year.",
    sources: [
      { name: "Vendée Globe: key figures", url: "https://vendeeglobe.org/en/key-figures" },
      { name: "Larousse: Vendée Globe", url: "https://www.larousse.fr/encyclopedie/divers/Vend%C3%A9e_Globe/184337" },
      { name: "Yacht: Vendée Globe in numbers", url: "https://www.yacht.de/en/regatta/vendee-globe/vendee-globe-who-was-fast-efficient-or-both-the-numbers-show-it/" },
      { name: "Wikipedia: 2020–2021 Vendée Globe", url: "https://en.wikipedia.org/wiki/2020%E2%80%932021_Vend%C3%A9e_Globe" },
      { name: "bateaux.com: history of the Jules Verne Trophy", url: "https://www.bateaux.com/article/21844/histoire-trophee-jules-verne" },
      { name: "Wikipedia: Jules Verne Trophy", url: "https://en.wikipedia.org/wiki/Jules_Verne_Trophy" },
      {
        name: "Yachting World: the 2026 round-the-world record",
        url: "https://www.yachtingworld.com/all-latest-posts/around-the-world-record-broken-sodebo-takes-jules-verne-trophy-in-40d-10h-45m-161810",
      },
    ],
  },
  "trend-zones": {
    copy: {
      caption: "Beijing's air: from 89.5 to 27 µg/m³",
      source: ["Beijing environment bureau", "Caixin"],
      xAxis: "Year",
      yAxis: "Annual mean PM2.5, lower is better",
      suffix: " µg/m³",
      range: { min: 0, max: 100, steps: 4 },
    },
    data: {
      kind: "categorical",
      categories: ["2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"],
      series: [{ name: "Annual mean PM2.5", values: [89.5, null, null, null, 58, null, null, 38, 33, 30, 32, null, 27.0] }],
      target: { value: 35, label: "the standard" },
    },
    note: "China's national standard for these years was 35 µg/m³, the same as the WHO's first interim target. Since March 2026 the limit is 30 µg/m³. Years without a value weren't checked, so the line joins across them.",
    sources: [
      { name: "China Daily: the 2026 air quality standard", url: "https://www.chinadaily.com.cn/a/202602/26/WS699fb3d9a310d6866eb3a594.html" },
      { name: "ScienceDirect: the 2026 revision of the standard", url: "https://www.sciencedirect.com/science/article/pii/S2666675826002109" },
      {
        name: "Beijing environment bureau: 2025 state of the environment",
        url: "https://sthjj.beijing.gov.cn/bjhrb/index/xxgk69/sthjlyzwg/1718880/1718881/1718882/743964860/2026061514221785161.pdf",
      },
      {
        name: "Caixin Global: Beijing's best-ever skies, 2025",
        url: "https://www.caixinglobal.com/2026-01-05/china-moves-to-tighten-air-quality-standards-as-beijing-reports-best-ever-skies-102400389.html",
      },
      { name: "Caixin Global: record low, 2022", url: "https://www.caixinglobal.com/2023-01-06/beijings-key-air-pollution-measure-hits-record-low-101986186.html" },
      { name: "The Peninsula (Xinhua): good air in 2023", url: "https://thepeninsulaqatar.com/article/03/01/2024/beijing-embraces-good-air-quality-in-2023" },
      { name: "Al Jazeera (Reuters): the standard met, 2021", url: "https://www.aljazeera.com/news/2022/1/4/beijing-meets-national-air-quality-standards-for-first-time" },
      { name: "China Daily: lowest since 2013, 2020", url: "https://global.chinadaily.com.cn/a/202101/05/WS5ff3bf1fa31024ad0baa0736.html" },
      { name: "The Financial Express (AFP): best in five years, 2017", url: "https://today.thefinancialexpress.com.bd/world/beijing-records-best-air-quality-in-five-years-1515004917?amp=true" },
      { name: "Beijing government: 2021 to 2023", url: "https://english.beijing.gov.cn/specials/livablegreenbeijing/livablegreennews/202401/t20240104_3525383.html" },
      { name: "Beijing government: below 30 for the first time", url: "https://english.beijing.gov.cn/specials/livablegreenbeijing/livablegreennews/202601/t20260105_4400731.html" },
      { name: "UNEP: 20 years of air pollution control in Beijing", url: "https://www.ccacoalition.org/resources/review-20-years-air-pollution-control-beijing" },
      { name: "WHO: ambient air quality and health", url: "https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health" },
    ],
  },
  "100-stacked-area": {
    copy: { caption: "How the UK's electricity mix changed", source: ["DESNZ", "Ember"], xAxis: "Year", yAxis: "Share of generation", suffix: " TWh" },
    data: UK_MIX,
    note: "Each share is that year's generation from the source divided by the year's total. Renewables passed half of all generation in 2025.",
    sources: UK_SOURCES,
  },
  "control-chart": {
    copy: { caption: "The great aurora of May 2024", source: ["GFZ Potsdam", "NOAA SWPC"], xAxis: "Day (UTC)", yAxis: "Daily Ap index", range: { min: 0, max: 300, steps: 6 } },
    data: {
      kind: "categorical",
      categories: ["30 Apr", "1 May", "2 May", "3 May", "4 May", "5 May", "6 May", "7 May", "8 May", "9 May", "10 May", "11 May"],
      series: [{ name: "Daily Ap index", values: [13, 7, 42, 8, 5, 10, 16, 6, 5, 5, 105, 271] }],
    },
    note: "The first ten days set the mean and the limits, three standard deviations either side. The lower limit falls below zero, so it isn't drawn.",
    sources: [
      { name: "GFZ Potsdam: definitive Ap index", url: "https://kp.gfz.de/app/json/?start=2024-04-30T00:00:00Z&end=2024-05-11T23:59:59Z&index=Ap" },
      {
        name: "NOAA SWPC via NCEI: daily space weather indices, 11 May 2024",
        url: "https://www.ngdc.noaa.gov/stp/space-weather/swpc-products/daily_reports/space_weather_indices/2024/05/20240511dayind.txt",
      },
    ],
  },
  "line-with-legend-highlight": {
    copy: { caption: "Grand Slam singles titles, the record race", source: ["Reuters", "Wikipedia"], xAxis: "Year (titles at year end)", yAxis: "Grand Slam singles titles" },
    data: {
      kind: "categorical",
      categories: ["2003", "2007", "2011", "2015", "2019", "2023"],
      series: [
        { name: "Roger Federer", values: [1, 12, 16, 17, 20, 20] },
        { name: "Rafael Nadal", values: [0, 3, 10, 14, 19, 22] },
        { name: "Novak Djokovic", values: [0, 0, 4, 10, 16, 24] },
        { name: "Serena Williams", values: [6, 8, 13, 21, 23, 23] },
      ],
    },
    note: "Each value is the career total at the end of the year. A flat stretch means no new titles in those years.",
    sources: [
      { name: "Reuters via Khaleej Times: the race to 20 titles", url: "https://www.khaleejtimes.com/sports/tennis/timeline-federer-nadal-and-djokovics-race-to-20-grand-slam-titles" },
      { name: "ATP Tour: Grand Slam records and stats", url: "https://www.atptour.com/en/news/grand-slams-tournaments-records-stats" },
      {
        name: "ESPN Deportes: the 23 Grand Slam titles of Serena Williams",
        url: "https://espndeportes.espn.com/tenis/nota/_/id/10806834/uno-por-uno-los-23-titulos-de-grand-slam-de-serena-williams",
      },
      { name: "Wikipedia: Grand Slam men's singles champions", url: "https://en.wikipedia.org/wiki/List_of_Grand_Slam_men%27s_singles_champions" },
      { name: "Wikipedia: Grand Slam women's singles champions", url: "https://en.wikipedia.org/wiki/List_of_Grand_Slam_women%27s_singles_champions" },
    ],
  },
  "line-with-missing-data": {
    copy: {
      caption: "Sunrise in Narvik, none in midsummer or midwinter",
      source: ["US Naval Observatory", "Sunrise-Sunset.org"],
      xAxis: "First day of the month, 2026",
      yAxis: "Sunrise, Norwegian time (hour)",
      range: { min: 0, max: 12, steps: 4 },
    },
    data: {
      kind: "categorical",
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [{ name: "Hour of sunrise", values: [null, 9.2, 7.2, 6.0, 3.7, null, null, 3.0, 5.2, 7.1, 8.1, 10.7] }],
      detail: {
        head: "Sunrise",
        values: ["No sunrise: polar night", "09:13", "07:12", "05:59", "03:43", "No sunset: midnight sun", "No sunset: midnight sun", "02:57", "05:14", "07:03", "08:05", "10:44"],
      },
    },
    note: "Narvik lies north of the Arctic Circle. On 1 January the Sun doesn't rise, and on 1 June and 1 July it doesn't set, so those days have no sunrise.",
    sources: [
      { name: "US Naval Observatory: Sun data for Narvik, 1 February 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-02-01&coords=68.4385,17.4272&tz=0" },
      { name: "Sunrise-Sunset.org: sunrise in Narvik, 1 February 2026", url: "https://api.sunrise-sunset.org/json?lat=68.4385&lng=17.4272&date=2026-02-01&formatted=0" },
    ],
  },
} satisfies Record<string, Real<RealData>>;
