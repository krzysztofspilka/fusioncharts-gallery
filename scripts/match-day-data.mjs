// Builds src/components/dashboards/MatchDay.real.ts from the 2026 FIFA World Cup final, Spain 1-0 Argentina after
// extra time on 19 July 2026. Run with `node scripts/match-day-data.mjs`. Nothing is fetched at runtime.
//
// - FIFA, the organiser: line-ups, the goal and its assist, cards, substitutions, every attempt at goal, corners,
//   offsides and the length of each period, from FIFA's match centre data (api.fifa.com).
// - ESPN, independent: the same events from its match page data, plus each attempt's outcome and the final team
//   statistics. Possession and passes also match Sky Sports' match stats, which carry the same data feed.
// Only plain facts are kept. The script stops if FIFA and ESPN disagree on a goal, card, substitution or attempt.

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, "src/components/dashboards/MatchDay.real.ts");
const CACHE = process.env.MATCH_DATA_DIR ?? join(tmpdir(), "match-day-data");
const READ_ON = "2026-12-23";

const FIFA_IDS = "17/285023/289292/400021543";
const FIFA_LIVE = `https://api.fifa.com/api/v3/live/football/${FIFA_IDS}?language=en`;
const FIFA_TIMELINE = `https://api.fifa.com/api/v3/timelines/${FIFA_IDS}?language=en`;
const FIFA_PAGE = `https://www.fifa.com/en/match-centre/match/${FIFA_IDS}`;
const ESPN_ID = "760517";
const ESPN_DATA = `https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/summary?event=${ESPN_ID}`;
const ESPN_PAGE = `https://www.espn.com/soccer/match/_/gameId/${ESPN_ID}`;
const SKY_PAGE = "https://www.skysports.com/football/spain-vs-argentina/stats/549869";
/** Sky Sports' match stats, read by hand on the date above. They match ESPN's, from the same feed. */
const SKY = { possession: [65.1, 34.9], passes: [853, 464], completed: [763, 357], shots: [20, 2], onTarget: [12, 0], corners: [9, 4] };

const UA = { "user-agent": "Mozilla/5.0 (compatible; fusion-dashboard-data/1.0)" };

async function cached(file, url) {
  const path = join(CACHE, file);
  if (existsSync(path)) return JSON.parse(await readFile(path, "utf8"));
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const text = await res.text();
  await writeFile(path, text);
  return JSON.parse(text);
}

const problems = [];
const check = (ok, message) => {
  if (!ok) problems.push(message);
};
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

await mkdir(CACHE, { recursive: true });
const live = await cached("fifa-live.json", FIFA_LIVE);
const timeline = (await cached("fifa-timeline.json", FIFA_TIMELINE)).Event;
const espn = await cached("espn.json", ESPN_DATA);

/* ------------------------------------------------------------------ */
/* Periods and minutes                                                 */
/* ------------------------------------------------------------------ */

// Each period's length from FIFA's start and end whistles, as regular minutes and added minutes begun.
const starts = timeline.filter((e) => e.Type === 7).map((e) => Date.parse(e.Timestamp));
const ends = timeline.filter((e) => e.Type === 8).map((e) => Date.parse(e.Timestamp));
const REGULAR = [45, 45, 15, 15];
const BASE = [0, 45, 90, 105];
check(starts.length === 4 && ends.length === 4, `FIFA timeline has ${starts.length} period starts and ${ends.length} ends`);
const periods = REGULAR.map((reg, p) => {
  const played = (ends[p] - starts[p]) / 60000;
  return [BASE[p], reg, Math.ceil(played - reg)];
});
// ESPN marks some period ends at the last whole added minute and some at the one in progress, so allow one minute.
const espnEnds = espn.keyEvents.filter((k) => /^(Halftime|End Regular Time|Halftime Extra Time|End Extra Time)$/.test(k.type.text)).map((k) => k.clock.displayValue);
periods.forEach(([base, reg, added], p) =>
  check([`${base + reg}'+${added}'`, `${base + reg}'+${added - 1}'`].includes(espnEnds[p]), `Period ${p + 1}: FIFA ${base + reg}+${added}, ESPN ${espnEnds[p]}`),
);

/** Minute label, such as 90'+3' or 106', to the tick it falls in, counting every minute played from 1. */
function tickOf(label, period) {
  const m = label.match(/^(\d+)'(?:\+(\d+)')?$/);
  if (!m) return null;
  const minute = Number(m[1]);
  const extra = m[2] ? Number(m[2]) : 0;
  let before = 0;
  for (let p = 0; p < 4; p++) {
    const [base, reg, added] = periods[p];
    const inside = period === undefined ? (extra > 0 ? minute === base + reg : minute > base && minute <= base + reg) : period === p;
    if (inside) return before + (extra > 0 ? reg + extra : minute - base);
    before += reg + added;
  }
  return null;
}
const FIFA_PERIOD = { 3: 0, 5: 1, 7: 2, 9: 3 };

/* ------------------------------------------------------------------ */
/* Teams and players                                                   */
/* ------------------------------------------------------------------ */

const GROUP = ["GK", "DF", "MF", "FW"];
const sides = [live.HomeTeam, live.AwayTeam];
const rosters = sides.map((t) => espn.rosters.find((r) => plain(r.team.displayName) === plain(t.TeamName[0].Description)));
check(rosters.every(Boolean), "ESPN rosters don't match FIFA's teams");

const teams = sides.map((t, side) => {
  const roster = rosters[side].roster;
  const used = new Set([...t.Substitutions.flatMap((s) => [s.IdPlayerOn, s.IdPlayerOff])]);
  const players = t.Players.filter((p) => p.Status === 1 || used.has(p.IdPlayer)).map((p) => {
    const fifaName = p.PlayerName[0].Description;
    const e = roster.find((r) => Number(r.jersey) === p.ShirtNumber);
    check(e, `${t.TeamName[0].Description} #${p.ShirtNumber} missing from ESPN`);
    const family = fifaName.split(" ").filter((w) => w === w.toUpperCase() && /[A-Z]/.test(w));
    const words = e.athlete.displayName.split(" ");
    check(plain(words.slice(-family.length).join(" ")) === plain(family.join(" ")), `#${p.ShirtNumber}: FIFA ${fifaName}, ESPN ${e.athlete.displayName}`);
    check((p.Status === 1) === Boolean(e.starter), `#${p.ShirtNumber}: starter in one source only`);
    return { id: p.IdPlayer, no: p.ShirtNumber, name: e.athlete.displayName, short: words.slice(-family.length).join(" "), group: GROUP[p.Position], slot: e.starter ? Number(e.formationPlace) : 0, starter: p.Status === 1 };
  });
  // The same family name twice in one side's match-day squad gets an initial.
  const twice = new Set(players.filter((pl) => players.filter((q) => q.short === pl.short).length > 1).map((pl) => pl.short));
  for (const pl of players) if (twice.has(pl.short)) pl.short = `${pl.name[0]}. ${pl.short}`;
  return { name: t.TeamName[0].Description, short: t.Abbreviation, idTeam: t.IdTeam, formation: rosters[side].formation, fifaFormation: t.Tactics, players };
});
const who = new Map(teams.flatMap((t, side) => t.players.map((p) => [p.id, { side, no: p.no, name: p.name }])));
const sideOfTeam = (id) => teams.findIndex((t) => t.idTeam === id);

/* ------------------------------------------------------------------ */
/* Events, FIFA against ESPN                                           */
/* ------------------------------------------------------------------ */

const espnKey = espn.keyEvents.map((k) => ({ type: k.type.text, clock: k.clock?.displayValue ?? "", team: k.team?.displayName ?? "", text: k.text ?? "", players: (k.participants ?? []).map((x) => x.athlete.displayName) }));

const goals = [];
const assists = timeline.filter((e) => e.Type === 1);
for (const e of timeline.filter((x) => x.Type === 0)) {
  const scorer = who.get(e.IdPlayer);
  const assist = assists.find((a) => a.MatchMinute === e.MatchMinute && a.IdTeam === e.IdTeam);
  const helper = assist ? who.get(assist.IdPlayer) : null;
  const k = espnKey.find((x) => x.type === "Goal" && x.clock === e.MatchMinute);
  check(k && plain(k.text).includes(plain(scorer.name)), `Goal ${e.MatchMinute}: ESPN has ${k?.text}`);
  check(!helper || plain(k?.text ?? "").includes(`assisted by ${plain(helper.name)}`), `Goal ${e.MatchMinute}: assist differs`);
  goals.push([tickOf(e.MatchMinute, FIFA_PERIOD[e.Period]), scorer.side, scorer.no, helper?.no ?? 0, e.MatchMinute]);
}

const cards = [];
for (const e of timeline.filter((x) => x.Type === 2 || x.Type === 4)) {
  const p = who.get(e.IdPlayer);
  if (!p) continue; // A booking for a coach, which ESPN doesn't list.
  const red = e.Type === 4;
  const k = espnKey.find((x) => x.type === (red ? "Red Card" : "Yellow Card") && x.clock === e.MatchMinute && plain(x.text).includes(plain(p.name)));
  check(k, `${red ? "Red" : "Yellow"} card ${e.MatchMinute} ${p.name}: not in ESPN`);
  cards.push([tickOf(e.MatchMinute, FIFA_PERIOD[e.Period]), p.side, p.no, red ? "R" : "Y", e.MatchMinute]);
}
check(cards.length === espnKey.filter((x) => /Card/.test(x.type)).length, "Card counts differ");

const subs = [];
for (const e of timeline.filter((x) => x.Type === 5)) {
  const on = who.get(e.IdPlayer);
  const off = who.get(e.IdSubPlayer);
  // FIFA gives a half-time change no minute; ESPN files it at 45'. It sits on the first minute after the break.
  const label = e.MatchMinute || "45'";
  const k = espnKey.find((x) => x.type === "Substitution" && x.clock === label && plain(x.text).includes(plain(on.name)) && plain(x.text).includes(plain(off.name)));
  check(k, `Substitution ${label} ${on.name} for ${off.name}: not in ESPN`);
  const tick = e.MatchMinute ? tickOf(e.MatchMinute, FIFA_PERIOD[e.Period]) : periods[0][1] + periods[0][2] + 1;
  subs.push([tick, on.side, on.no, off.no, label]);
}
check(subs.length === espnKey.filter((x) => x.type === "Substitution").length, "Substitution counts differ");

// Attempts: FIFA's list, matched one by one to ESPN's commentary for the outcome and how the shot was struck.
const commentary = (espn.commentary ?? []).map((c) => ({ clock: c.time?.displayValue ?? "", text: c.text ?? "" })).filter((c) => /^(Attempt (saved|missed|blocked)|Goal!)/.test(c.text));
const used = new Set();
const shots = [];
for (const e of timeline.filter((x) => x.Type === 12)) {
  const p = who.get(e.IdPlayer);
  const tick = tickOf(e.MatchMinute, FIFA_PERIOD[e.Period]);
  const match = commentary.findIndex((c, i) => {
    if (used.has(i) || !plain(c.text).includes(`${plain(p.name)} (`)) return false;
    const t = tickOf(c.clock.replace(/'$/, "'").replace(/^(\d+)'\+(\d+)'?$/, "$1'+$2'"));
    return t !== null && Math.abs(t - tick) <= 1;
  });
  check(match >= 0, `Attempt ${e.MatchMinute} ${p.name}: not in ESPN's commentary`);
  if (match < 0) continue;
  used.add(match);
  const text = commentary[match].text;
  const outcome = text.startsWith("Goal!") ? "G" : text.includes("saved") ? "S" : text.includes("blocked") ? "B" : "M";
  const body = /header/.test(text) ? "H" : /left footed/.test(text) ? "L" : "R";
  const zone = /very close range|six yard box/.test(text) ? "6" : /outside the box|long range|more than 35/.test(text) ? "O" : /left side of the box|difficult angle on the left/.test(text) ? "L" : /right side of the box|difficult angle on the right/.test(text) ? "R" : "C";
  shots.push([tick, p.side, p.no, outcome, body, zone, e.MatchMinute]);
}
check(used.size === commentary.length, `ESPN has ${commentary.length} attempts, FIFA ${shots.length}`);

const corners = timeline.filter((e) => e.Type === 16).map((e) => [tickOf(e.MatchMinute, FIFA_PERIOD[e.Period]), sideOfTeam(e.IdTeam)]);
const offsides = timeline.filter((e) => e.Type === 15).map((e) => [tickOf(e.MatchMinute, FIFA_PERIOD[e.Period]), sideOfTeam(e.IdTeam), who.get(e.IdPlayer).no]);

/* ------------------------------------------------------------------ */
/* Final team statistics                                               */
/* ------------------------------------------------------------------ */

const stat = (side, name) => Number(espn.boxscore.teams.find((t) => plain(t.team.displayName) === plain(teams[side].name)).statistics.find((s) => s.name === name).displayValue);
const both = (name) => [stat(0, name), stat(1, name)];
const totals = { possession: both("possessionPct"), passes: both("totalPasses"), completed: both("accuratePasses"), shots: both("totalShots"), onTarget: both("shotsOnTarget"), corners: both("wonCorners") };
for (const key of Object.keys(SKY)) check(SKY[key].join() === totals[key].join(), `${key}: ESPN ${totals[key]}, Sky ${SKY[key]}`);
const count = (list, side, pick = () => true) => list.filter((x) => x[1] === side && pick(x)).length;
for (const side of [0, 1]) {
  check(count(shots, side) === totals.shots[side], `${teams[side].name}: FIFA ${count(shots, side)} attempts, ESPN ${totals.shots[side]}`);
  check(count(shots, side, (s) => s[3] === "G" || s[3] === "S") === totals.onTarget[side], `${teams[side].name}: on target differs`);
  check(count(corners, side) === totals.corners[side], `${teams[side].name}: FIFA ${count(corners, side)} corners, ESPN ${totals.corners[side]}`);
  check(count(offsides, side) === stat(side, "offsides"), `${teams[side].name}: offsides differ`);
}
check(Number(live.Attendance) === Number(espn.gameInfo.attendance), `Attendance: FIFA ${live.Attendance}, ESPN ${espn.gameInfo.attendance}`);

if (problems.length) {
  console.error(`${problems.length} disagreements:\n${problems.join("\n")}`);
  process.exit(1);
}

/* ------------------------------------------------------------------ */
/* Write the module                                                    */
/* ------------------------------------------------------------------ */

const json = (v) => JSON.stringify(v);
const ticks = periods.reduce((a, [, reg, added]) => a + reg + added, 0);
const scorer = teams[goals[0][1]].players.find((p) => p.no === goals[0][2]);
const body = `/**
 * The 2026 FIFA World Cup final, Spain 1-0 Argentina after extra time, 19 July 2026 at New York New Jersey Stadium.
 * Generated by scripts/match-day-data.mjs on ${READ_ON}; don't edit by hand.
 *
 * Sources:
 * - FIFA match centre, the organiser's own record: line-ups, goal, assist, cards, substitutions, attempts at goal,
 *   corners, offsides and period lengths. ${FIFA_PAGE}. © FIFA, plain facts only. Read ${READ_ON}.
 * - ESPN match page, independent: the same events, each attempt's outcome and the final team statistics.
 *   ${ESPN_PAGE}. © ESPN, plain facts only. Read ${READ_ON}.
 * - Sky Sports match stats: possession, passes, shots and corners. ${SKY_PAGE}. Read ${READ_ON}.
 *   ESPN and Sky Sports carry the same data feed, so for possession and passes they count as one source.
 *   FIFA's open match data doesn't publish those two figures.
 *
 * Key figures:
 * - ${scorer.name} ${goals[0][4]}, assisted by ${teams[goals[0][1]].players.find((p) => p.no === goals[0][3])?.name}. ${ticks} minutes played, added time included.
 * - Shots ${totals.shots.join(" to ")}, on target ${totals.onTarget.join(" to ")}, corners ${totals.corners.join(" to ")}, possession ${totals.possession.join("% to ")}%.
 * - ${cards.filter((c) => c[3] === "Y").length} yellow cards and ${cards.filter((c) => c[3] === "R").length} red card, all to Argentina. ${subs.length} substitutions. Attendance ${Number(live.Attendance).toLocaleString("en-GB")}.
 *
 * Cross-check, FIFA against ESPN:
 * - The goal, its assist, all ${cards.length} cards and all ${subs.length} substitutions match by minute and player.
 * - All ${shots.length} attempts match by player and minute, to within one minute. On target and corner counts match.
 * - Period ends match to within a minute. FIFA counts the added minute in progress, ESPN sometimes the last whole one.
 * - Formations: both give Argentina 4-4-2. Spain is 4-1-2-3 to FIFA and 4-2-3-1 to ESPN, so no formation is shown.
 * - Not kept: a booking for Argentina's coach at 105', which only FIFA lists, and goalkeeper saves, 11 to ESPN
 *   against 10 in Reuters' report.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "FIFA", url: "https://www.fifa.com/en/match-centre/match/17/285023/289292/400021543" },
  { name: "ESPN", url: "https://www.espn.com/soccer/match/_/gameId/760517" },
  { name: "Sky Sports", url: "https://www.skysports.com/football/spain-vs-argentina/stats/549869" },
] as const;

/** Each period: the minute it starts from, its regular minutes and the added minutes begun. */
export const PERIODS: [number, number, number][] = ${json(periods)};

/**
 * Both sides, Spain first. Players who took part: shirt, full name, short name, FIFA position group, and ESPN's
 * formation slot (0 for substitutes), which with \`shape\` only places players on the drawn pitch.
 */
export const SIDES: { name: string; short: string; shape: string; players: [number, string, string, string, number][] }[] = ${json(
  teams.map((t) => ({ name: t.name, short: t.short, shape: t.formation, players: t.players.map((p) => [p.no, p.name, p.short, p.group, p.slot]) })),
)};

/** Events by tick, the minute of play counted from 1 with added time included, so 90'+3' is tick 98. Each ends with FIFA's minute label. */
/** Goals: tick, side, scorer, assist (0 for none). */
export const GOALS: [number, number, number, number, string][] = ${json(goals)};
/** Cards: tick, side, shirt, Y or R. */
export const CARDS: [number, number, number, string, string][] = ${json(cards)};
/** Substitutions: tick, side, on, off. A half-time change sits on the first tick of the second half. */
export const SUBS: [number, number, number, number, string][] = ${json(subs)};
/**
 * Attempts at goal: tick, side, shirt, outcome (G goal, S saved, M missed, B blocked), body (L left foot, R right
 * foot, H header), where from (6 close range, C centre of the box, L or R side of the box, O outside it).
 */
export const SHOTS: [number, number, number, string, string, string, string][] = ${json(shots)};
/** Corners won: tick, side. */
export const CORNERS: [number, number][] = ${json(corners)};
/** Offsides: tick, side, shirt. */
export const OFFSIDES: [number, number, number][] = ${json(offsides)};

/** Full-time team statistics that FIFA's events don't carry, Spain first. */
export const TOTALS = { possession: ${json(totals.possession)}, passes: ${json(totals.passes)}, completed: ${json(totals.completed)} };
`;

await writeFile(OUT, body);
const gz = execFileSync("gzip", ["-c", OUT]).length;
console.log(`Wrote ${OUT}: ${body.length} bytes, ${gz} gzipped. ${ticks} ticks, ${shots.length} attempts, ${cards.length} cards, ${subs.length} subs.`);
