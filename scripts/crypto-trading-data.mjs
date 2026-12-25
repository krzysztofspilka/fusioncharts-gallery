/**
 * Reads one day of real trades for the Crypto Trading dashboard from the public Ethereum ledger, checks them against
 * other records, and writes src/components/dashboards/CryptoTrading.real.ts.
 *
 * Usage: `node scripts/crypto-trading-data.mjs [work folder]`. It reads about 15 MB of event logs in small ranges, keeps
 * only the decoded figures in the work folder (default: a temporary folder), and takes about ten minutes, because it
 * waits whenever the free service asks it to. No key and no account is needed.
 *
 * - Trades: the Swap events of the deepest public trading pools for wrapped bitcoin, ether and a gold token against a
 *   dollar stablecoin, block by block, through SQD's public Portal. What a trade was, and when, is a public fact on the
 *   ledger. No exchange's or price site's data is used: their terms don't allow republishing it.
 * - Check 1: the price oracle that lending apps on the same ledger rely on. Its operators sign prices from many markets,
 *   so it is independent of these pools. Read from the oracle contracts through a second service, PublicNode.
 * - Check 2: a sample of trades read again from PublicNode, field by field, with the time of each block.
 * PublicNode's terms (https://publicnode.com/terms): "Blockchain data returned by the Endpoints is not Service Content.
 * You may use it in your own applications and services, including displaying it to your users." SQD publishes no terms for
 * the ledger data its keyless Portal returns; it asks for bounded use, and limits the rate.
 * The checks print how far apart the records are, and stop the script when a gap is over its tolerance.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "src/components/dashboards/CryptoTrading.real.ts");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "crypto-trading-"));
mkdirSync(WORK, { recursive: true });

/** The day the dashboard replays, UTC, and the blocks around it. */
const DAY = "2026-12-22";
const FIRST_BLOCK = 26_682_030;
const LAST_BLOCK = 26_689_450;
/** Read on this date. */
const READ = "2026-12-25";

const DAY_START = Date.parse(`${DAY}T00:00:00Z`) / 1000;
/** Ethereum gives every block a slot of 12 seconds. The first slot of a UTC day starts 11 seconds after midnight. */
const SLOT_S = 12;
const SLOT_OFFSET = 11;
const SLOTS = 86_400 / SLOT_S;
const slotOf = (time) => (time - DAY_START - SLOT_OFFSET) / SLOT_S;

const PORTAL = "https://portal.sqd.dev/datasets/ethereum-mainnet/finalized-stream";
const NODE = "https://ethereum-rpc.publicnode.com";
/** Swap(address,address,int256,int256,uint160,uint128,int24), Uniswap v3. */
const SWAP = "0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67";

/**
 * The pools, with the coin's decimals and whether the dollar token comes second in the pool. `sets` marks the low-fee
 * pools, 0.05%, that set the price. The 0.3% pools hold more money but follow the price with a lag, so they add only
 * their trades and their depth.
 */
const POOLS = [
  { id: "0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640", coin: "ether", decimals: 18, dollarSecond: false, sets: true },
  { id: "0x11b815efb8f581194ae79006d24e0d814b7697f6", coin: "ether", decimals: 18, dollarSecond: true, sets: true },
  { id: "0x56534741cd8b152df6d48adf7ac51f75169a83b2", coin: "bitcoin", decimals: 8, dollarSecond: true, sets: true },
  { id: "0x99ac8ca7087fa4a2a1fb6357269965a2014abc35", coin: "bitcoin", decimals: 8, dollarSecond: true, sets: false },
  { id: "0x9db9e0e53058c89e5b94e29621a205198648425b", coin: "bitcoin", decimals: 8, dollarSecond: true, sets: false },
  { id: "0x5ae13baaef0620fdae1d355495dc51a17adb4082", coin: "gold", decimals: 18, dollarSecond: true, sets: true },
  { id: "0xb431c70f800100d87554ac1142c4a94c5fe4c0c4", coin: "gold", decimals: 18, dollarSecond: true, sets: false },
];

/** The price steps each coin is stored in, the smallest trade kept, and the oracle that confirms it. */
const COINS = {
  bitcoin: { tick: 0.1, minUsd: 100, oracle: "0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c" },
  ether: { tick: 0.01, minUsd: 100, oracle: "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419" },
  gold: { tick: 0.01, minUsd: 25, oracle: "0x9944D86CEB9160aF5C5feB251FD671923323f8C3" },
};
/** Dollars a stored trade size is rounded to. */
const SIZE_USD = 10;
/** Width of a price step in the depth profile: 0.2%. */
const DEPTH_STEP = 0.002;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// ---------------------------------------------------------------- fetching

/** One request to the Portal. It shares its capacity, so a refusal is met with the wait it asks for, or a longer one each time. */
async function portal(from, to) {
  for (let attempt = 0; attempt < 25; attempt++) {
    const res = await fetch(PORTAL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "data-fetch/1.0" },
      body: JSON.stringify({
        type: "evm",
        fromBlock: from,
        toBlock: to,
        fields: { block: { number: true, timestamp: true }, log: { address: true, data: true, topics: true, transactionHash: true, transactionIndex: true, logIndex: true } },
        logs: [{ address: POOLS.map((p) => p.id), topic0: [SWAP] }],
      }),
    });
    const text = await res.text();
    if (res.ok && text.trim()) return text.trim().split("\n").map((line) => JSON.parse(line));
    if (res.status !== 429 && res.status !== 529 && res.status < 500) throw new Error(`${res.status} from the Portal: ${text.slice(0, 200)}`);
    const asked = Number(res.headers.get("retry-after")) * 1000;
    await wait(asked > 0 ? asked : Math.min(60_000, 3000 * 1.5 ** attempt));
  }
  throw new Error("the Portal stayed busy");
}

/** Every swap of the day, decoded, in ledger order: [block, time, pool, transaction, log, coin-side words, hash]. */
async function swapLogs() {
  const file = join(WORK, `swaps-${DAY}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const out = [];
  for (let at = FIRST_BLOCK; at <= LAST_BLOCK; ) {
    const blocks = await portal(at, Math.min(LAST_BLOCK, at + 299));
    for (const block of blocks) {
      for (const log of block.logs ?? []) {
        out.push({ block: block.header.number, time: block.header.timestamp, pool: POOLS.findIndex((p) => p.id === log.address), tx: log.transactionIndex, log: log.logIndex, data: log.data, who: log.topics.slice(1), hash: log.transactionHash });
      }
    }
    at = blocks.at(-1).header.number + 1;
    process.stdout.write(`\rblock ${at} of ${LAST_BLOCK}, ${out.length} swaps`);
    await wait(700);
  }
  process.stdout.write("\n");
  writeFileSync(file, JSON.stringify(out));
  return out;
}

async function rpc(method, params) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(NODE, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "data-fetch/1.0" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
    if (res.status === 429) {
      await wait(2000 * 2 ** attempt);
      continue;
    }
    const json = await res.json();
    if (json.error) throw new Error(`${method}: ${JSON.stringify(json.error)}`);
    await wait(120);
    return json.result;
  }
  throw new Error(`${method}: the node stayed busy`);
}

const word = (hex, i) => hex.slice(2 + i * 64, 2 + (i + 1) * 64);
const uint = (w) => BigInt(`0x${w}`);
const int = (w) => (uint(w) >= 1n << 255n ? uint(w) - (1n << 256n) : uint(w));

/** One price round of an oracle, by its id: when it was signed, and the price. */
async function round(oracle, id) {
  const res = await rpc("eth_call", [{ to: oracle, data: `0x9a6fc8f5${id.toString(16).padStart(64, "0")}` }, "latest"]);
  return { time: Number(uint(word(res, 3))), price: Number(int(word(res, 1))) / 1e8 };
}

/** The oracle's rounds signed on the day. Ids run in order, so a binary search finds the first one. */
async function dayRounds(oracle) {
  const latest = uint(word(await rpc("eth_call", [{ to: oracle, data: "0xfeaf968c" }, "latest"]), 0));
  let low = ((latest >> 64n) << 64n) + 1n;
  let high = latest;
  while (low < high) {
    const middle = (low + high) / 2n;
    if ((await round(oracle, middle)).time < DAY_START) low = middle + 1n;
    else high = middle;
  }
  const out = [];
  for (let id = low; id <= latest; id++) {
    const r = await round(oracle, id);
    if (r.time >= DAY_START + 86_400) break;
    out.push(r);
  }
  return out;
}

// ---------------------------------------------------------------- checks

const notes = [];
function check(name, ok, detail) {
  const line = `${name}: ${detail}`;
  console.log(`${ok ? "ok  " : "FAIL"} ${line}`);
  if (!ok) throw new Error(`check failed: ${line}`);
  notes.push(line);
}
const median = (a) => a.toSorted((x, y) => x - y)[a.length >> 1];

// ---------------------------------------------------------------- run

/** A swap in plain units: dollars and coins that went into the pool, the price it left behind, and the liquidity in range. */
function decode(s) {
  const pool = POOLS[s.pool];
  const root = Number(uint(word(s.data, 2))) / 2 ** 96;
  const scale = 10 ** (pool.decimals - 6);
  const [first, second] = [Number(int(word(s.data, 0))), Number(int(word(s.data, 1)))];
  return {
    ...s,
    coin: pool.coin,
    slot: slotOf(s.time),
    price: pool.dollarSecond ? root * root * scale : scale / (root * root),
    usd: (pool.dollarSecond ? second : first) / 1e6,
    qty: (pool.dollarSecond ? first : second) / 10 ** pool.decimals,
    liquidity: Number(uint(word(s.data, 3))) / 10 ** ((pool.decimals + 6) / 2),
  };
}

const swaps = (await swapLogs()).map(decode).filter((s) => s.slot >= 0 && s.slot < SLOTS);
check("Block times", swaps.every((s) => Number.isInteger(s.slot)), `all ${swaps.length.toLocaleString("en-US")} swaps sit on a 12-second slot of the day`);
const covered = new Set(swaps.map((s) => s.slot));
check("The whole day", Math.min(...covered) < 25 && Math.max(...covered) >= SLOTS - 25, `first swap in slot ${Math.min(...covered)}, last in slot ${Math.max(...covered)} of ${SLOTS}`);

/**
 * The price at the end of each block: the low-fee pools' prices, weighted by their liquidity. A bot that pushes a price and
 * pulls it back does so inside one block, so it leaves no mark here.
 */
function blockPrices(coin) {
  const last = new Map();
  for (const s of swaps) if (s.coin === coin && POOLS[s.pool].sets && !last.has(s.pool)) last.set(s.pool, s);
  const bySlot = Map.groupBy(swaps.filter((s) => s.coin === coin && POOLS[s.pool].sets), (s) => s.slot);
  const raw = Array.from({ length: SLOTS }, (_, slot) => {
    for (const s of bySlot.get(slot) ?? []) last.set(s.pool, s);
    const pools = [...last.values()];
    return pools.reduce((sum, s) => sum + s.price * s.liquidity, 0) / pools.reduce((sum, s) => sum + s.liquidity, 0);
  });
  // One oversized trade can knock a pool off the market until bots trade it back, in the same block or a few later. That is
  // a dent in one pool, not a price: where the price returns within a minute, the dent is left out, and so are the trades
  // that made it and undid it.
  let dents = 0;
  const dented = new Set();
  const clean = raw.slice();
  for (let i = 1; i < SLOTS - 6; i++) {
    const before = clean[i - 1];
    if (Math.abs(raw[i] / before - 1) < 0.004) continue;
    const back = [1, 2, 3, 4, 5].find((n) => Math.abs(raw[i + n] / before - 1) < 0.0015);
    if (!back) continue;
    for (let n = 0; n < back; n++) {
      clean[i + n] = before;
      dented.add(i + n);
    }
    dented.add(i + back);
    dents += 1;
  }
  return { prices: clean, dents, dented };
}

/**
 * The day's trades, one per transaction. Left out as bots trading around others: a transaction that buys and sells the
 * same coin at once, and a buy and a sell of the same size by one account in one block. Then the trades that made and
 * undid a one-pool dent, and anything under the floor.
 */
function trades(coin, { prices, dented }) {
  const byTx = new Map();
  for (const s of swaps) {
    if (s.coin !== coin) continue;
    const key = `${s.block}:${s.tx}`;
    const t = byTx.get(key) ?? { slot: s.slot, tx: s.tx, usd: 0, qty: 0, gross: 0, who: new Set() };
    t.usd += s.usd;
    t.qty += s.qty;
    t.gross += Math.abs(s.usd);
    for (const w of s.who) t.who.add(w);
    byTx.set(key, t);
  }
  const all = [...byTx.values()];
  const oneWay = all.filter((t) => Math.abs(t.usd) >= t.gross * 0.1);
  const dropped = new Set();
  for (const block of Map.groupBy(oneWay, (t) => t.slot).values()) {
    for (const a of block) {
      if (dropped.has(a)) continue;
      const b = block.find((x) => x.tx > a.tx && !dropped.has(x) && x.usd * a.usd < 0 && Math.abs(x.qty + a.qty) < 0.05 * Math.abs(a.qty) && [...x.who].some((w) => a.who.has(w)));
      if (b) dropped.add(a).add(b);
    }
  }
  const steady = oneWay.filter((t) => !dropped.has(t));
  const real = steady.filter((t) => !dented.has(t.slot));
  const kept = real.filter((t) => Math.abs(t.usd) >= COINS[coin].minUsd).sort((a, b) => a.slot - b.slot || a.tx - b.tx);
  return {
    // Dollars going into the pool buy the coin.
    kept: kept.map((t) => ({ slot: t.slot, usd: t.usd, off: Math.abs(t.usd / t.qty) / prices[t.slot] - 1 })),
    loops: all.length - oneWay.length,
    pairs: dropped.size / 2,
    dent: steady.length - real.length,
    small: real.length - kept.length,
  };
}

/** Liquidity at each 0.2% price step the day passed through: each pool's median there, added up. */
function depthProfile(coin) {
  const step = (price) => Math.round(Math.log(price) / DEPTH_STEP);
  const own = swaps.filter((s) => s.coin === coin);
  const from = Math.min(...own.map((s) => step(s.price)));
  const to = Math.max(...own.map((s) => step(s.price)));
  const total = new Array(to - from + 1).fill(0);
  for (const pool of new Set(own.map((s) => s.pool))) {
    const seen = Map.groupBy(own.filter((s) => s.pool === pool), (s) => step(s.price));
    const steps = [...seen.keys()];
    total.forEach((_, i) => {
      const near = steps.reduce((best, k) => (Math.abs(k - from - i) < Math.abs(best - from - i) ? k : best));
      total[i] += median(seen.get(near).map((s) => s.liquidity));
    });
  }
  return { from, liquidity: total.map(Math.round) };
}

const market = {};
for (const coin of Object.keys(COINS)) {
  const priced = blockPrices(coin);
  const { prices, dents } = priced;
  const t = trades(coin, priced);
  market[coin] = { prices, trades: t.kept, depth: depthProfile(coin) };
  const volume = t.kept.reduce((sum, x) => sum + Math.abs(x.usd), 0);
  notes.push(`Cleaning, ${coin}: ${t.kept.length.toLocaleString("en-US")} trades kept, worth $${(volume / 1e6).toFixed(1)}M. Left out: ${t.loops} that bought and sold at once, ${t.pairs} same-size pairs in one block, ${t.small} under $${COINS[coin].minUsd}, ${dents} one-pool dents in the price with ${t.dent} trades`);
  console.log(`     ${notes.at(-1)}`);

  const rounds = await dayRounds(COINS[coin].oracle);
  const gaps = rounds.map((r) => Math.abs(prices[Math.min(SLOTS - 1, Math.max(0, Math.floor(slotOf(r.time))))] / r.price - 1) * 100);
  check(
    `Price of ${coin} against the oracle`,
    gaps.length >= 1 && median(gaps) <= 0.3 && Math.max(...gaps) <= 1,
    `${gaps.length} rounds, median gap ${median(gaps).toFixed(2)}%, largest ${Math.max(...gaps).toFixed(2)}%, tolerance 0.3% and 1%`,
  );
  const off = t.kept.map((x) => Math.abs(x.off) * 100);
  check(`Trades of ${coin} against the block's price`, Math.max(...off) <= 1.5, `largest gap ${Math.max(...off).toFixed(2)}%, tolerance 1.5%`);
}

// A sample of swaps, evenly spread over the day, read again from the second service.
const SAMPLE = 40;
const sample = Array.from({ length: SAMPLE }, (_, i) => swaps[Math.floor(((i + 0.5) * swaps.length) / SAMPLE)]);
let same = 0;
for (const s of sample) {
  const receipt = await rpc("eth_getTransactionReceipt", [s.hash]);
  const log = receipt?.logs.find((l) => Number(l.logIndex) === s.log);
  const block = await rpc("eth_getBlockByNumber", [`0x${s.block.toString(16)}`, false]);
  if (log && log.address.toLowerCase() === POOLS[s.pool].id && log.data === s.data && Number(receipt.blockNumber) === s.block && Number(block.timestamp) === s.time) same += 1;
}
check("Sample of trades at a second service", same === SAMPLE, `${same} of ${SAMPLE} match in pool, amounts, price, block and time, tolerance none`);

/** The two hours in which bitcoin moved most, the stretch "Play the big move" jumps to. */
const WINDOW = 7200 / SLOT_S;
const btc = market.bitcoin.prices;
let big = 0;
for (let i = 0; i + WINDOW < SLOTS; i++) if (Math.abs(btc[i + WINDOW] / btc[i] - 1) > Math.abs(btc[big + WINDOW] / btc[big] - 1)) big = i;
const clock = (slot) => new Date((DAY_START + SLOT_OFFSET + slot * SLOT_S) * 1000).toISOString().slice(11, 16);
notes.push(`Biggest two hours for bitcoin: ${clock(big)} to ${clock(big + WINDOW)} UTC, ${((btc[big + WINDOW] / btc[big] - 1) * 100).toFixed(1)}%`);
console.log(`     ${notes.at(-1)}`);

// ---------------------------------------------------------------- write

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** Whole numbers as base64 VLQ, the encoding source maps use: one character for up to ±15. */
function vlq(numbers) {
  let out = "";
  for (const n of numbers) {
    let v = n < 0 ? (-n << 1) | 1 : n << 1;
    do {
      const digit = v & 31;
      v >>>= 5;
      out += DIGITS[v ? digit | 32 : digit];
    } while (v);
  }
  return out;
}
const deltas = (a) => a.map((v, i) => (i ? v - a[i - 1] : v));

const entry = (coin) => {
  const m = market[coin];
  const { tick } = COINS[coin];
  let slot = 0;
  const packed = m.trades.flatMap((t) => {
    const row = [t.slot - slot, Math.round(t.usd / SIZE_USD), Math.round(t.off * 10_000)];
    slot = t.slot;
    return row;
  });
  return `  ${coin}: {
    tick: ${tick},
    trades: ${m.trades.length},
    depthFrom: ${m.depth.from},
    depth: [${m.depth.liquidity.join(",")}],
    prices: "${vlq(deltas(m.prices.map((p) => Math.round(p / tick))))}",
    tape: "${vlq(packed)}",
  },`;
};

const module = `/**
 * One real day of trading for the Crypto Trading dashboard: ${DAY}, midnight to midnight UTC, on the public Ethereum
 * ledger. Written by scripts/crypto-trading-data.mjs; do not edit by hand.
 *
 * Sources, all read ${READ}:
 * - Trades: the Swap events of seven public pools, through SQD's keyless Portal. https://docs.sqd.dev/en/portal/evm/overview
 *   Bitcoin is WBTC, a token on Ethereum backed one for one by bitcoin. The gold token is PAXG, one troy ounce each.
 *   Trades on a public ledger are plain public facts. SQD publishes no terms for the data.
${POOLS.map((p) => ` *   ${p.id} ${p.coin}`).join("\n")}
 * - Check only: the price oracle's rounds for the day, BTC / USD, ETH / USD and PAXG / USD, and a sample of the same trades,
 *   read through PublicNode. https://publicnode.com/terms allows showing ledger data to users. No oracle figure ships.
 *
 * Checks, with the tolerance the script stops at:
${notes.map((n) => ` * - ${n}.`).join("\n")}
 *
 * The practice account, its orders and its fee are simulated on these prices.
 */

/** The pages the dashboard names under its charts: where the trades come from and what confirms them. */
export const SOURCES = [
  { name: "Ethereum trades through SQD Portal", url: "https://docs.sqd.dev/en/portal/evm/overview" },
  { name: "Ethereum records through PublicNode", url: "https://ethereum-rpc.publicnode.com" },
  { name: "Chainlink price rounds", url: "https://data.chain.link/feeds/ethereum/mainnet/btc-usd" },
] as const;

/** Midnight UTC at the start of the day, in seconds. Slot \`i\` starts \`SLOT_OFFSET + i * SLOT_S\` seconds later. */
export const DAY_START = ${DAY_START};
export const SLOT_OFFSET = ${SLOT_OFFSET};
export const SLOT_S = ${SLOT_S};
export const SLOTS = ${SLOTS};

/** The slot where bitcoin's biggest two hours begin. */
export const BIG_MOVE = ${big};

/** Width of a price step in \`depth\`, as a share of the price. */
export const DEPTH_STEP = ${DEPTH_STEP};
/** Dollars one unit of a trade's size stands for. */
export const SIZE_USD = ${SIZE_USD};

/**
 * Each coin's day. Both strings are base64 VLQ, as in source maps:
 * - \`prices\`: the price at the end of each block, in ticks, as the change from the slot before.
 * - \`tape\`: each trade as slots since the last one, size (above 0 buys the coin), and its price against the block's in 0.01%.
 * \`depth\` is the pools' liquidity at each price step from \`exp(depthFrom * DEPTH_STEP)\` up.
 */
export const REAL = {
${Object.keys(COINS).map(entry).join("\n")}
} as const;
`;
writeFileSync(OUT, module);
console.log(`wrote ${OUT}, ${module.length} bytes`);
