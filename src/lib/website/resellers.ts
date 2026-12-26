import { ROUTES } from "@/lib/routes";
import { SALES } from "@/lib/website/links";
import type { WebsitePage } from "@/lib/website/types";

/**
 * The companies that resell FusionCharts, by region and country, as fusioncharts.com listed them in December 2026. A row
 * is a reseller's name, its level, its address and its website. An empty text is something the old page didn't give.
 *
 * It names companies only. The old page's data also held the people to contact there: leave them out, since nobody
 * published those.
 */
type Level = "Elite" | "Preferred" | "Authorized" | "Worldwide" | "";
type Row = readonly [name: string, level: Level, address: string, website: string];

interface Reseller {
  name: string;
  level: Level;
  address: string;
  website: string;
}

interface Region {
  name: string;
  countries: readonly { name: string; resellers: readonly Reseller[] }[];
}

/** ASM sells in many countries from one office, so it is in the list for each of them. */
const ASM: Row = ["ASM Technologies", "Authorized", "200 Aldersgate, London EC1A 4HD, United Kingdom", "http://www.asmtech.com/"];

const LIST: Record<string, Record<string, readonly Row[]>> = {
  Worldwide: {
    "Any country": [
      ["ComponentSource", "Worldwide", "Georgia, USA", "https://www.componentsource.com"],
      ["Insight", "Worldwide", "Tempe, Arizona, USA", "http://www.insight.com/en_US/home.html"],
      ["SHI", "Worldwide", "Somerset, New Jersey, USA", "https://www.shi.com"],
      ["SoftwareOne", "Worldwide", "Stans, Switzerland", "https://www.softwareone.com"],
      ["SYNNEX", "Worldwide", "Greenville, South Carolina, USA", "http://www.synnex.com/"],
    ],
  },
  "North America": {
    Canada: [["Dataworld (Canada) Inc.", "Authorized", "Quebec", "http://www.dataworld.ca"]],
    Mexico: [["MultiON Consulting S.A.", "Authorized", "Mexico City", "http://www.multion.com.mx"]],
    "United States": [
      ["Cipher Technology Service, Inc.", "Authorized", "4023 Kennett Pike #108, Greenville, Delaware 19807", "http://www.cipherts.com/"],
      ["GHA Technologies", "Authorized", "Arizona", "http://www.gha-associates.com/"],
      ["PCM, Inc.", "Authorized", "1940 E. Mariposa Ave., El Segundo, CA 90245", "http://www.pcm.com"],
    ],
  },
  "South America": {
    Brazil: [
      ["Fink", "Authorized", "Pinhais", "https://www.finktecnologia.com.br"],
      ["L3 Software", "Authorized", "São Paulo", "http://l3software.com.br/site/"],
      ["OSB Software Eireli EPP", "Authorized", "Rua Vergueiro 1421, Conj. 1309, Torre Sul, Paraíso, São Paulo, 04101-000", "http://www.osbsoftware.com.br/"],
      ["Software.com.br", "Authorized", "Avenida Francisco Matarazzo 404, Conjunto 102, Água Branca, São Paulo", "http://www.software.com.br"],
    ],
    Chile: [["GSTI Chile SpA", "Authorized", "Las Condes", "http://www.gsti.cl/"]],
    Peru: [["R2 Data Technology S.A.C.", "Authorized", "Lima", "http://www.r2datatechnology.com/datatech/"]],
  },
  Europe: {
    Belgium: [ASM],
    Finland: [ASM, ["Moonsoft Oy", "Authorized", "Espoo", "http://www.moonsoft.fi/"]],
    France: [ASM, ["Softline France", "Authorized", "Vélizy", "http://www.softline.fr/"]],
    Germany: [
      ["SOS Software Service GmbH", "Preferred", "Unterer Talweg 40, Augsburg", "http://www.sos-software.com/"],
      ASM,
      ["Zoschke Data GmbH", "Authorized", "Gerberweg 4, Preetz", "http://www.zoschke.com"],
    ],
    Netherlands: [["Actendo", "Authorized", "Hendrik Figeeweg 1-18, 2031 BJ Haarlem", "https://www.actendo.com/"], ASM],
    Poland: [
      ASM,
      ["PC-SOFTWARE", "Authorized", "Wiązowna", "http://www.pc-software.com.pl/"],
      ["TTS Company", "Authorized", "Warsaw", "https://www.tts.com.pl"],
    ],
    Portugal: [["Xpand IT", "Authorized", "Rua do Mar Vermelho no. 2, Fracção 2.3, 1990-152 Lisbon", "http://www.xpand-it.com/"]],
    Romania: [["Anyware", "Authorized", "Bucharest", "https://www.anyware.co.il/"], ASM],
    Russia: [
      ASM,
      ["CJSC Softline Trade", "Authorized", "Moscow", "http://softline.ru"],
      ["Softmap LLC", "Authorized", "Naro-Fominskaya street 17, Moscow, 119619", "https://softmap.ru/"],
      ["Syssoft", "Authorized", "Moscow", "http://www.syssoft.ru/"],
    ],
    Spain: [ASM, ["Eccora Distribution", "Authorized", "Madrid", "http://www.eccora.es/"]],
    Switzerland: [ASM, ["BBi Software AG", "Authorized", "Ruessenstrasse 12, 6340 Baar ZG", "https://www.bbi.ch"]],
    Turkey: [["RenovaBT", "Authorized", "", "http://www.renovabt.com"]],
    "United Kingdom": [
      ["QBS Software", "Preferred", "Wembley", "http://www.qbssoftware.com"],
      ASM,
      ["ProcessFlows UK Ltd", "Authorized", "Hampshire", "https://www.softwareparadise.co.uk"],
    ],
    "Other countries in Europe": [ASM],
  },
  "Middle East": {
    Israel: [ASM, ["Softense Ltd", "Authorized", "Herzliya Pituach", "http://www.softense.co.il"]],
  },
  Africa: {
    "South Africa": [ASM, ["Titus Corp", "Authorized", "Roodepoort", "https://www.tituscorp.co.za"]],
  },
  Asia: {
    China: [
      ["Beijing TL Chinasoft Technology", "Elite", "Beijing", "http://www.pcsofttech.com"],
      ["Eden Information Service", "Preferred", "Shenzhen", "https://www.edensoft.com.cn/"],
      ["EVGET Software Solutions", "Preferred", "Chongqing", "https://www.evget.com/"],
      ["Qast Systems Solutions", "Preferred", "Shanghai", "http://www.qast.com/"],
      ["Shanghai Daoning Information Technology", "Preferred", "Shanghai", "http://www.51component.com/"],
      ["Shenzhen Chinasoft Information Technology", "Preferred", "Shenzhen", "http://www.chinasofttech.com/"],
      ["Cogito Software", "Authorized", "Beijing", "http://www.cogitosoft.com/"],
      ["HongDi Science Technology Development", "Authorized", "Room 1113, Building B, JinMao Square, No. 251 QiLiTing Road, Huzhou, Zhejiang", "http://www.cookcode.net/"],
      ["Kunlan Solutions", "Authorized", "Beijing", "http://www.softwarechn.com/"],
      ["Panyan Technology", "Authorized", "Chongqing", "http://www.commuch.com/"],
      ["Shanghai Quweishi Software", "Authorized", "Shanghai", "http://www.commuch.com/"],
      ["Digital China", "", "Beijing and other cities", "http://www.digitalchina.com/"],
    ],
    "Hong Kong": [
      ["Cogito Solutions Ltd.", "Authorized", "Wan Chai", "https://www.cogitosolutions.com/hk/"],
      ["GrandSoft", "Authorized", "Grand Century Place, Mong Kok", "https://grandsoft.com.hk/en/"],
      ["Idynamic Media", "Authorized", "San Po Kong", "http://www.idynamicmedia.com/eng/company.php"],
      ["LOGON Software Asia Pvt Ltd.", "Authorized", "Quarry Bay", "http://www.softwareasia.com/"],
    ],
    India: [
      ["DataApps", "Elite", "SF 001 433A, 10th Cross, 2nd Phase, J.P. Nagar, Bengaluru, Karnataka 560078", "https://www.dataapps.in/"],
      ["Rabita Software", "Preferred", "Bangalore", "http://www.rabitasoft.com/"],
      ["Softcell Technologies", "Preferred", "Mumbai", "http://www.softcell.com/"],
      ["SoftwareONE India", "Preferred", "Gurgaon", "https://www.softwareone.com/en-in/"],
      ["IT Solutions Hub", "Authorized", "J-1209-B, Palam Vihar, Gurgaon, Haryana", "http://itshub.in/"],
      ["Softel Solutions", "Authorized", "New Delhi", "http://www.softelnetworks.com/"],
      ["Sonata Information Technology Limited", "Authorized", "APS Trust Building, Bull Temple Road, N. R. Colony, Bangalore 560 019", "https://www.sonata-software.com/"],
    ],
    Indonesia: [["PT Daya Cipta Mandiri Solusi", "Authorized", "Jakarta", "https://site.dayaciptamandiri.com/"]],
    Japan: [
      ["ComponentSource Japan", "Preferred", "Tokyo", "https://www.componentsource.co.jp/"],
      ["Tegara Corporation", "Authorized", "Shizuoka", "https://www.tegara.com/"],
      ["Worldsoft", "Authorized", "1-12-17 Kamirenjyaku, Mitaka, Tokyo", ""],
    ],
    Malaysia: [["bSure Solutions Sdn Bhd", "Preferred", "Kuala Lumpur", "http://www.bsuredecisions.com/"]],
    Singapore: [
      ["Qast Singapore Pte Ltd", "Preferred", "Gateway East, Level 28", "http://www.qast.com/"],
      ["Nimbus Services", "Authorized", "20 Maxwell Road #09-17, Maxwell House, Singapore 069113", "http://www.nimbusservice.com/"],
    ],
    "South Korea": [
      ["BluePort Inc", "Elite", "Gangnam-gu, Seoul", "http://www.blueport.co.kr/"],
      ["Tangunsoft Co. Ltd.", "Elite", "Gangnam-gu, Seoul", "http://www.tangunsoft.com/Front/Index"],
      ["Yesinsoft Inc.", "Elite", "Songpa-gu, Seoul", "http://www.yesinsoft.com/"],
      ["Inchalbase Co. Ltd.", "Preferred", "Yongsan-gu, Seoul", "http://www.inchalbase.com/default/"],
      ["Koreansoft Inc.", "Preferred", "Mapo-gu, Seoul", "https://www.koreansoft.com/main/main.asp"],
      ["KREIS I & C", "Authorized", "Gangnam-gu, Seoul", "http://www.kreissoft.co.kr/"],
      ["Mwav", "Authorized", "GV-4F, 5-5, Ttukseom-ro 46-gil, Gwangjin-gu, Seoul 05099", "http://www.mwav.net"],
    ],
    Taiwan: [
      ["AccessSoft Inc.", "Authorized", "Taipei", "https://www.accesssoft.com.tw/"],
      ["AHA Computer Co. Ltd.", "Authorized", "Taipei", "http://www.ahasoft.com.tw/"],
      ["i-Planet International Co. Ltd.", "Authorized", "1F, No. 686 Minzu E. Rd., Songshan Dist., Taipei City 105", "http://www.i-planet.com.tw/"],
      ["Linksoft Inc.", "Authorized", "Taipei", "https://www.linksoft.com.tw/"],
      ["NFI Co. Ltd.", "Authorized", "2F-2, No. 627, Linsen N. Road, Zhongshan District", "http://www.twnfi.com/"],
    ],
    Thailand: [
      ["Innovative Business Company Limited", "Authorized", "Bangkok", "https://innobiz.co.th/"],
      ["Soft Debut Co. Ltd.", "Authorized", "Bangkok", "http://www.softdebut.com/"],
      ["Thaiware Communication Co., Ltd.", "Authorized", "Room No. 3, 4th Floor, Tang Hua Pug Building, 69/6 Soi Suksavitthaya, Silom Road, Bangrak, Bangkok 10500", "https://shop.thaiware.com/"],
    ],
    Vietnam: [["ABN Asia Ltd.", "Authorized", "21st floor, Capital Tower, 109 Tran Hung Dao Street", "http://abnasia.org/"]],
  },
  "Australia and New Zealand": {
    Australia: [
      ["Aquion", "Worldwide", "Sydney", "https://www.aquion.com.au/"],
      ["ERPAPPS Pty Ltd", "Authorized", "Suite 4, Lvl 2, 22 George Street, North Strathfield, NSW 2137", "http://erpapps.com/"],
    ],
    "New Zealand": [["MicroWay Pty Ltd", "Elite", "", "http://www.microway.com.au/"]],
  },
};

export const RESELLER_REGIONS: readonly Region[] = Object.entries(LIST).map(([name, countries]) => ({
  name,
  countries: Object.entries(countries).map(([country, rows]) => ({
    name: country,
    resellers: rows.map(([reseller, level, address, website]) => ({ name: reseller, level, address, website })),
  })),
}));

export const RESELLERS = {
  path: ROUTES.resellers,
  title: "Resellers",
  description: "Find a company that sells FusionCharts in your country, with its address and its website.",
  hero: {
    heading: "Buy from someone near you",
    line: "Find a reseller in your country, or one that sells everywhere.",
    shape: "globe",
    actions: [{ label: "Find a reseller", href: "#resellers" }, { label: "Become a reseller", href: ROUTES.partners }],
  } satisfies WebsitePage["hero"],
  heading: "Find a reseller",
  search: "Search by country, city or name",
  none: "No reseller matches that, but these sell worldwide.",
  closing: { heading: { first: "Or buy", second: "straight from us" }, line: "Every plan is online, with its price.", actions: [{ label: "See pricing", href: ROUTES.pricing }, SALES] } satisfies WebsitePage["closing"],
};
