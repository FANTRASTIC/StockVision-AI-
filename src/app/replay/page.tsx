'use client';

import { useCallback, useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { motion } from 'motion/react';
import { FastForward, Pause, Play } from '@phosphor-icons/react';
import { PageTitle } from '@/components/app-shell';
import { Rosette } from '@/components/icons';
import { Counting, Skeleton } from '@/components/motion';
import { changeMix, isOver, MARKETS, mixOf, nextWeek, outcomeOf, REPLAY_CASH, startReplay, type Mix, type Replay, type Weeks } from '@/lib/replay';
import { getStock } from '@/lib/stocks';
import { cn, money, percent, signedPercent } from '@/lib/utils';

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

function Intro({ onStart, error }: { onStart: () => void; error: string | null }) {
  return (
    <section className="grid items-center gap-8 overflow-hidden rounded-lg bg-felt p-6 text-felt-foreground sm:p-10 md:grid-cols-[1fr_14rem]">
      <div className="space-y-5">
        <ol className="list-decimal space-y-3 pl-5 text-lg marker:font-headline marker:font-bold marker:text-marigold">
          <li>You get {money(REPLAY_CASH)} that has nothing to do with your portfolio.</li>
          <li>Split it between cash, an S&P 500 fund and one hidden company. Change it any week you like.</li>
          <li>At the end you learn the year and the company, and how you did next to someone who bought the fund and did nothing.</li>
        </ol>
        <p className="text-felt-muted">The prices are real. It may be a crash, or it may be a good year.</p>
        {error && <p role="alert" className="font-medium text-felt-down">{error} Try again in a minute.</p>}
        <button type="button" onClick={onStart} className="rounded-md bg-marigold px-6 py-3 font-semibold text-foreground transition-colors hover:bg-felt-foreground">Deal me a year</button>
      </div>
      <div className="hidden h-64 items-center justify-center rounded-lg border-4 border-felt-foreground bg-primary text-felt-muted md:flex" aria-hidden>
        <Rosette petals={23} className="w-3/4" />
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
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <section aria-label="Prices so far" className="rounded-lg border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-headline text-2xl font-bold tabular-nums">Week {game.week + 1} <span className="text-base font-normal text-muted-foreground">of {weeks.fund.length}</span></h2>
          <ul className="flex gap-5 text-sm tabular-nums">
            <Legend color="hsl(var(--primary))" name="Fund" value={since(weeks.fund)} />
            <Legend color="hsl(var(--warn))" name="Company" value={since(weeks.company)} />
          </ul>
        </div>
        <Lines rows={rows} total={weeks.fund.length} label={`Week ${game.week + 1}. The fund is ${signedPercent(since(weeks.fund), 0)} and the company ${signedPercent(since(weeks.company), 0)} since week 1.`} lines={[['fund', 'hsl(var(--primary))'], ['company', 'hsl(var(--warn))']]} />
      </section>

      <section aria-label="Your choices" className="space-y-5 rounded-lg bg-felt p-5 text-felt-foreground sm:p-6">
        <div>
          <p className="text-sm text-felt-muted">Your money</p>
          <Counting value={total} format={money} className="font-headline text-4xl font-bold tabular-nums" />
          <p className="text-sm tabular-nums text-felt-muted">{signedPercent(total / REPLAY_CASH - 1, 1)} since week 1</p>
        </div>
        <Part label="S&P 500 fund" value={mix.fund} onChange={(v) => setPart('fund', v)} />
        <Part label="Hidden company" value={mix.company} onChange={(v) => setPart('company', v)} />
        <p className="flex justify-between border-t border-felt-line pt-3 text-sm"><span>Cash</span><span className="tabular-nums">{percent(Math.max(0, 1 - mix.fund - mix.company), 0)}</span></p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { setPlaying(false); setGame((g) => nextWeek(g, weeks)); }} className="flex items-center justify-center gap-2 rounded-md bg-marigold px-3 py-3 font-semibold text-foreground hover:bg-felt-foreground">
            <FastForward size={18} weight="fill" aria-hidden /> Next week
          </button>
          <button type="button" aria-pressed={playing} onClick={() => setPlaying(!playing)} className="flex items-center justify-center gap-2 rounded-md border border-felt-muted px-3 py-3 font-medium hover:bg-felt-line">
            {playing ? <Pause size={18} weight="fill" aria-hidden /> : <Play size={18} weight="fill" aria-hidden />}{playing ? 'Pause' : 'Let it run'}
          </button>
        </div>
      </section>
    </div>
  );
}

const Legend = ({ color, name, value }: { color: string; name: string; value: number }) => (
  <li className="flex items-center gap-2"><span aria-hidden className="h-1 w-4 rounded-sm" style={{ background: color }} />{name} <span className="font-semibold">{signedPercent(value, 0)}</span></li>
);

function Part({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 flex w-full justify-between text-sm"><span className="font-medium">{label}</span><span className="tabular-nums text-felt-muted">{percent(value, 0)} now</span></legend>
      <div className="grid grid-cols-5 gap-1">
        {STEPS.map((s) => {
          const on = Math.abs(value - s) < 0.005;
          return (
            <button key={s} type="button" aria-label={`${label} ${s * 100}%`} aria-pressed={on} onClick={() => onChange(s)} className={cn('rounded-md border py-2.5 text-sm font-medium tabular-nums', on ? 'border-felt-foreground bg-felt-foreground text-foreground' : 'border-felt-line hover:bg-felt-line')}>{s * 100}%</button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Lines({ rows, total, lines, label }: { rows: Record<string, number>[]; total: number; lines: [string, string][]; label: string }) {
  const tick = { fill: 'hsl(var(--muted-foreground))', fontSize: 12 };
  return (
    <div className="mt-4 h-72 sm:h-96" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
          {/* The empty space on the right is the future. */}
          <XAxis dataKey="week" type="number" domain={[1, total]} ticks={[1, 13, 26, 39, total]} tickFormatter={(w) => `Week ${w}`} tickLine={false} axisLine={false} tick={tick} />
          <YAxis domain={[(min: number) => Math.min(80, Math.floor(min / 10) * 10), (max: number) => Math.max(120, Math.ceil(max / 10) * 10)]} tickFormatter={(v) => signedPercent(v / 100 - 1, 0)} width={52} tickLine={false} axisLine={false} tick={tick} />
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
    <div className="space-y-6" aria-live="polite">
      <motion.section initial={{ opacity: 0, rotateX: 60 }} animate={{ opacity: 1, rotateX: 0 }} transition={{ duration: 0.6 }} style={{ transformPerspective: 1200 }} className="rounded-lg bg-marigold p-6 text-foreground sm:p-8">
        <p className="font-medium">It was</p>
        <h2 className="font-headline text-3xl font-bold sm:text-5xl">{market.when}</h2>
        <p className="mt-3 max-w-2xl text-lg">{market.story}</p>
      </motion.section>
      <div className="grid items-start gap-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <div className="space-y-5">
          <dl className="divide-y rounded-lg border bg-card px-5">
            {[['You', you], ['The fund, bought once and kept', fund], [`${name}, the hidden company`, company]].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-3.5">
                <dt>{label}</dt>
                <dd className={cn('font-headline text-2xl font-bold tabular-nums', Number(value) >= 0 ? 'text-up' : 'text-down')}>{signedPercent(Number(value), 0)}</dd>
              </div>
            ))}
          </dl>
          {notes.map((n) => <p key={n}>{n}</p>)}
          <p className="text-sm text-muted-foreground">Real weekly prices, without dividends, fees or tax.</p>
          <button type="button" onClick={onAgain} className="rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90">Deal me another year</button>
        </div>
        <section aria-label="Your year" className="rounded-lg border bg-card p-4 sm:p-6">
          <ul className="flex gap-5 text-sm"><Legend color="hsl(var(--down))" name="You" value={you} /><Legend color="hsl(var(--primary))" name="Fund" value={fund} /></ul>
          <Lines rows={rows} total={rows.length} label={`Over the year you made ${signedPercent(you, 0)} and the fund ${signedPercent(fund, 0)}.`} lines={[['fund', 'hsl(var(--primary))'], ['you', 'hsl(var(--down))']]} />
        </section>
      </div>
    </div>
  );
}
