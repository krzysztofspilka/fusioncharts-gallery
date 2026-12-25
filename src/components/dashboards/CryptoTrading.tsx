import { useMemo, useState } from "react";
import { CONTROL, KpiGrid, KpiTile, Panel, ScenarioButton, Segmented, StatusBar, useNarrow, useReducedMotion, useSimulation, type Delta } from "@/components/dashboards/kit";
import {
  AVERAGE_COLOR,
  candleAcross,
  candleSource,
  CASH_COLOR,
  causeSource,
  COIN_COLOR,
  coinPrice,
  compareSource,
  COST_COLOR,
  depthAcross,
  depthSource,
  gainSource,
  holdingsSource,
  PAID_COLOR,
  SIDE_COLOR,
  signedPct,
  signedUsd,
  tradeSpan,
  tradesSource,
  usd,
} from "@/components/dashboards/CryptoTrading.charts";
import { AlertsPanel, CoinDot, coinsText, EMPTY_TICKET, GAIN, Key, KeyList, PriceChart, Pushed, Slot, Ticket, type TicketForm } from "@/components/dashboards/CryptoTrading.parts";
import { SOURCES } from "@/components/dashboards/CryptoTrading.real";
import {
  accountValue,
  addAlert,
  advance,
  averagePaid,
  cancel,
  CANDLE,
  cashOut,
  clockAt,
  coinOf,
  COINS,
  createSim,
  DAY_NAME,
  dayMove,
  freeCash,
  LAST_SLOT,
  moodOf,
  OPEN_SLOT,
  place,
  priceAt,
  QUARTER,
  removeAlert,
  START_CASH,
  STORY,
  tradesIn,
  type CoinId,
  type Mood,
  type Sim,
} from "@/components/dashboards/CryptoTrading.sim";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";

const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];

type Speed = "pause" | "slow" | "fast";
const SPEEDS: { value: Speed; label: string }[] = [
  { value: "pause", label: "Pause" },
  { value: "slow", label: "Slow" },
  { value: "fast", label: "Fast" },
];
const COIN_OPTIONS = COINS.map((c) => ({ value: c.id, label: c.name }));

const MOOD_TITLE: Record<Mood, string> = { steady: "is steady", up: "is edging up", down: "is edging down", rising: "is rising fast", falling: "is falling fast" };
/** How long a message about a filled order or a reached alert stays in the bar, in blocks. */
const NOTICE_BLOCKS = 40;
/** Seconds the scripted stretch takes: two blocks every 200 ms. */
const STORY_SECONDS = (STORY.to - STORY.from) / 10;

const deltaOf = (n: number, text: string): Delta => ({ text, direction: Math.abs(n) < 0.5 ? "flat" : n > 0 ? "up" : "down", good: n > 0 });

export default function CryptoTrading() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const [coin, setCoin] = useState<CoinId>("bitcoin");
  const [speed, setSpeed] = useState<Speed>(reduced ? "slow" : "fast");
  const [story, setStory] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [form, setForm] = useState<TicketForm>(EMPTY_TICKET);

  // Phones take the same blocks in fewer, larger steps, so the charts redraw half as often.
  const beat = speed === "slow" && !story ? 1000 : narrow ? 400 : 200;
  const blocks = beat === 1000 ? 1 : (beat / 200) * (story ? 2 : 1);
  const [sim, setSim] = useSimulation<Sim>(() => createSim(OPEN_SLOT), (s) => advance(s, story ? Math.max(1, Math.min(blocks, STORY.to - s.slot)) : blocks), beat, speed !== "pause");
  const over = sim.slot >= LAST_SLOT;
  // The scripted stretch ends where the first fall after the climb does. The day then runs on at its normal pace.
  const playing = story && sim.slot < STORY.to;
  if (story && !playing) setStory(false);

  const c = coinOf(coin);
  const mood = moodOf(coin, sim.slot);
  const price = priceAt(coin, sim.slot);
  const value = accountValue(sim);
  const gain = value - START_CASH;
  const sold = cashOut(sim);
  const cash = freeCash(sim);
  const worth = sim.held[coin] * price;
  const paid = averagePaid(sim, coin);
  const notice = sim.notice && sim.slot - sim.notice.slot < NOTICE_BLOCKS ? sim.notice.text : null;

  const span = tradeSpan(sim, picked);
  const { bought, share } = useMemo(() => {
    const all = tradesIn(coin, span.from, span.to);
    const buys = all.reduce((sum, t) => (t.buy ? sum + t.usd : sum), 0);
    const total = all.reduce((sum, t) => sum + t.usd, 0);
    return { bought: total > 0, share: total ? buys / total : 0 };
  }, [coin, span.from, span.to]);

  const pickCoin = (next: CoinId) => {
    setCoin(next);
    setPicked(null);
    // The price typed for one coin means nothing for the next.
    if (next !== coin) setForm((f) => ({ ...f, all: false, limit: f.kind === "limit" ? (priceAt(next, sim.slot) * (f.side === "buy" ? 0.99 : 1.01)).toFixed(coinOf(next).digits) : "" }));
  };
  const play = () => {
    pickCoin("bitcoin");
    setStory(true);
    if (speed === "pause") setSpeed("fast");
    // Forward, the account lives through the hours in between. Back, the practice day starts over.
    setSim((s) => (s.slot <= STORY.from ? advance(s, STORY.from - s.slot) : { ...createSim(STORY.from), event: s.event + 1, notice: { slot: STORY.from, text: "practice account started over" } }));
  };
  const restart = () => {
    setStory(false);
    setPicked(null);
    setSim((s) => ({ ...createSim(OPEN_SLOT), event: s.event + 1 }));
  };

  const shown = `${mode}|${narrow}`;
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar
        label="Practice account status"
        status={mood === "rising" || mood === "falling" ? "watch" : "normal"}
        title={over ? "That was the whole day" : `${c.name} ${MOOD_TITLE[mood]}`}
        detail={over ? `Your account ended at ${usd(value)}` : notice ? `${clockAt(sim.slot)} UTC, ${notice}` : `${DAY_NAME}, ${clockAt(sim.slot)} UTC, pretend money`}
      >
        <Segmented label="Coin" options={COIN_OPTIONS} value={coin} onChange={pickCoin} />
        {over ? (
          <button type="button" onClick={restart} className={CONTROL}>
            Start again
          </button>
        ) : (
          // The scenario runs at its own pace, so the pace is only offered outside it.
          !playing && <Segmented label="Speed" options={SPEEDS} value={speed} onChange={setSpeed} />
        )}
        <ScenarioButton label="Play big move" playing={playing} duration={STORY_SECONDS} progress={(sim.slot - STORY.from) / (STORY.to - STORY.from)} onPlay={play} onStop={() => setStory(false)} />
      </StatusBar>

      <KpiGrid count={4} oneRow>
        <KpiTile label="Account value" value={usd(value, 0)} delta={deltaOf(gain, `${signedUsd(gain)} today`)} />
        <KpiTile label="If you sold it all now" value={usd(sold, 0)} note={`After ${usd(value - sold, 0)} in costs`} />
        <KpiTile label={`Your ${c.noun}`} value={usd(worth, 0)} delta={paid === null ? undefined : deltaOf(worth - sim.paid[coin], `${signedUsd(worth - sim.paid[coin])} so far`)} note={paid === null ? "None held" : undefined} />
        <KpiTile label="Cash to spend" value={usd(cash, 0)} note={sim.cash - cash > 0.005 ? `${usd(sim.cash - cash, 0)} set aside` : "None set aside"} />
      </KpiGrid>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <Slot>
          <Panel
            title={`${c.name} price`}
            subtitle={c.traded}
            aside={
              <p className="text-right">
                <span className="block text-[1.75rem] font-medium leading-none tabular-nums tracking-tight text-ink">{coinPrice(coin, price)}</span>
                <span className={cn("mt-1 block text-[13px] leading-5 tabular-nums", GAIN(dayMove(coin, sim.slot)))}>{signedPct(dayMove(coin, sim.slot))} today</span>
              </p>
            }
          >
            <PriceChart sim={sim} coin={coin} mode={mode} narrow={narrow} />
            <KeyList label="Price colors">
              <Key line color={COIN_COLOR[coin][mode]} label={`${c.name} now`} />
              <Key line color={AVERAGE_COLOR[mode]} label="15-minute average" />
              {narrow && <Key line color={PAID_COLOR[mode]} label="What you paid" />}
              <Key line color={COST_COLOR[mode]} label="Your alerts" />
            </KeyList>
          </Panel>
        </Slot>
        <Slot>
          <Ticket sim={sim} coin={coin} form={form} onForm={setForm} onPlace={(order) => setSim((s) => place(s, order))} onCancel={(id) => setSim((s) => cancel(s, id))} />
        </Slot>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Slot className="xl:col-span-7">
          <Panel title="Your gain or loss today" subtitle="Dollars, every quarter hour" simulated value={signedUsd(gain)} tone={gain < 0 ? "bad" : "ok"}>
            <Pushed
              packs={CHARTS}
              type="column2d"
              label={`Your account against the ${usd(START_CASH, 0)} it started with, every quarter hour since midnight`}
              className="h-[240px] sm:h-[280px]"
              version={shown}
              choice={String(sim.event)}
              tick={`${Math.floor(sim.slot / QUARTER)}|${Math.round(gain / 4)}`}
              build={() => gainSource(sim, mode, narrow)}
            />
          </Panel>
        </Slot>
        <Slot className="xl:col-span-5">
          <Panel title="Where it came from" subtitle="Dollars from the market and from costs" simulated>
            <Pushed
              packs={CHARTS}
              type="waterfall2d"
              label="Today's change split into each coin's price move and your trading costs"
              className="h-[240px] sm:h-[280px]"
              version={shown}
              choice={String(sim.event)}
              tick={[gain, ...COINS.map((x) => sim.market[x.id])].map(Math.round).join()}
              build={() => causeSource(sim, mode)}
            />
          </Panel>
        </Slot>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Slot className="xl:col-span-4">
          <Panel title="What you hold" subtitle="Pick a coin to see it everywhere" simulated>
            <Pushed
              packs={CHARTS}
              type="doughnut2d"
              label="What your account is made of, by value"
              className="h-[240px]"
              interactive
              version={shown}
              choice={`${coin}|${sim.event}`}
              tick={Math.round(gain / 20)}
              minGap={2000}
              onPlot={(click) => {
                const hit = COINS.find((x) => x.name === click.categoryLabel);
                if (hit) pickCoin(hit.id);
              }}
              build={() => holdingsSource(sim, coin, mode)}
            />
            <Holdings sim={sim} coin={coin} onPick={pickCoin} />
          </Panel>
        </Slot>
        <Slot className="xl:col-span-8">
          <Panel title="Five-minute candles" subtitle="Click one to see its trades" aside={<Traded sim={sim} coin={coin} />}>
            <Pushed
              packs={POWER}
              type="candlestick"
              label={`${c.name} in five-minute candles with the dollars traded, the last ${narrow ? "two" : "four"} hours`}
              className="h-[320px] sm:h-[440px]"
              interactive
              version={shown}
              choice={`${coin}|${picked}`}
              tick={sim.slot}
              onAcross={(share) => {
                const candle = candleAcross(sim, coin, share, narrow);
                if (candle) setPicked(candle.slot === picked ? null : candle.slot);
              }}
              build={() => candleSource(sim, coin, picked, mode, narrow)}
            />
          </Panel>
        </Slot>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-2">
        <Slot>
          <Panel title="Room to trade" subtitle="Click a price to wait for it">
            <Pushed
              packs={CHARTS}
              type="msarea"
              label={`Dollars it takes to move the ${c.noun} price, up to 2% either way`}
              className="h-[280px] sm:h-[320px]"
              interactive
              version={shown}
              choice={coin}
              tick={Math.round(price * (5000 / priceAt(coin, 0)))}
              minGap={1500}
              onAcross={(share) => {
                const at = depthAcross(coin, sim.slot, share);
                if (Math.abs(at / price - 1) > 1e-6) setForm((f) => ({ ...f, kind: "limit", side: at < price ? "buy" : "sell", all: false, limit: at.toFixed(c.digits) }));
              }}
              build={() => depthSource(sim, coin, mode, narrow)}
            />
            <KeyList label="Depth colors">
              <Key color={SIDE_COLOR.buy[mode]} label="Buyers below the price" />
              <Key color={SIDE_COLOR.sell[mode]} label="Sellers above it" />
            </KeyList>
          </Panel>
        </Slot>
        <Slot>
          <Panel
            title={picked === null ? "Latest trades" : `Trades from ${clockAt(picked)} to ${clockAt(picked + CANDLE)}`}
            subtitle={bought ? `${Math.round(share * 100)}% of the money was buying` : "No trades in this stretch"}
            aside={
              picked !== null && (
                <button type="button" onClick={() => setPicked(null)} className={CONTROL}>
                  Back to latest
                </button>
              )
            }
          >
            <Pushed
              packs={CHARTS}
              type="bubble"
              label={`Real ${c.noun} trades by time and price, sized by dollars`}
              className="h-[280px] sm:h-[320px]"
              version={shown}
              choice={`${coin}|${picked}`}
              tick={picked === null ? sim.slot : span.to}
              build={() => tradesSource(sim, coin, picked, mode, narrow)}
            />
            <KeyList label="Trade colors">
              <Key color={SIDE_COLOR.buy[mode]} label="Bought" />
              <Key color={SIDE_COLOR.sell[mode]} label="Sold" />
            </KeyList>
          </Panel>
        </Slot>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Slot className="xl:col-span-7">
          <Panel title="Coins since midnight" subtitle="Click a line to switch to it">
            <Pushed
              packs={CHARTS}
              type="msline"
              label="Each coin's price change since midnight, in percent"
              className="h-[280px] sm:h-[320px]"
              interactive
              version={shown}
              choice={coin}
              tick={`${Math.floor(sim.slot / QUARTER)}|${Math.round(dayMove(coin, sim.slot) * 1000)}`}
              minGap={1500}
              onPlot={(click) => {
                const hit = COINS[click.datasetIndex ?? -1];
                if (hit) pickCoin(hit.id);
              }}
              build={() => compareSource(sim, coin, mode, narrow)}
            />
            <KeyList label="Coin colors">
              {COINS.map((x) => (
                <Key key={x.id} line color={COIN_COLOR[x.id][mode]} label={`${x.name} ${signedPct(dayMove(x.id, sim.slot))}`} />
              ))}
            </KeyList>
          </Panel>
        </Slot>
        <Slot className="xl:col-span-5">
          <AlertsPanel sim={sim} coin={coin} mode={mode} onAdd={(at) => setSim((s) => addAlert(s, coin, at))} onRemove={(id) => setSim((s) => removeAlert(s, id))} onPick={pickCoin} />
        </Slot>
      </div>

      <p className="text-[13px] text-muted">
        Prices and trades are real, from {DAY_NAME}, 2026, on the public Ethereum ledger. Bitcoin and gold trade there as tokens, each backed one for one. Your account and its 1% fee are simulated, and price impact is estimated from the depth the market had that day. Sources:{" "}
        {SOURCES.map((s, i) => (
          <span key={s.url}>
            {i > 0 && ", "}
            <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
              {s.name}
            </a>
          </span>
        ))}
      </p>
    </div>
  );
}

/** Dollars traded in the candle that is forming. */
function Traded({ sim, coin }: { sim: Sim; coin: CoinId }) {
  const from = Math.floor(sim.slot / CANDLE) * CANDLE;
  const total = tradesIn(coin, from, sim.slot).reduce((sum, t) => sum + t.usd, 0);
  return (
    <p className="text-right text-[13px] leading-5 text-muted">
      <span className="block text-base font-medium tabular-nums text-ink">{usd(total, 0)}</span>
      traded since {clockAt(from)}
    </p>
  );
}

function Holdings({ sim, coin, onPick }: { sim: Sim; coin: CoinId; onPick: (coin: CoinId) => void }) {
  const { mode } = useTheme();
  return (
    <ul className="mt-3 space-y-1 text-sm" aria-label="Holdings">
      {COINS.map((x) => {
        const worth = sim.held[x.id] * priceAt(x.id, sim.slot);
        const gain = worth - sim.paid[x.id];
        return (
          <li key={x.id}>
            <button type="button" onClick={() => onPick(x.id)} aria-pressed={x.id === coin} className={cn("flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1 text-left hover:bg-surface2", x.id === coin && "bg-surface2")}>
              <CoinDot coin={x.id} mode={mode} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-5 text-ink">{x.name}</span>
                <span className="block text-[13px] leading-[18px] tabular-nums text-muted">{coinsText(x.id, sim.held[x.id])}</span>
              </span>
              <span className="text-right tabular-nums">
                <span className="block leading-5 text-ink">{usd(worth)}</span>
                <span className={cn("block text-[13px] leading-[18px]", GAIN(gain))}>{signedUsd(gain, 2)}</span>
              </span>
            </button>
          </li>
        );
      })}
      <li className="flex min-h-9 items-center gap-2.5 px-2.5">
        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: CASH_COLOR[mode] }} aria-hidden="true" />
        <span className="flex-1 font-medium text-ink">Cash</span>
        <span className="tabular-nums text-ink">{usd(sim.cash)}</span>
      </li>
    </ul>
  );
}
