/**
 * Rounded populations, in millions, of the regions on the country maps people open most.
 * They share a country's fictional cases out in a believable way: Uttar Pradesh gets more
 * than Ladakh. Keys are region names as the maps label them, lower case. Other countries
 * fall back to similar-sized regions.
 */
export const REGION_POP: Record<string, Record<string, number>> = {
  usa: {
    alabama: 5.1, alaska: 0.73, arizona: 7.4, arkansas: 3.1, california: 39, colorado: 5.9, connecticut: 3.6, delaware: 1,
    "district of columbia": 0.68, florida: 22.6, georgia: 11, hawaii: 1.4, idaho: 1.96, illinois: 12.5, indiana: 6.8, iowa: 3.2,
    kansas: 2.9, kentucky: 4.5, louisiana: 4.6, maine: 1.4, maryland: 6.2, massachusetts: 7, michigan: 10, minnesota: 5.7,
    mississippi: 2.9, missouri: 6.2, montana: 1.1, nebraska: 2, nevada: 3.2, "new hampshire": 1.4, "new jersey": 9.3, "new mexico": 2.1,
    "new york": 19.6, "north carolina": 10.8, "north dakota": 0.78, ohio: 11.8, oklahoma: 4.1, oregon: 4.2, pennsylvania: 13, "rhode island": 1.1,
    "south carolina": 5.4, "south dakota": 0.92, tennessee: 7.1, texas: 30.5, utah: 3.4, vermont: 0.65, virginia: 8.7, washington: 7.8,
    "west virginia": 1.77, wisconsin: 5.9, wyoming: 0.58,
  },
  uk: { england: 57, scotland: 5.5, wales: 3.1, "north ireland": 1.9, "northern ireland": 1.9 },
  germany: {
    "baden-wuerttemberg": 11.3, bavaria: 13.4, berlin: 3.8, brandenburg: 2.6, bremen: 0.68, hamburg: 1.9, hesse: 6.4, "lower saxony": 8.1,
    "mecklenburg-vorpommern": 1.6, "north rhine-westphalia": 18.1, "rhineland-palatinate": 4.2, saarland: 1, sachsen: 4.1, "saxony-anhalt": 2.2,
    "schleswig-holstein": 2.9, thueringen: 2.1,
  },
  france: {
    alsace: 1.9, aquitaine: 3.4, auvergne: 1.4, brittany: 3.4, burgundy: 1.6, "centre-val de loire": 2.6, "champagne-ardenne": 1.3, corsica: 0.35,
    "franche-comté": 1.2, "french guiana": 0.3, guadeloupe: 0.38, "languedoc-roussillon": 2.8, limousin: 0.74, lorraine: 2.3, "lower normandy": 1.5,
    martinique: 0.36, mayotte: 0.3, "midi-pyrénées": 3, "nord-pas-de-calais": 4, "paca (provence-alpes-côte d'azur)": 5.1, "pays de la loire": 3.8,
    picardy: 1.9, "poitou-charentes": 1.8, "rhône-alpes": 6.6, réunion: 0.87, "upper normandy": 1.85, "île-de-france": 12.3,
  },
  india: {
    "andaman and nicobar islands": 0.4, "andhra pradesh": 53, "arunachal pradesh": 1.6, assam: 35, bihar: 125, chandigarh: 1.2, chhattisgarh: 30,
    "dadra and nagar haveli": 0.6, "daman and diu": 0.3, delhi: 21, goa: 1.6, gujarat: 71, haryana: 29, "himachal pradesh": 7.5, "jammu kashmir": 13.5,
    jharkhand: 39, karnataka: 68, kerala: 35.5, ladakh: 0.3, lakshadweep: 0.07, "madhya pradesh": 86, maharashtra: 126, manipur: 3.2, meghalaya: 3.4,
    mizoram: 1.2, nagaland: 2.2, odisha: 46, puducherry: 1.6, punjab: 31, rajasthan: 81, sikkim: 0.7, "tamil nadu": 77, telangana: 38, tripura: 4.1,
    "uttar pradesh": 235, uttarakhand: 11.5, "west bengal": 99,
  },
  china: {
    anhui: 61, fujian: 41.5, gansu: 25, guangdong: 127, guangxi: 50, guizhou: 38.5, hainan: 10, hebei: 74.6, heilongjiang: 31, henan: 99, hubei: 58,
    hunan: 66, jiangsu: 85, jiangxi: 45, jilin: 24, liaoning: 42.6, "nei mongol": 24, "ningxia hui": 7.2, qinghai: 5.9, shaanxi: 39.5, shandong: 101.5,
    shanxi: 35, sichuan: 83.7, tibet: 3.6, xinjiang: 25.9, yunnan: 47, zhejiang: 65.8,
  },
  japan: {
    aichi: 7.5, akita: 0.93, aomori: 1.2, chiba: 6.3, ehime: 1.3, fukui: 0.75, fukuoka: 5.1, fukushima: 1.8, gifu: 1.95, gumma: 1.9, hiroshima: 2.75,
    hokkaido: 5.1, hyogo: 5.4, ibaraki: 2.85, ishikawa: 1.1, iwate: 1.2, kagawa: 0.94, kagoshima: 1.57, kanagawa: 9.2, kochi: 0.68, kumamoto: 1.72,
    kyoto: 2.55, mie: 1.75, miyagi: 2.3, miyazaki: 1.05, nagano: 2, nagasaki: 1.3, nara: 1.3, niigata: 2.15, oita: 1.1, okayama: 1.86, okinawa: 1.47,
    osaka: 8.8, saga: 0.8, saitama: 7.3, shiga: 1.4, shimane: 0.66, shizouka: 3.6, tochigi: 1.9, tokushima: 0.71, tokyo: 14, tottori: 0.55,
    toyama: 1.02, wakayama: 0.9, yamagata: 1.05, yamaguchi: 1.3, yamanashi: 0.8,
  },
  brazil: {
    acre: 0.83, alagoas: 3.1, amapa: 0.73, amazonas: 3.9, bahia: 14.1, ceara: 8.8, "distrito federal": 2.8, "espirito santo": 3.8, goias: 7,
    maranhao: 6.8, "mato grosso": 3.7, "mato grosso do sul": 2.8, "minas gerais": 20.5, para: 8.1, paraiba: 3.97, parana: 11.4, pernambuco: 9.1,
    piaui: 3.27, "rio de janeiro": 16.1, "rio grande do norte": 3.3, "rio grande do sul": 10.9, rondonia: 1.6, roraima: 0.64, "santa catarina": 7.6,
    "sao paulo": 44.4, sergipe: 2.2, tocantins: 1.5,
  },
  canada: {
    alberta: 4.8, "british columbia": 5.6, manitoba: 1.45, "new brunswick": 0.83, "newfoundland & labrador": 0.54, "northwest territories": 0.045,
    "nova scotia": 1.06, nunavut: 0.04, ontario: 15.6, "prince edward island": 0.17, quebec: 8.9, saskatchewan: 1.2, "yukon territory": 0.045,
  },
  australia: {
    "new south wales": 8.3, "northern territory": 0.25, queensland: 5.5, "south australia": 1.85, tasmania: 0.57, victoria: 6.8, "western australia": 2.9,
  },
};
