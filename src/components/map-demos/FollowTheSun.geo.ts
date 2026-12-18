/**
 * Geography for Follow the sun: the FusionMaps world map with countries, the time zone
 * each country runs on, and the sun.
 *
 * FusionMaps ships no projection with its map definitions, so this one was fitted.
 * `worldwithcountries` is a Miller cylindrical projection in a 2560 by 1120 base space,
 * running from 170° W to 190° E (so Chukotka sits east of the date line). The fit uses
 * 60 coastline extremes and small islands; the error is about 2 base units (a third of a degree).
 * Pacific islands east of 190° are drawn in a strip on the right, out of position, so the
 * page shows only the 360° window.
 */

export const MAP_ALIAS = "worldwithcountries";
export const MAP_TYPE = "maps/worldwithcountries";

/** Base size of the map definition. */
export const BASE_W = 2560;
export const BASE_H = 1120;

/** The part of the base space the page shows: 360° of longitude, 84° N to 58° S. */
export const WINDOW = { x: 0, y: 40, w: 2126, h: 1066 };

const K = 5.904;
const X0 = 1003.63;
const Y0 = 725.79;
const WEST = -170;

const RAD = Math.PI / 180;

export interface Point {
  x: number;
  y: number;
}

const miller = (lat: number) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))) / RAD;

/** Longitude folded into the map's 360° window, 170° W to 190° E. */
function mapLon(lon: number): number {
  let l = lon;
  while (l < WEST) l += 360;
  while (l >= WEST + 360) l -= 360;
  return l;
}

/** Latitude and longitude to base units. */
export function project(lat: number, lon: number): Point {
  return { x: X0 + K * mapLon(lon), y: Y0 - K * miller(Math.max(-85, Math.min(85, lat))) };
}

/** Longitude under a base-unit x, -180 to 180. */
export function lonAt(x: number): number {
  return wrap180((x - X0) / K);
}

/** Latitude under a base-unit y. */
export function latAt(y: number): number {
  const m = ((Y0 - y) / K) * RAD;
  return (2.5 * Math.atan(Math.exp(0.8 * m)) - 0.625 * Math.PI) / RAD;
}

/* ---------------------------------------------------------------- sun */

export interface Sun {
  /** Subsolar latitude, the declination. */
  lat: number;
  /** Subsolar longitude, -180 to 180. */
  lon: number;
}

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** Where the sun is overhead at time `t` (UTC ms). Low-precision solar position, good to about 0.1°. */
export function sunAt(t: number): Sun {
  const n = t / 86_400_000 + 2440587.5 - 2451545.0;
  const L = 280.46 + 0.9856474 * n;
  const g = (357.528 + 0.9856003 * n) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda)) / RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / RAD;
  const gmst = 280.46061837 + 360.98564736629 * n;
  return { lat: dec, lon: wrap180(ra - gmst) };
}

/** Sun altitude in degrees at a place. */
export function altitude(sun: Sun, lat: number, lon: number): number {
  const d = sun.lat * RAD;
  const p = lat * RAD;
  const h = (lon - sun.lon) * RAD;
  return Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(h)) / RAD;
}

/** Twilight levels drawn as nested bands: sunset, then civil, nautical and astronomical twilight. */
export const TWILIGHT = [-0.833, -6, -12, -18];

const LAT_TOP = 86;
const LAT_BOTTOM = -64;
const STEP = 2;

/**
 * Where the sun is below `h` degrees, as polygons in base units.
 * On each meridian the dark part is one stretch of latitude; neighbouring meridians are
 * joined into one polygon per unbroken run.
 */
export function darkPolygons(sun: Sun, h: number): Point[][] {
  const A = Math.sin(sun.lat * RAD);
  const s = Math.sin(h * RAD);
  const runs: [lon: number, lo: number, hi: number][][] = [];
  let run: [number, number, number][] | null = null;
  for (let lon = WEST; lon <= WEST + 360 + 1e-9; lon += STEP) {
    const B = Math.cos(sun.lat * RAD) * Math.cos((lon - sun.lon) * RAD);
    const R = Math.hypot(A, B);
    let lo = 0;
    let hi = -1;
    if (R > 1e-9) {
      const ratio = s / R;
      if (ratio >= 1) {
        lo = -90;
        hi = 90;
      } else if (ratio > -1) {
        const w = 90 + Math.asin(ratio) / RAD;
        const c = wrap180(270 - Math.atan2(B, A) / RAD);
        lo = Math.max(-90, c - w);
        hi = Math.min(90, c + w);
      }
    }
    lo = Math.max(LAT_BOTTOM, lo);
    hi = Math.min(LAT_TOP, hi);
    if (hi > lo) {
      if (!run) {
        run = [];
        runs.push(run);
      }
      run.push([lon, lo, hi]);
    } else run = null;
  }
  return runs
    .filter((r) => r.length > 1)
    .map((r) => {
      const top = r.map(([lon, , hi]) => ({ x: X0 + K * lon, y: Y0 - K * miller(hi) }));
      const bottom = r.map(([lon, lo]) => ({ x: X0 + K * lon, y: Y0 - K * miller(lo) })).reverse();
      return [...top, ...bottom];
    });
}

/** SVG path for polygons in base units, rounded to a tenth. */
export function pathOf(polys: Point[][]): string {
  return polys.map((p) => `M${p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join("L")}Z`).join("");
}

/* ---------------------------------------------------------------- countries */

/** Countries that rest on Friday and Saturday. Weekends are simplified: public holidays are ignored. */
const FRI_SAT = new Set(["53", "64", "39", "81", "190", "191", "192", "193", "194", "196", "197", "198", "199", "201", "220", "240", "96", "225", "93"]);
/** Countries that rest on Thursday and Friday. */
const THU_FRI = new Set(["106"]);

export function weekendOf(id: string): [number, number] {
  if (FRI_SAT.has(id)) return [5, 6];
  if (THU_FRI.has(id)) return [4, 5];
  return [6, 0];
}

/**
 * Every entity of the map with the time zone its business day runs on. Countries that span
 * several zones use the zone of their main financial centre, named in `clock`.
 */
export const COUNTRIES: [id: string, name: string, zone: string, clock?: string][] = [
  ["01", "Antigua and Barbuda", "America/Antigua"],
  ["02", "Bahamas", "America/Nassau"],
  ["03", "Barbados", "America/Barbados"],
  ["04", "Belize", "America/Belize"],
  ["05", "Canada", "America/Toronto", "Toronto"],
  ["06", "Costa Rica", "America/Costa_Rica"],
  ["07", "Cuba", "America/Havana"],
  ["08", "Dominica", "America/Dominica"],
  ["09", "Dominican Republic", "America/Santo_Domingo"],
  ["10", "El Salvador", "America/El_Salvador"],
  ["11", "Grenada", "America/Grenada"],
  ["12", "Guatemala", "America/Guatemala"],
  ["13", "Haiti", "America/Port-au-Prince"],
  ["14", "Honduras", "America/Tegucigalpa"],
  ["15", "Jamaica", "America/Jamaica"],
  ["16", "Mexico", "America/Mexico_City", "Mexico City"],
  ["17", "Nicaragua", "America/Managua"],
  ["18", "Panama", "America/Panama"],
  ["19", "St Kitts and Nevis", "America/St_Kitts"],
  ["20", "St Lucia", "America/St_Lucia"],
  ["21", "St Vincent and the Grenadines", "America/St_Vincent"],
  ["22", "Trinidad and Tobago", "America/Port_of_Spain"],
  ["23", "United States", "America/New_York", "New York"],
  ["24", "Greenland", "America/Nuuk", "Nuuk"],
  ["25", "Argentina", "America/Argentina/Buenos_Aires"],
  ["26", "Bolivia", "America/La_Paz"],
  ["27", "Brazil", "America/Sao_Paulo", "São Paulo"],
  ["28", "Chile", "America/Santiago", "Santiago"],
  ["29", "Colombia", "America/Bogota"],
  ["30", "Ecuador", "America/Guayaquil"],
  ["31", "Falkland Islands", "Atlantic/Stanley"],
  ["32", "French Guiana", "America/Cayenne"],
  ["33", "Guyana", "America/Guyana"],
  ["34", "Paraguay", "America/Asuncion"],
  ["35", "Peru", "America/Lima"],
  ["36", "Suriname", "America/Paramaribo"],
  ["37", "Uruguay", "America/Montevideo"],
  ["38", "Venezuela", "America/Caracas"],
  ["39", "Algeria", "Africa/Algiers"],
  ["40", "Angola", "Africa/Luanda"],
  ["41", "Benin", "Africa/Porto-Novo"],
  ["42", "Botswana", "Africa/Gaborone"],
  ["43", "Burkina Faso", "Africa/Ouagadougou"],
  ["44", "Burundi", "Africa/Bujumbura"],
  ["45", "Cameroon", "Africa/Douala"],
  ["46", "Cape Verde", "Atlantic/Cape_Verde"],
  ["47", "Central African Republic", "Africa/Bangui"],
  ["48", "Chad", "Africa/Ndjamena"],
  ["49", "Comoros", "Indian/Comoro"],
  ["50", "Ivory Coast", "Africa/Abidjan"],
  ["51", "DR Congo", "Africa/Kinshasa", "Kinshasa"],
  ["52", "Djibouti", "Africa/Djibouti"],
  ["53", "Egypt", "Africa/Cairo"],
  ["54", "Equatorial Guinea", "Africa/Malabo"],
  ["55", "Eritrea", "Africa/Asmara"],
  ["56", "Ethiopia", "Africa/Addis_Ababa"],
  ["57", "Gabon", "Africa/Libreville"],
  ["58", "Ghana", "Africa/Accra"],
  ["59", "Guinea", "Africa/Conakry"],
  ["60", "Guinea-Bissau", "Africa/Bissau"],
  ["61", "Kenya", "Africa/Nairobi"],
  ["62", "Lesotho", "Africa/Maseru"],
  ["63", "Liberia", "Africa/Monrovia"],
  ["64", "Libya", "Africa/Tripoli"],
  ["65", "Madagascar", "Indian/Antananarivo"],
  ["66", "Malawi", "Africa/Blantyre"],
  ["67", "Mali", "Africa/Bamako"],
  ["68", "Mauritania", "Africa/Nouakchott"],
  ["69", "Morocco", "Africa/Casablanca"],
  ["70", "Mozambique", "Africa/Maputo"],
  ["71", "Namibia", "Africa/Windhoek"],
  ["72", "Niger", "Africa/Niamey"],
  ["73", "Nigeria", "Africa/Lagos"],
  ["74", "Rwanda", "Africa/Kigali"],
  ["75", "São Tomé and Príncipe", "Africa/Sao_Tome"],
  ["76", "Senegal", "Africa/Dakar"],
  ["77", "Seychelles", "Indian/Mahe"],
  ["78", "Sierra Leone", "Africa/Freetown"],
  ["79", "Somalia", "Africa/Mogadishu"],
  ["80", "South Africa", "Africa/Johannesburg"],
  ["81", "Sudan", "Africa/Khartoum"],
  ["82", "Eswatini", "Africa/Mbabane"],
  ["83", "Tanzania", "Africa/Dar_es_Salaam"],
  ["84", "Togo", "Africa/Lome"],
  ["85", "Tunisia", "Africa/Tunis"],
  ["86", "Uganda", "Africa/Kampala"],
  ["87", "Western Sahara", "Africa/El_Aaiun"],
  ["88", "Zambia", "Africa/Lusaka"],
  ["89", "Zimbabwe", "Africa/Harare"],
  ["90", "Gambia", "Africa/Banjul"],
  ["91", "Congo", "Africa/Brazzaville"],
  ["92", "Mauritius", "Indian/Mauritius"],
  ["93", "Afghanistan", "Asia/Kabul"],
  ["94", "Armenia", "Asia/Yerevan"],
  ["95", "Azerbaijan", "Asia/Baku"],
  ["96", "Bangladesh", "Asia/Dhaka"],
  ["97", "Bhutan", "Asia/Thimphu"],
  ["98", "Brunei", "Asia/Brunei"],
  ["99", "Myanmar", "Asia/Yangon"],
  ["100", "Cambodia", "Asia/Phnom_Penh"],
  ["101", "China", "Asia/Shanghai"],
  ["102", "Timor-Leste", "Asia/Dili"],
  ["103", "Georgia", "Asia/Tbilisi"],
  ["104", "India", "Asia/Kolkata"],
  ["105", "Indonesia", "Asia/Jakarta", "Jakarta"],
  ["106", "Iran", "Asia/Tehran"],
  ["107", "Japan", "Asia/Tokyo"],
  ["108", "Kazakhstan", "Asia/Almaty", "Almaty"],
  ["109", "North Korea", "Asia/Pyongyang"],
  ["110", "South Korea", "Asia/Seoul"],
  ["111", "Kyrgyzstan", "Asia/Bishkek"],
  ["112", "Laos", "Asia/Vientiane"],
  ["113", "Malaysia", "Asia/Kuala_Lumpur"],
  ["114", "Mongolia", "Asia/Ulaanbaatar"],
  ["115", "Nepal", "Asia/Kathmandu"],
  ["116", "Pakistan", "Asia/Karachi"],
  ["117", "Philippines", "Asia/Manila"],
  ["118", "Russia", "Europe/Moscow", "Moscow"],
  ["119", "Singapore", "Asia/Singapore"],
  ["120", "Sri Lanka", "Asia/Colombo"],
  ["121", "Tajikistan", "Asia/Dushanbe"],
  ["122", "Thailand", "Asia/Bangkok"],
  ["123", "Turkmenistan", "Asia/Ashgabat"],
  ["124", "Uzbekistan", "Asia/Tashkent"],
  ["125", "Vietnam", "Asia/Ho_Chi_Minh"],
  ["129", "Albania", "Europe/Tirane"],
  ["130", "Andorra", "Europe/Andorra"],
  ["131", "Austria", "Europe/Vienna"],
  ["132", "Belarus", "Europe/Minsk"],
  ["133", "Belgium", "Europe/Brussels"],
  ["134", "Bosnia and Herzegovina", "Europe/Sarajevo"],
  ["135", "Bulgaria", "Europe/Sofia"],
  ["136", "Croatia", "Europe/Zagreb"],
  ["137", "Czechia", "Europe/Prague"],
  ["138", "Denmark", "Europe/Copenhagen"],
  ["139", "Estonia", "Europe/Tallinn"],
  ["140", "Finland", "Europe/Helsinki"],
  ["141", "France", "Europe/Paris"],
  ["142", "Germany", "Europe/Berlin"],
  ["143", "Greece", "Europe/Athens"],
  ["144", "Hungary", "Europe/Budapest"],
  ["145", "Iceland", "Atlantic/Reykjavik"],
  ["146", "Ireland", "Europe/Dublin"],
  ["147", "Italy", "Europe/Rome"],
  ["148", "Latvia", "Europe/Riga"],
  ["149", "Liechtenstein", "Europe/Vaduz"],
  ["150", "Lithuania", "Europe/Vilnius"],
  ["151", "Luxembourg", "Europe/Luxembourg"],
  ["152", "North Macedonia", "Europe/Skopje"],
  ["153", "Malta", "Europe/Malta"],
  ["154", "Moldova", "Europe/Chisinau"],
  ["155", "Monaco", "Europe/Monaco"],
  ["156", "Montenegro", "Europe/Podgorica"],
  ["157", "Netherlands", "Europe/Amsterdam"],
  ["158", "Norway", "Europe/Oslo"],
  ["159", "Poland", "Europe/Warsaw"],
  ["160", "Portugal", "Europe/Lisbon"],
  ["161", "Romania", "Europe/Bucharest"],
  ["162", "San Marino", "Europe/San_Marino"],
  ["163", "Serbia", "Europe/Belgrade"],
  ["164", "Slovakia", "Europe/Bratislava"],
  ["165", "Slovenia", "Europe/Ljubljana"],
  ["166", "Spain", "Europe/Madrid"],
  ["167", "Sweden", "Europe/Stockholm"],
  ["168", "Switzerland", "Europe/Zurich"],
  ["169", "Ukraine", "Europe/Kiev"],
  ["170", "United Kingdom", "Europe/London"],
  ["171", "Vatican City", "Europe/Vatican"],
  ["172", "Cyprus", "Asia/Nicosia"],
  ["173", "Turkey", "Europe/Istanbul"],
  ["175", "Australia", "Australia/Sydney", "Sydney"],
  ["176", "Fiji", "Pacific/Fiji"],
  ["177", "Kiribati", "Pacific/Tarawa", "Tarawa"],
  ["178", "Marshall Islands", "Pacific/Majuro"],
  ["179", "Micronesia", "Pacific/Pohnpei", "Pohnpei"],
  ["180", "Nauru", "Pacific/Nauru"],
  ["181", "New Zealand", "Pacific/Auckland"],
  ["182", "Palau", "Pacific/Palau"],
  ["183", "Papua New Guinea", "Pacific/Port_Moresby"],
  ["184", "Samoa", "Pacific/Apia"],
  ["185", "Solomon Islands", "Pacific/Guadalcanal"],
  ["186", "Tonga", "Pacific/Tongatapu"],
  ["187", "Tuvalu", "Pacific/Funafuti"],
  ["188", "Vanuatu", "Pacific/Efate"],
  ["189", "New Caledonia", "Pacific/Noumea"],
  ["190", "Bahrain", "Asia/Bahrain"],
  ["191", "Iraq", "Asia/Baghdad"],
  ["192", "Israel", "Asia/Jerusalem"],
  ["193", "Jordan", "Asia/Amman"],
  ["194", "Kuwait", "Asia/Kuwait"],
  ["195", "Lebanon", "Asia/Beirut"],
  ["196", "Oman", "Asia/Muscat"],
  ["197", "Qatar", "Asia/Qatar"],
  ["198", "Saudi Arabia", "Asia/Riyadh"],
  ["199", "Syria", "Asia/Damascus"],
  ["200", "United Arab Emirates", "Asia/Dubai"],
  ["201", "Yemen", "Asia/Aden"],
  ["202", "Puerto Rico", "America/Puerto_Rico"],
  ["203", "Cayman Islands", "America/Cayman"],
  ["204", "South Sudan", "Africa/Juba"],
  ["205", "Kosovo", "Europe/Belgrade"],
  ["206", "Aruba", "America/Aruba"],
  ["207", "Anguilla", "America/Anguilla"],
  ["208", "American Samoa", "Pacific/Pago_Pago"],
  ["209", "Bermuda", "Atlantic/Bermuda"],
  ["210", "Caribbean Netherlands", "America/Kralendijk"],
  ["211", "Cocos (Keeling) Islands", "Indian/Cocos"],
  ["212", "Cook Islands", "Pacific/Rarotonga"],
  ["213", "Christmas Island", "Indian/Christmas"],
  ["214", "Curaçao", "America/Curacao"],
  ["215", "Faroe Islands", "Atlantic/Faroe"],
  ["216", "French Polynesia", "Pacific/Tahiti", "Tahiti"],
  ["217", "Gibraltar", "Europe/Gibraltar"],
  ["218", "Guam", "Pacific/Guam"],
  ["219", "Guadeloupe", "America/Guadeloupe"],
  ["220", "Gaza Strip", "Asia/Gaza"],
  ["221", "Guernsey", "Europe/Guernsey"],
  ["222", "Isle of Man", "Europe/Isle_of_Man"],
  ["223", "Jersey", "Europe/Jersey"],
  ["224", "Kingman Reef", "Pacific/Pago_Pago"],
  ["225", "Maldives", "Indian/Maldives"],
  ["226", "Montserrat", "America/Montserrat"],
  ["227", "Mayotte", "Indian/Mayotte"],
  ["228", "Martinique", "America/Martinique"],
  ["229", "Norfolk Island", "Pacific/Norfolk"],
  ["230", "Northern Mariana Islands", "Pacific/Saipan"],
  ["231", "Niue", "Pacific/Niue"],
  ["232", "Pitcairn Islands", "Pacific/Pitcairn"],
  ["233", "Réunion", "Indian/Reunion"],
  ["234", "Sint Maarten", "America/Lower_Princes"],
  ["235", "Saint Helena", "Atlantic/St_Helena"],
  ["236", "Saint Pierre and Miquelon", "America/Miquelon"],
  ["237", "Turks and Caicos Islands", "America/Grand_Turk"],
  ["238", "British Virgin Islands", "America/Tortola"],
  ["239", "US Virgin Islands", "America/St_Thomas"],
  ["240", "West Bank", "Asia/Hebron"],
  ["241", "Wallis and Futuna", "Pacific/Wallis"],
  ["242", "South Africa", "Africa/Johannesburg"],
  ["243", "Bolivia", "America/La_Paz"],
  ["244", "Abkhazia", "Europe/Moscow"],
  ["245", "Netherlands Antilles", "America/Curacao"],
  ["246", "Northern Cyprus", "Asia/Famagusta"],
  ["247", "Svalbard", "Arctic/Longyearbyen"],
  ["248", "Tokelau", "Pacific/Fakaofo"],
];

export const COUNTRY_BY_ID = new Map(COUNTRIES.map((c) => [c[0], c]));
