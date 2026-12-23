import type { Categorical, Real } from "@/lib/real-data/types";

/** One dot per person: each group's ages, and the names in the same order. */
interface Swarm {
  groups: readonly string[];
  ages: readonly (readonly number[])[];
  names: readonly (readonly string[])[];
}

/** One reading per day for each month: the direction the wind came from in degrees, and its speed in km/h. */
interface Winds {
  seasons: readonly { name: string; readings: readonly (readonly [number, number])[] }[];
}

/** One value per ISO week, 52 to a year, from the first week of `start`. */
interface Weekly {
  start: number;
  weeks: readonly number[];
}

/** A count out of a small round total, and the share it stands for. */
interface Count {
  total: number;
  highlighted: number;
  share: number;
  /** The counted group and the rest, as the legend names them. */
  label: string;
  rest: string;
  /** What each icon stands for, and what the counted ones have in common, for the headline "4 of 40 people are left-handed". */
  unit: string;
  trait: string;
}

/**
 * Real data for the creative demos drawn with radar, scatter and Drag Node charts, keyed by slug. Only the creative
 * builders import it, so it loads with them. Every number and source comes from `docs/real-world-data/custom.md`.
 */
export const CUSTOM_CREATIVE = {
  "nightingale-rose": {
    copy: { caption: "Sunshine hours in Abisko, Arctic Sweden", source: ["SMHI", "NOAA NCEI"], category: "Month", suffix: " h" },
    data: {
      kind: "categorical",
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [{ name: "Sunshine", values: [0, 38, 124, 173, 226, 232, 217, 161, 102, 64, 3, 0] }],
    },
    note: "Each month is the average of the 30 years from 1991 to 2020, in whole hours.",
    sources: [
      { name: "SMHI: monthly climate report, January 2025", url: "https://www.smhi.se/pd/klimat/pdf_stats/month/SMHI_vov_precipitation_sunshine_jan25.pdf" },
      { name: "SMHI: annual climate report 2025", url: "https://www.smhi.se/pd/klimat/pdf_stats/year/SMHI_vov_precipitation_sunshine_25.pdf" },
      {
        name: "NOAA NCEI: WMO climate normals 1991 to 2020, Abisko",
        url: "https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/1.1/data/0-data/Region-6-WMO-Normals-9120/Sweden/CSV/Abisko_Aut_02022.csv",
      },
      {
        name: "Deutscher Wetterdienst: sunshine normals 1991 to 2020",
        url: "https://opendata.dwd.de/climate_environment/CDC/observations_global/CLIMAT/multi_annual/sunshine_duration/1991_2020.txt",
      },
    ],
  } satisfies Real<Categorical>,
  "parliament-chart": {
    copy: { caption: "Every National Olympic Committee, by continent", source: ["IOC", "continental Olympic associations"], category: "Continent" },
    data: {
      kind: "categorical",
      categories: ["Africa", "Americas", "Asia", "Europe", "Oceania"],
      series: [{ name: "Committees", values: [54, 41, 44, 50, 17] }],
    },
    note: "Each continent counts the committees on the IOC's list of 206. The Olympic Council of Asia also counts Macau, which is not on that list.",
    sources: [
      { name: "IOC: National Olympic Committees", url: "https://www.olympics.com/ioc/national-olympic-committees" },
      { name: "European Olympic Committees: members", url: "https://www.eurolympic.org/enocs/" },
      { name: "Panam Sports: member committees", url: "https://www.panamsports.org/comites-olimpicos-nacionales/miembros/" },
      { name: "Olympic Council of Asia", url: "https://oca.asia/" },
      { name: "Oceania National Olympic Committees", url: "https://www.oceanianoc.org/" },
      { name: "ANOCA: 54 National Olympic Committees", url: "https://africaolympic.com/?p=6462" },
      { name: "Olympedia: ANOCA", url: "https://www.olympedia.org/organizations/290" },
      { name: "Wikipedia: National Olympic Committee", url: "https://en.wikipedia.org/wiki/National_Olympic_Committee" },
    ],
  } satisfies Real<Categorical>,
  "beeswarm-plot": {
    copy: { caption: "How old Nobel laureates are on award day", source: ["Nobel Prize API", "Wikidata"], xAxis: "Prize", yAxis: "Age on award day", category: "Prize" },
    data: {
      groups: ["Physics", "Chemistry", "Medicine", "Economics"],
      ages: [
        [
          52, 36, 52, 44, 41, 68, 68, 81, 84, 85, 54, 60, 56, 72, 82, 65, 73, 85, 81, 77, 96, 74, 59,
          84, 77, 53, 89, 68, 55, 90, 90, 73, 75, 80, 77, 82, 61, 65, 91, 77, 83, 72, 67, 82,
        ],
        [
          79, 75, 80, 70, 69, 57, 83, 66, 73, 54, 51, 61, 77, 69, 69, 72, 74, 65, 75, 77, 72, 62, 77,
          67, 97, 77, 71, 51, 56, 53, 53, 56, 68, 81, 62, 80, 78, 62, 48, 39, 74, 88, 60, 95, 76,
        ],
        [
          85, 53, 70, 68, 79, 50, 63, 64, 57, 75, 51, 52, 85, 80, 84, 71, 72, 73, 68, 70, 76, 62, 65,
          63, 85, 71, 68, 66, 54, 67, 68, 64, 71, 72, 64, 65, 74, 55, 71, 73,
        ],
        [
          70, 71, 62, 68, 69, 60, 89, 74, 61, 67, 61, 70, 68, 67, 72, 77, 63, 58, 47, 55, 72, 83, 65,
          61, 58, 68, 69, 67, 77, 57, 61, 64, 79, 69, 79, 83, 71,
        ],
      ],
      names: [
        [
          "Andre Geim", "Konstantin Novoselov", "Saul Perlmutter", "Brian P. Schmidt", "Adam G. Riess", "Serge Haroche",
          "David J. Wineland", "François Englert", "Peter Higgs", "Isamu Akasaki", "Hiroshi Amano", "Shuji Nakamura",
          "Takaaki Kajita", "Arthur B. McDonald", "David J. Thouless", "F. Duncan M. Haldane", "J. Michael Kosterlitz", "Rainer Weiss",
          "Barry C. Barish", "Kip S. Thorne", "Arthur Ashkin", "Gérard Mourou", "Donna Strickland", "James Peebles",
          "Michel Mayor", "Didier Queloz", "Roger Penrose", "Reinhard Genzel", "Andrea Ghez", "Syukuro Manabe",
          "Klaus Hasselmann", "Giorgio Parisi", "Alain Aspect", "John Clauser", "Anton Zeilinger", "Pierre Agostini",
          "Ferenc Krausz", "Anne L’Huillier", "John J. Hopfield", "Geoffrey Hinton", "John Clarke", "Michel H. Devoret",
          "John M. Martinis", "Francis Halzen",
        ],
        [
          "Richard F. Heck", "Ei-ichi Negishi", "Akira Suzuki", "Dan Shechtman", "Robert J. Lefkowitz", "Brian Kobilka",
          "Martin Karplus", "Michael Levitt", "Arieh Warshel", "Eric Betzig", "Stefan W. Hell", "William E. Moerner",
          "Tomas Lindahl", "Paul Modrich", "Aziz Sancar", "Jean-Pierre Sauvage", "Sir J. Fraser Stoddart", "Bernard L. Feringa",
          "Jacques Dubochet", "Joachim Frank", "Richard Henderson", "Frances H. Arnold", "George P. Smith", "Sir Gregory P. Winter",
          "John B. Goodenough", "M. Stanley Whittingham", "Akira Yoshino", "Emmanuelle Charpentier", "Jennifer A. Doudna", "Benjamin List",
          "David W.C. MacMillan", "Carolyn Bertozzi", "Morten Meldal", "K. Barry Sharpless", "Moungi Bawendi", "Louis Brus",
          "Aleksey Yekimov", "David Baker", "Demis Hassabis", "John Jumper", "Susumu Kitagawa", "Richard Robson",
          "Omar M. Yaghi", "Henri B. Kagan", "Kenso Soai",
        ],
        [
          "Robert G. Edwards", "Bruce A. Beutler", "Jules A. Hoffmann", "Ralph M. Steinman", "Sir John B. Gurdon", "Shinya Yamanaka",
          "James E. Rothman", "Randy W. Schekman", "Thomas C. Südhof", "John O'Keefe", "May-Britt Moser", "Edvard I. Moser",
          "William C. Campbell", "Satoshi Ōmura", "Tu Youyou", "Yoshinori Ohsumi", "Jeffrey C. Hall", "Michael Rosbash",
          "Michael W. Young", "James P. Allison", "Tasuku Honjo", "William G. Kaelin Jr", "Sir Peter J. Ratcliffe", "Gregg L. Semenza",
          "Harvey J. Alter", "Michael Houghton", "Charles M. Rice", "David Julius", "Ardem Patapoutian", "Svante Pääbo",
          "Katalin Karikó", "Drew Weissman", "Victor Ambros", "Gary Ruvkun", "Mary E. Brunkow", "Fred Ramsdell",
          "Shimon Sakaguchi", "Karl Deisseroth", "Peter Hegemann", "Georg Nagel",
        ],
        [
          "Peter A. Diamond", "Dale T. Mortensen", "Christopher A. Pissarides", "Thomas J. Sargent", "Christopher A. Sims", "Alvin E. Roth",
          "Lloyd S. Shapley", "Eugene F. Fama", "Lars Peter Hansen", "Robert J. Shiller", "Jean Tirole", "Angus Deaton",
          "Oliver Hart", "Bengt Holmström", "Richard H. Thaler", "William D. Nordhaus", "Paul M. Romer", "Abhijit Banerjee",
          "Esther Duflo", "Michael Kremer", "Paul R. Milgrom", "Robert B. Wilson", "David Card", "Joshua D. Angrist",
          "Guido W. Imbens", "Ben Bernanke", "Douglas Diamond", "Philip Dybvig", "Claudia Goldin", "Daron Acemoglu",
          "Simon Johnson", "James A. Robinson", "Joel Mokyr", "Philippe Aghion", "Peter Howitt", "Robert E. Hall",
          "Michael Woodford",
        ],
      ],
    },
    note: "Ages are counted on 10 December of the award year, the day of the ceremony. The laureates are from 2010 to 2026.",
    sources: [
      { name: "Nobel Prize API: physics laureates", url: "https://api.nobelprize.org/2.1/laureates?nobelPrizeYear=2010&yearTo=2026&nobelPrizeCategory=phy&limit=300" },
      { name: "Nobel Prize API: chemistry laureates", url: "https://api.nobelprize.org/2.1/laureates?nobelPrizeYear=2010&yearTo=2026&nobelPrizeCategory=che&limit=300" },
      { name: "Nobel Prize API: medicine laureates", url: "https://api.nobelprize.org/2.1/laureates?nobelPrizeYear=2010&yearTo=2026&nobelPrizeCategory=med&limit=300" },
      { name: "Nobel Prize API: economics laureates", url: "https://api.nobelprize.org/2.1/laureates?nobelPrizeYear=2010&yearTo=2026&nobelPrizeCategory=eco&limit=300" },
      { name: "Wikidata: laureates' dates of birth", url: "https://query.wikidata.org/sparql" },
      { name: "Nobel Prize: John B. Goodenough, facts", url: "https://www.nobelprize.org/prizes/chemistry/2019/goodenough/facts/" },
      { name: "Nobel Prize: Konstantin Novoselov, facts", url: "https://www.nobelprize.org/prizes/physics/2010/novoselov/facts/" },
    ],
  } satisfies Real<Swarm>,
  "polar-scatter": {
    copy: { caption: "Mumbai's winds, December versus July 2025", source: ["Iowa Environmental Mesonet", "Meteostat"], suffix: " km/h" },
    data: {
      seasons: [
        {
          name: "December 2025",
          readings: [
            [68, 10], [67, 9], [65, 10], [65, 11], [65, 10], [66, 12], [76, 10], [75, 10], [73, 9], [65, 9], [80, 10], [116, 11],
            [111, 10], [102, 11], [90, 10], [96, 13], [94, 11], [108, 9], [96, 11], [85, 11], [111, 13], [91, 11], [75, 11], [91, 14],
            [107, 11], [91, 9], [105, 10], [110, 10], [97, 10], [131, 10], [344, 10],
          ],
        },
        {
          name: "July 2025",
          readings: [
            [253, 19], [257, 19], [246, 21], [242, 21], [249, 22], [245, 24], [239, 21], [237, 20], [246, 18], [242, 19], [249, 19], [255, 20],
            [260, 18], [247, 18], [268, 16], [260, 18], [267, 15], [262, 16], [255, 17], [229, 12], [190, 9], [241, 12], [250, 13], [242, 17],
            [261, 20], [262, 25], [252, 27], [243, 25], [246, 24], [238, 20], [236, 22],
          ],
        },
      ],
    },
    note: "Each dot is one day at Mumbai airport: the mean direction the wind came from and its mean speed. Calm reports count towards the speed only.",
    sources: [
      { name: "Iowa Environmental Mesonet: METAR archive", url: "https://mesonet.agron.iastate.edu/request/download.phtml?network=IN__ASOS" },
      { name: "Meteostat: Bombay / Santacruz", url: "https://meteostat.net/en/station/43003" },
      {
        name: "NOAA NCEI: hourly observations, Mumbai airport, 2025",
        url: "https://www.ncei.noaa.gov/oa/global-historical-climatology-network/hourly/access/by-year/2025/psv/GHCNh_INI0000VABB_2025.psv",
      },
      {
        name: "India Meteorological Department: the monsoon winds",
        url: "https://mausam.imd.gov.in/responsive/pdf_viewer_css/met1/Chapter-1%20page%205-9/Chapter-1%20page%205-9.pdf",
      },
    ],
  } satisfies Real<Winds>,
  "spiral-plot": {
    copy: { caption: "Five years of weekly temperatures in De Bilt", source: ["KNMI", "NOAA NCEI"], suffix: "°C" },
    data: {
      start: 2021,
      weeks: [
        1.8, 3, 5.4, 3.3, 3.8, -4.3, 8.2, 9.4, 3.5, 6.6, 5.2, 7.6, 9.4,
        4.7, 5.6, 8, 8.2, 9.6, 12.3, 11.5, 11.8, 18.4, 18, 20.5, 16.2, 17.1,
        17.8, 19, 18.2, 17.2, 16.6, 17.7, 16.9, 16.7, 16.3, 18.2, 15.9, 15, 13.5,
        11.4, 11.1, 11, 12.1, 7.8, 9, 8.6, 4.5, 5.1, 4.6, 8, 1, 10.5,
        5.2, 3.5, 4.8, 5.8, 7.1, 6.4, 8.5, 5.6, 4.2, 7.9, 7.7, 9.5, 4.6,
        7.6, 11.3, 12.5, 8.6, 11.9, 15.8, 16.5, 13.6, 14.2, 16.1, 17.6, 18.1, 17.6,
        16.8, 18.5, 21.3, 18.3, 19, 21.9, 19.8, 20.1, 18.7, 18.1, 14.6, 11.9, 11,
        12.5, 11.4, 13.1, 15.1, 11.5, 10.5, 6.3, 7.2, 4.3, 2.5, -2.7, 8.8, 9.4,
        9.6, 8.2, 1.4, 2.7, 7.5, 3.3, 7.5, 5.7, 3.3, 2.6, 9.4, 10, 8.3,
        7.1, 9.3, 10.1, 8.7, 12.7, 14.5, 12.8, 13.8, 14.3, 19.1, 21.2, 21.3, 18.1,
        18.9, 19.7, 17, 17.2, 16.4, 17.7, 19.6, 18.2, 15.4, 21, 17.4, 15.8, 16.3,
        16.2, 14.9, 11.1, 10.8, 10.6, 8.3, 9.4, 7, 1.1, 4.2, 8.1, 9.2, 9,
        6.4, -0.1, 0.6, 7.3, 8, 8.1, 9.8, 7.7, 7.5, 6.8, 9.9, 9.5, 9.2,
        13, 13.8, 7.3, 8, 14.3, 15.3, 17.4, 15.4, 14.6, 13.6, 13.3, 16.3, 20.4,
        15.4, 17.2, 19.8, 18.6, 20.2, 20.4, 20.7, 17.8, 18.8, 20.5, 12.3, 16.5, 13.4,
        10.2, 11.9, 13.5, 12.3, 10.8, 6.7, 8.7, 4.9, 6.7, 7, 4.5, 8, 4.9,
        4.5, 3, 1.6, 3.3, 4.3, 3.2, 1.6, 5.7, 6.1, 6.7, 4.5, 10.2, 8.2,
        10.7, 10.5, 11.2, 11.5, 15, 12.8, 14.5, 12.9, 16.1, 14.9, 18.6, 19.4, 19.9,
        20.7, 18.2, 19.6, 18.7, 17.6, 18, 20.6, 16.8, 17.9, 17.7, 15, 16.7, 11.7,
        11.6, 14.1, 12, 11.4, 10.5, 11.1, 9.6, 3.2, 6.2, 7.2, 9.6, 7.9, 1.3,
      ],
    },
    note: "Each dot is the mean of seven daily means for one ISO week, from 4 January 2021 to 28 December 2025.",
    sources: [
      { name: "KNMI: daily weather data", url: "https://www.knmi.nl/nederland-nu/klimatologie/daggegevens" },
      { name: "NOAA NCEI: Global Surface Summary of the Day", url: "https://registry.opendata.aws/noaa-gsod/" },
      {
        name: "NOAA NCEI: hourly observations, De Bilt, 2025",
        url: "https://www.ncei.noaa.gov/oa/global-historical-climatology-network/hourly/access/by-year/2025/psv/GHCNh_NLI0000EHDB_2025.psv",
      },
      { name: "Ogimet: De Bilt weather reports, 30 August to 2 September 2025", url: "https://www.ogimet.com/cgi-bin/getsynop?block=06260&begin=202508300000&end=202509022300" },
      {
        name: "Deutscher Wetterdienst: monthly means for De Bilt",
        url: "https://opendata.dwd.de/climate_environment/CDC/observations_global/CLIMAT/monthly/qc/air_temperature_mean/recent/06260.txt",
      },
    ],
  } satisfies Real<Weekly>,
  pictogram: {
    copy: { caption: "About 1 in 10 people is left-handed", source: ["Psychological Bulletin", "Scientific Reports"], category: "Hand", suffix: "%" },
    data: { total: 40, highlighted: 4, share: 10, label: "Left-handed", rest: "Right-handed or both", unit: "people", trait: "are left-handed" },
    note: "A review of 200 studies puts it at 10.6%, and UK Biobank's 331,037 adults at 9.6%. Each icon stands for 1 in 40 people.",
    sources: [
      {
        name: "Papadatou-Pastou et al. (Psychological Bulletin, 2020): human handedness, a meta-analysis",
        url: "https://research-repository.st-andrews.ac.uk/bitstream/handle/10023/19889/Papadatou_Pastou_2020_Prevalence_of_left_handedness_PB_AAM.pdf?sequence=1",
      },
      { name: "de Kovel and Francks (Scientific Reports, 2019): hand preference in UK Biobank", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6461639/" },
    ],
  } satisfies Real<Count>,
} satisfies Record<string, Real>;
