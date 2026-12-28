'use client';

import { useCallback, useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { FastForward, Pause, Play } from '@phosphor-icons/react';
import { PageTitle } from '@/components/app-shell';
import { Deal, Draw, Skeleton } from '@/components/motion';
import { BELOW, TICK } from '@/components/price-chart';
import { Spark } from '@/components/spark';
import { Button } from '@/components/ui/button';
import { chip } from '@/components/ui/chip';
import { changeMix, isOver, MARKETS, mixOf, nextWeek, outcomeOf, REPLAY_CASH, startReplay, type Mix, type Replay, type Weeks } from '@/lib/replay';
import { getStock } from '@/lib/stocks';
import { cn, money, percent, signedPercent, tone } from '@/lib/utils';

const PLAYED = 'stockwise.replays';
const STEPS = [0, 0.25, 0.5, 0.75, 1];

function readPlayed(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(PLAYED) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** A market not played yet, or any but the last one when all have been played. */
function pick(played: string[]) {
  const fresh = MARKETS.filter((m) => !played.includes(m.id));
  const from = fresh.length ? fresh : MARKETS.filter((m) => m.id !== played.at(-1));
  return from[Math.floor(Math.random() * from.length)];
}

export default function ReplayPage() {
  const [market, setMarket] = useState<(typeof MARKETS)[number] | null>(null);
  const [weeks, setWeeks] = useState<Weeks | null>(null);
  const [error, setError] = useState<string | null>(null);

  const deal = useCallback(async () => {
    const chosen = pick(readPlayed());
    setMarket(chosen);
    setWeeks(null);
    setError(null);
    try {
      const res = await fetch(`/api/replay?id=${chosen.id}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setWeeks(body);
    } catch (e) {
      setMarket(null);
      setError(e instanceof Error && e.message ? e.message : 'The old prices aren’t available right now.');
    }
  }, []);

  return (
    <>
      <PageTitle title="Market replay">Live through a real year in the market, one week at a time. You won’t know which year it was until it’s over.</PageTitle>
      {!market ? (
        <Intro onStart={deal} error={error} />
      ) : !weeks ? (
        <div><span className="sr-only">Finding a year</span><Skeleton className="h-[30rem] w-full" /></div>
      ) : (
        <Game key={market.id} market={market} weeks={weeks} onAgain={deal} />
      )}
    </>
  );
}

const RULES = [
  <>You get {money(REPLAY_CASH)} that has nothing to do with your portfolio.</>,
  <>Split it between cash, an S&P 500 fund and one hidden company. Change it any week you like.</>,
  <>At the end you learn the year and the company, and how you did next to someone who bought the fund and did nothing.</>,
];

function Intro({ onStart, error }: { onStart: () => void; error: string | null }) {
  return (
    <section className="grid gap-10 md:grid-cols-[minmax(0,1fr)_15rem] lg:gap-20">
      <div>
        <ol className="divide-y">
          {RULES.map((rule, i) => (
            <li key={i} className="grid grid-cols-[2.5rem_1fr] items-baseline py-4 text-lg first:pt-0"><span className="font-headline text-signal">{i + 1}</span><span className="max-w-xl">{rule}</span></li>
          ))}
        </ol>
        <p className="mt-5 text-muted-foreground">The prices are real. It may be a crash, or it may be a good year.</p>
        {error && <p role="alert" className="mt-3 font-medium text-signal">{error} Try again in a minute.</p>}
        <Button size="lg" onClick={onStart} className="mt-5">Deal me a year</Button>
      </div>
      {/* A year whose first months are known and whose rest is not. */}
      <div className="hidden aspect-[5/7] flex-col justify-between rounded-lg border bg-card p-5 md:flex" aria-hidden>
        <span className="font-headline text-4xl">????</span>
        <svg viewBox="0 0 100 60" fill="none" className="bg-graph w-full">
          <path d="M0 34L8 28L16 32L24 20L32 25L40 16" stroke="hsl(var(--foreground))" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M40 16L100 6M40 16L100 54" stroke="hsl(var(--signal))" strokeWidth="1.4" strokeDasharray="3 3" />
        </svg>
        <span className="self-end font-headline text-4xl [transform:rotate(180deg)]">????</span>
      </div>
    </section>
  );
}

function Game({ market, weeks, onAgain }: { market: (typeof MARKETS)[number]; weeks: Weeks; onAgain: () => void }) {
  const [game, setGame] = useState<Replay>(startReplay);
  const [playing, setPlaying] = useState(false);
  const over = isOver(game, weeks);
  const mix = mixOf(game, weeks);
  const total = game.totals[game.week];

  useEffect(() => {
    if (!playing || over) return;
    const timer = setInterval(() => document.visibilityState === 'visible' && setGame((g) => nextWeek(g, weeks)), 700);
    return () => clearInterval(timer);
  }, [playing, over, weeks]);

  useEffect(() => {
    if (!over) return;
    try {
      const played = readPlayed();
      // Starts a new round once every market has been seen.
      const round = played.length >= MARKETS.length ? [] : played;
      localStorage.setItem(PLAYED, JSON.stringify([...round.filter((id) => id !== market.id), market.id]));
    } catch {
      // Without storage, a market may simply come up twice.
    }
  }, [over, market.id]);

  const setPart = (key: keyof Mix, value: number) => {
    setPlaying(false); // A decision deserves a pause.
    setGame((g) => {
      const now = mixOf(g, weeks);
      const other = key === 'fund' ? 'company' : 'fund';
      return changeMix(g, weeks, { ...now, [key]: value, [other]: Math.min(now[other], 1 - value) } as Mix);
    });
  };

  if (over) return <Ending market={market} weeks={weeks} game={game} onAgain={onAgain} />;

  const rows = weeks.fund.slice(0, game.week + 1).map((fund, i) => ({ week: i + 1, fund, company: weeks.company[i] }));
  const since = (list: number[]) => list[game.week] / 100 - 1;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-label="Prices so far" className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-2xl font-medium tracking-tight tabular-nums">Week {game.week + 1} <span className="text-base font-normal text-muted-foreground">of {weeks.fund.length}</span></h2>
          <ul className="flex gap-5 tabular-nums">
            <Legend color={FUND} name="Fund" value={since(weeks.fund)} />
            <Legend color={OTHER} name="Company" value={since(weeks.company)} />
          </ul>
        </div>
        <Lines rows={rows} total={weeks.fund.length} label={`Week ${game.week + 1}. The fund is ${signedPercent(since(weeks.fund), 0)} and the company ${signedPercent(since(weeks.company), 0)} since week 1.`} lines={[['fund', FUND], ['company', OTHER]]} />
      </section>

      <section aria-label="Your choices" className="space-y-6 rounded-lg border bg-card p-6">
        <div>
          <p className="text-muted-foreground">Your money</p>
          <p className="text-4xl font-medium tracking-tight tabular-nums">{money(total)}</p>
          <p className="tabular-nums text-muted-foreground"><span className={cn('font-semibold', total > REPLAY_CASH && 'text-up', total < REPLAY_CASH && 'text-down')}>{signedPercent(total / REPLAY_CASH - 1, 1)}</span> since week 1</p>
        </div>
        <Part label="S&P 500 fund" value={mix.fund} onChange={(v) => setPart('fund', v)} />
        <Part label="Hidden company" value={mix.company} onChange={(v) => setPart('company', v)} />
        <p className="flex justify-between border-t pt-3"><span>Cash</span><span className="tabular-nums">{percent(Math.max(0, 1 - mix.fund - mix.company), 0)}</span></p>
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" className="px-3" onClick={() => { setPlaying(false); setGame((g) => nextWeek(g, weeks)); }}><FastForward weight="fill" aria-hidden /> Next week</Button>
          <Button size="lg" variant="outline" className="px-3" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
            {playing ? <Pause weight="fill" aria-hidden /> : <Play weight="fill" aria-hidden />}{playing ? 'Pause' : 'Let it run'}
          </Button>
        </div>
      </section>
    </div>
  );
}

const FUND = 'hsl(var(--signal))';
const OTHER = 'hsl(var(--foreground))';

const Legend = ({ color, name, value }: { color: string; name: string; value: number }) => (
  <li className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-5" style={{ background: color }} />{name} <span className="font-semibold">{signedPercent(value, 0)}</span></li>
);

function Part({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 flex w-full justify-between"><span className="font-medium">{label}</span><span className="tabular-nums text-muted-foreground">{percent(value, 0)} now</span></legend>
      <div className="grid grid-cols-5 gap-1">
        {STEPS.map((s) => {
          const on = Math.abs(value - s) < 0.005;
          return (
            <button key={s} type="button" aria-label={`${label} ${s * 100}%`} aria-pressed={on} onClick={() => onChange(s)} className={chip(on, 'px-0 py-2.5 tabular-nums')}>{s * 100}%</button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Lines({ rows, total, lines, label }: { rows: Record<string, number>[]; total: number; lines: [string, string][]; label: string }) {
  // Even steps that include 0%, which is 100 here.
  const values = rows.flatMap((r) => lines.map(([key]) => r[key]));
  const [low, high] = [Math.min(80, ...values), Math.max(120, ...values)];
  const step = [10, 20, 50, 100].find((s) => (high - low) / s <= 6) ?? 200;
  const from = Math.floor((low - 100) / step);
  const ticks = Array.from({ length: Math.ceil((high - 100) / step) - from + 1 }, (_, i) => 100 + (from + i) * step);
  return (
    <div className="mt-4 h-72 sm:h-96" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 0, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="hsl(var(--grid))" />
          {/* The empty space on the right is the future. */}
          <XAxis dataKey="week" type="number" domain={[1, total]} ticks={[1, 13, 26, 39, total]} tickFormatter={(w) => `Week ${w}`} {...BELOW} tickLine={false} axisLine={false} tick={TICK} />
          <YAxis orientation="right" domain={[ticks[0], ticks[ticks.length - 1]]} ticks={ticks} tickFormatter={(v) => signedPercent(v / 100 - 1, 0)} width={52} tickLine={false} axisLine={false} tick={TICK} />
          {lines.map(([key, color]) => <Line key={key} dataKey={key} type="linear" stroke={color} strokeWidth={2.5} dot={rows.length === 1} isAnimationActive={false} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function Ending({ market, weeks, game, onAgain }: { market: (typeof MARKETS)[number]; weeks: Weeks; game: Replay; onAgain: () => void }) {
  const { you, fund, company, notes } = outcomeOf(game, weeks);
  const name = getStock(market.company)!.name;
  const rows = weeks.fund.map((f, i) => ({ week: i + 1, fund: f, you: (game.totals[i] / REPLAY_CASH) * 100 }));
  return (
    <div aria-live="polite">
      <section className="grid items-center gap-8 md:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14">
        {/* The year, turned up at last. */}
        <Deal className="w-44 md:w-auto">
          <div className="inverse flex aspect-[5/7] flex-col rounded-lg border bg-card text-foreground">
            <p className="px-4 pt-3 text-2xl font-semibold">{market.company}</p>
            <div className="bg-graph my-3 flex flex-1 py-3"><Spark points={weeks.company} mark={weeks.company[0]} width={2} className="h-full w-full" /></div>
            <p className="px-4 pb-3 text-sm">{name}, the hidden company</p>
          </div>
        </Deal>
        <div>
          <p className="text-lg text-muted-foreground">It was</p>
          <h2 className="font-headline text-5xl sm:text-7xl">{market.when}</h2>
          <p className="mt-4 max-w-2xl text-lg">{market.story}</p>
        </div>
      </section>
      <div className="grid gap-8 pt-8 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-14">
        <div>
          <dl className="divide-y">
            {[['You', you], ['The fund, bought once and kept', fund], [`${name}, the hidden company`, company]].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-3.5 first:pt-0">
                <dt>{label}</dt>
                <dd className={cn('text-2xl font-medium tracking-tight tabular-nums', tone(signedPercent(Number(value), 0)))}>{signedPercent(Number(value), 0)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 space-y-3">{notes.map((n) => <p key={n}>{n}</p>)}</div>
          <p className="mt-3 text-sm text-muted-foreground">Real weekly prices, without dividends, fees or tax.</p>
          <Button size="lg" onClick={onAgain} className="mt-6">Deal me another year</Button>
        </div>
        <section aria-label="Your year" className="min-w-0">
          <ul className="flex gap-5"><Legend color={OTHER} name="You" value={you} /><Legend color={FUND} name="Fund" value={fund} /></ul>
          <Draw><Lines rows={rows} total={rows.length} label={`Over the year you made ${signedPercent(you, 0)} and the fund ${signedPercent(fund, 0)}.`} lines={[['fund', FUND], ['you', OTHER]]} /></Draw>
        </section>
      </div>
    </div>
  );
}
