import { CITIES_NOTE, CITIES_SOURCES } from "@/lib/real-data/maps-shared";
import type { Real } from "@/lib/real-data/types";

/** A city, its people in thousands, and its place on the canvas of FusionCharts' `world` map, 715 by 405 units. */
export interface MapCity {
  name: string;
  region: string;
  people: number;
  x: number;
  y: number;
}

/**
 * Real data of the map charts. The `world` map ships no projection, so each continent's outline was fitted to its real
 * coast, and the cities were placed with that fit. It lands within two units, about 100 km.
 */
export const MAPS: Readonly<Record<"bubble-map", Real<{ cities: readonly MapCity[] }>>> = {
  "bubble-map": {
    copy: { caption: "Cities above 5 million people in 2025", source: ["UN DESA", "Destatis"] },
    data: {
      cities: [
        { name: "Jakarta", region: "Southeast Asia", people: 41914, x: 565, y: 268 },
        { name: "Dhaka", region: "South Asia", people: 36585, x: 530, y: 204 },
        { name: "Tokyo", region: "East Asia", people: 33413, x: 628, y: 168 },
        { name: "New Delhi", region: "South Asia", people: 30222, x: 503, y: 194 },
        { name: "Shanghai", region: "East Asia", people: 29559, x: 592, y: 182 },
        { name: "Guangzhou", region: "East Asia", people: 27563, x: 576, y: 203 },
        { name: "Cairo", region: "Africa", people: 25566, x: 405, y: 187 },
        { name: "Manila", region: "Southeast Asia", people: 24735, x: 593, y: 220 },
        { name: "Kolkata", region: "South Asia", people: 22550, x: 526, y: 207 },
        { name: "Seoul", region: "East Asia", people: 22490, x: 602, y: 166 },
        { name: "Karachi", region: "South Asia", people: 21423, x: 482, y: 203 },
        { name: "Mumbai", region: "South Asia", people: 20203, x: 494, y: 217 },
        { name: "São Paulo", region: "Latin America", people: 18950, x: 240, y: 314 },
        { name: "Bangkok", region: "Southeast Asia", people: 18180, x: 551, y: 226 },
        { name: "Mexico City", region: "Latin America", people: 17734, x: 124, y: 209 },
        { name: "Beijing", region: "East Asia", people: 17013, x: 580, y: 161 },
        { name: "Lahore", region: "South Asia", people: 15156, x: 497, y: 187 },
        { name: "Istanbul", region: "Middle East", people: 15015, x: 403, y: 156 },
        { name: "Moscow", region: "Europe", people: 14525, x: 416, y: 114 },
        { name: "Ho Chi Minh City", region: "Southeast Asia", people: 14053, x: 564, y: 231 },
        { name: "Buenos Aires", region: "Latin America", people: 14018, x: 216, y: 342 },
        { name: "New York", region: "North America", people: 13920, x: 185, y: 153 },
        { name: "Shenzhen", region: "East Asia", people: 13878, x: 578, y: 204 },
        { name: "Bengaluru", region: "South Asia", people: 13187, x: 504, y: 230 },
        { name: "Osaka", region: "East Asia", people: 12964, x: 620, y: 171 },
        { name: "Lagos", region: "Africa", people: 12792, x: 345, y: 247 },
        { name: "Los Angeles", region: "North America", people: 12740, x: 88, y: 172 },
        { name: "Luanda", region: "Africa", people: 11370, x: 367, y: 284 },
        { name: "Chennai", region: "South Asia", people: 11153, x: 510, y: 230 },
        { name: "Kinshasa", region: "Africa", people: 10944, x: 371, y: 273 },
        { name: "Bogotá", region: "Latin America", people: 10624, x: 177, y: 245 },
        { name: "Lima", region: "Latin America", people: 10580, x: 171, y: 285 },
        { name: "London", region: "Europe", people: 10416, x: 342, y: 128 },
        { name: "Hajipur", region: "South Asia", people: 9942, x: 519, y: 200 },
        { name: "Rio de Janeiro", region: "Latin America", people: 9500, x: 248, y: 313 },
        { name: "Paris", region: "Europe", people: 9382, x: 347, y: 136 },
        { name: "Hyderabad", region: "South Asia", people: 9191, x: 506, y: 220 },
        { name: "Tehran", region: "Middle East", people: 9175, x: 450, y: 176 },
        { name: "Taipei", region: "East Asia", people: 9137, x: 593, y: 197 },
        { name: "Bandung", region: "Southeast Asia", people: 8909, x: 566, y: 269 },
        { name: "Kuala Lumpur", region: "Southeast Asia", people: 8444, x: 554, y: 249 },
        { name: "Dar es Salaam", region: "Africa", people: 7795, x: 424, y: 279 },
        { name: "Suzhou", region: "East Asia", people: 7731, x: 590, y: 182 },
        { name: "Ahmedabad", region: "South Asia", people: 7632, x: 494, y: 207 },
        { name: "Hangzhou", region: "East Asia", people: 7500, x: 590, y: 185 },
        { name: "Wuhan", region: "East Asia", people: 7364, x: 578, y: 185 },
        { name: "Tianjin", region: "East Asia", people: 7285, x: 582, y: 163 },
        { name: "Alexandria", region: "Africa", people: 7267, x: 402, y: 184 },
        { name: "Nagoya", region: "East Asia", people: 7146, x: 622, y: 169 },
        { name: "Johannesburg", region: "Africa", people: 7077, x: 399, y: 327 },
        { name: "Chongqing", region: "East Asia", people: 7071, x: 562, y: 189 },
        { name: "Riyadh", region: "Middle East", people: 6916, x: 440, y: 204 },
        { name: "Surat", region: "South Asia", people: 6909, x: 494, y: 212 },
        { name: "Surabaya", region: "Southeast Asia", people: 6844, x: 577, y: 269 },
        { name: "Pune", region: "South Asia", people: 6818, x: 496, y: 218 },
        { name: "Khartoum", region: "Africa", people: 6809, x: 409, y: 225 },
        { name: "Nanjing", region: "East Asia", people: 6801, x: 587, y: 181 },
        { name: "Santiago", region: "Latin America", people: 6726, x: 189, y: 338 },
        { name: "Addis Ababa", region: "Africa", people: 6706, x: 423, y: 240 },
        { name: "Abidjan", region: "Africa", people: 6622, x: 328, y: 250 },
        { name: "Chaozhou", region: "East Asia", people: 6408, x: 583, y: 201 },
        { name: "Amman", region: "Middle East", people: 6404, x: 418, y: 185 },
        { name: "Baghdad", region: "Middle East", people: 6391, x: 436, y: 182 },
        { name: "Chengdu", region: "East Asia", people: 6140, x: 557, y: 187 },
        { name: "Nairobi", region: "Africa", people: 6134, x: 419, y: 265 },
        { name: "Kozhikode", region: "South Asia", people: 6124, x: 500, y: 234 },
        { name: "Shenyang", region: "East Asia", people: 5703, x: 594, y: 155 },
        { name: "Kabul", region: "South Asia", people: 5636, x: 486, y: 179 },
        { name: "Onitsha", region: "Africa", people: 5628, x: 353, y: 248 },
        { name: "Yangon", region: "Southeast Asia", people: 5618, x: 542, y: 220 },
        { name: "Accra", region: "Africa", people: 5593, x: 337, y: 249 },
        { name: "Madrid", region: "Europe", people: 5584, x: 334, y: 159 },
        { name: "Faisalabad", region: "South Asia", people: 5566, x: 494, y: 187 },
        { name: "Toronto", region: "North America", people: 5494, x: 175, y: 145 },
        { name: "Mashhad", region: "Middle East", people: 5398, x: 467, y: 175 },
        { name: "Dubai", region: "Middle East", people: 5284, x: 458, y: 203 },
        { name: "Xi'an", region: "East Asia", people: 5231, x: 566, y: 177 },
        { name: "Colombo", region: "South Asia", people: 5224, x: 509, y: 243 },
        { name: "Yaoundé", region: "Africa", people: 5106, x: 363, y: 254 },
        { name: "Kochi", region: "South Asia", people: 5078, x: 501, y: 237 },
        { name: "Hanoi", region: "Southeast Asia", people: 5068, x: 562, y: 209 },
        { name: "Lucknow", region: "South Asia", people: 5052, x: 510, y: 198 },
      ],
    },
    note: CITIES_NOTE,
    sources: CITIES_SOURCES,
  },
};
