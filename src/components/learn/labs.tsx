'use client';

import { useId, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, YAxis } from 'recharts';
import { Check } from '@phosphor-icons/react';
import { Indicators } from '../indicators';
import { LossTable } from '../loss-table';
import { Draw, Skeleton } from '../motion';
import { TICK } from '../price-chart';
import { History, LastPrice } from '../stock-panel';
import { StockSelect } from '../stock-select';
import { TradePanel } from '../trade-panel';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { useHistories, useQuotes } from '@/hooks/use-market';
import { compare, type Compared } from '@/lib/compare';
import { checkReason } from '@/lib/feedback';
import type { Lesson } from '@/lib/learn';
import { BENCHMARK, getStock } from '@/lib/stocks';
import { cn, money, shareCount, signedMoney, signedPercent } from '@/lib/utils';

/** The "try it" side of a lesson: the same idea on real prices, one step from a practice trade. */
export function Lab({ lesson, at }: { lesson: Lesson; at: number }) {
  const Bench = LABS[lesson.id];
  return (
    <section aria-label="Try it" data-lab>
      <h2 className="font-headline text-xl font-bold">Try it on real prices</h2>
      <p aria-live="polite" className="mb-6 mt-2 min-h-14 text-lg text-signal">{lesson.cards[at].now}</p>
      <Bench />
    </section>
  );
}

/** Turns what is on the bench into a practice trade, without leaving the lesson. */
function TradeStep({ ticker, amount, reason = '' }: { ticker: string; amount?: string; reason?: string }) {
  const { quotes } = useQuotes();
  const [open, setOpen] = useState(false);
  const stock = getStock(ticker)!;
  return (
    <div className="mt-6 border-t pt-5">
      {open
        ? <TradePanel key={ticker} stock={stock} quote={quotes[ticker]} startAmount={amount} startReason={reason} showRisk={false} />
        : <Button variant="outline" onClick={() => setOpen(true)}>Make it a practice trade in {stock.name}</Button>}
    </div>
  );
}

const Amount = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Practice dollars</Label>
      <Input id={id} type="number" inputMode="decimal" min="1" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
};

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5"><dt>{label}</dt><dd className="font-semibold tabular-nums">{children}</dd></div>
);

function PieceLab() {
  const id = useId();
  const { quotes, loading } = useQuotes();
  const [ticker, setTicker] = useState('AAPL');
  const [amount, setAmount] = useState('100');
  const [move, setMove] = useState(0);
  const price = quotes[ticker]?.price;
  const dollars = Math.max(0, Number(amount) || 0);
  const gain = (dollars * move) / 100;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2"><StockSelect label="Company" value={ticker} onChange={setTicker} /><Amount value={amount} onChange={setAmount} /></div>
      <div className="mt-6">
        <label htmlFor={id} className="flex justify-between font-medium"><span>What if the price moves?</span><span className="tabular-nums">{signedPercent(move / 100, 0)}</span></label>
        <input id={id} type="range" min={-60} max={60} step={5} value={move} onChange={(e) => setMove(Number(e.target.value))} className="mt-2 h-8 w-full accent-[hsl(var(--signal))]" />
      </div>
      <dl className="mt-3 divide-y border-y">
        <Row label="Shares you own">{price ? shareCount(dollars / price) : loading ? <Skeleton className="h-5 w-16" /> : 'No price now'}</Row>
        <Row label="Your piece is worth">{money(dollars + gain)}</Row>
        <Row label="Gain or loss on paper"><span className={cn(gain > 0 && 'text-up', gain < 0 && 'text-down')}>{signedMoney(gain)}</span></Row>
        <Row label="Cash you got from it">{money(0)}</Row>
      </dl>
      <p className="mt-2 text-sm text-muted-foreground">Cash arrives when you sell, not before.</p>
      <TradeStep ticker={ticker} amount={amount} />
    </>
  );
}

function PriceLab() {
  const { quotes, loading } = useQuotes();
  const [ticker, setTicker] = useState('KO');
  const quote = quotes[ticker];
  return (
    <>
      <div className="mb-5"><StockSelect label="Company" value={ticker} onChange={setTicker} /></div>
      <LastPrice quote={quote} loading={loading} />
      {quote && (
        <p className="mt-4 border-y py-3 tabular-nums">
          {money(quote.price)} − {money(quote.previousClose)} = <span className="font-semibold">{signedMoney(quote.change)}</span>, which is <span className="font-semibold">{signedPercent(quote.changePercent)}</span> of the previous close.
        </p>
      )}
      <div className="mt-4"><History stock={getStock(ticker)!} className="h-64" /></div>
      <TradeStep ticker={ticker} />
    </>
  );
}

/** Lines that all start at 100. The amber one is the one to look at. */
function Lines({ lines, main, label }: { lines: Record<string, number[]>; main: string; label: string }) {
  const names = Object.keys(lines);
  const rows = lines[names[0]].map((_, i) => Object.fromEntries(names.map((n) => [n, lines[n][i]])));
  return (
    <Draw key={names.join() + rows.length} className="h-56">
      <div className="h-full" role="img" aria-label={label}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 0, left: 0, bottom: 8 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--grid))" />
            <YAxis orientation="right" domain={['auto', 'auto']} tickFormatter={(v) => signedPercent(v / 100 - 1, 0)} width={56} tickLine={false} axisLine={false} tick={TICK} />
            <ReferenceLine y={100} stroke="hsl(var(--muted-foreground))" strokeDasharray="2 4" />
            {names.filter((n) => n !== main).map((n) => <Line key={n} dataKey={n} stroke="hsl(var(--muted-foreground))" strokeWidth={1.25} dot={false} isAnimationActive={false} />)}
            <Line dataKey={main} stroke="hsl(var(--signal))" strokeWidth={2.5} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Draw>
  );
}

const BASKET = ['NVDA', 'AAPL', 'MSFT', 'JPM', 'KO', 'JNJ', 'XOM', BENCHMARK];
const NoPrices = () => <p className="text-muted-foreground">Old prices aren’t available right now. Try again in a minute.</p>;

function SpreadLab() {
  const [picked, setPicked] = useState(['NVDA']);
  const { closes, loading } = useHistories(picked, '1Y');
  const result = compare(closes);
  const names = result ? Object.keys(result.single) : [];
  const nameOf = (t: string) => (t === BENCHMARK ? 'S&P 500 fund' : getStock(t)!.name);

  return (
    <>
      <div role="group" aria-label="Companies" className="flex flex-wrap gap-2">
        {BASKET.map((t) => {
          const on = picked.includes(t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => setPicked(on ? (picked.length > 1 ? picked.filter((x) => x !== t) : picked) : [...picked, t])}
              className={cn('rounded-md border px-3 py-2 text-sm font-medium transition-colors', on ? 'border-signal text-signal' : 'border-input hover:bg-muted')}
            >
              {nameOf(t)}
            </button>
          );
        })}
      </div>
      <div className="mt-5 min-h-56">
        {loading && !result ? <Skeleton className="h-56 w-full" /> : !result ? <NoPrices /> : (
          <Lines main="mix" lines={{ ...Object.fromEntries(names.map((n) => [n, result.single[n].line])), mix: result.mix.line }} label={`Your mix over the past year: ${signedPercent(result.mix.change, 0)}.`} />
        )}
      </div>
      {result && (
        <table className="mt-3 w-full text-left tabular-nums">
          <thead className="text-sm text-muted-foreground"><tr><th className="py-2 font-normal">$1,000 a year ago</th><th className="py-2 text-right font-normal">Biggest fall</th><th className="py-2 text-right font-normal">Whole year</th></tr></thead>
          <tbody className="divide-y border-y">
            {names.length > 1 && <Measured name="Split equally" of={result.mix} strong />}
            {names.map((n) => <Measured key={n} name={nameOf(n)} of={result.single[n]} />)}
          </tbody>
        </table>
      )}
      <TradeStep ticker={picked[picked.length - 1]} amount={String(Math.round(1000 / picked.length))} reason="I want to spread my money because " />
    </>
  );
}

const Measured = ({ name, of, strong }: { name: string; of: Compared; strong?: boolean }) => (
  <tr className={cn(strong && 'font-semibold text-signal')}>
    <td className="py-2.5">{name}</td>
    <td className="py-2.5 text-right">{money(-of.fall * 1000)}</td>
    <td className="py-2.5 text-right">{signedPercent(of.change, 0)}</td>
  </tr>
);

function LossLab() {
  const [ticker, setTicker] = useState('NVDA');
  const [amount, setAmount] = useState('1000');
  return (
    <>
      <div className="mb-4 grid gap-4 sm:grid-cols-2"><StockSelect label="Company" value={ticker} onChange={setTicker} /><Amount value={amount} onChange={setAmount} /></div>
      <LossTable ticker={ticker} dollars={Math.max(0, Number(amount) || 0)} />
      <p className="mt-3 text-sm text-muted-foreground">These are its real falls in the past two years. The next one can be bigger.</p>
      <TradeStep ticker={ticker} amount={amount} />
    </>
  );
}

function ReasonLab() {
  const id = useId();
  const [ticker, setTicker] = useState('NFLX');
  const [reason, setReason] = useState('');
  const { fact, calm, when } = checkReason(reason);
  const marks: [boolean, string][] = [
    [fact, 'Names something the company publishes, like sales or customers'],
    [when, 'Says when you’ll check it'],
    [calm, 'Leaves out hype and tips'],
  ];
  return (
    <>
      <StockSelect label="Company" value={ticker} onChange={setTicker} />
      <div className="mt-4 space-y-2">
        <Label htmlFor={id}>Your reason to buy {getStock(ticker)!.name}</Label>
        <Textarea id={id} rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Name what should happen, and when you’ll look" />
      </div>
      <ul className="mt-4 divide-y border-y">
        {marks.map(([on, text]) => (
          <li key={text} className={cn('flex items-center gap-3 py-2.5', !on && 'text-muted-foreground')}>
            <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border', on ? 'border-signal text-signal' : 'border-input')}>{on && <Check size={14} weight="bold" aria-hidden />}</span>
            {text}<span className="sr-only">{on ? ': yes' : ': not yet'}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted-foreground">This only looks for words. Whether the reason is true is for you to find out.</p>
      <TradeStep ticker={ticker} reason={reason} />
    </>
  );
}

function MarketLab() {
  const [ticker, setTicker] = useState('DIS');
  const [range, setRange] = useState<'1Y' | '5Y'>('1Y');
  const { closes, loading } = useHistories([ticker, BENCHMARK], range);
  const result = compare(closes);
  const company = result?.single[ticker];
  const fund = result?.single[BENCHMARK];
  const name = getStock(ticker)!.name;
  const gap = company && fund ? (company.change - fund.change) * 100 : 0;
  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-48 flex-1"><StockSelect label="Company" value={ticker} onChange={setTicker} /></div>
        <div role="group" aria-label="Time range" className="flex">
          {(['1Y', '5Y'] as const).map((r) => (
            <button key={r} type="button" aria-pressed={r === range} onClick={() => setRange(r)} className={cn('h-10 border-b-2 px-3 font-semibold', r === range ? 'border-signal' : 'border-transparent text-muted-foreground hover:text-foreground')}>{r}</button>
          ))}
        </div>
      </div>
      <div className="mt-5 min-h-56">
        {loading && !(company && fund) ? <Skeleton className="h-56 w-full" /> : !company || !fund ? <NoPrices /> : (
          <Lines main={BENCHMARK} lines={{ [ticker]: company.line, [BENCHMARK]: fund.line }} label={`${name} ${signedPercent(company.change, 0)}, the fund ${signedPercent(fund.change, 0)}.`} />
        )}
      </div>
      {company && fund && (
        <dl className="mt-3 divide-y border-y">
          <Row label={name}>{signedPercent(company.change, 1)}</Row>
          <Row label="S&P 500 fund"><span className="text-signal">{signedPercent(fund.change, 1)}</span></Row>
          <Row label="Difference">{ticker === BENCHMARK ? 'It is the same fund' : `${Math.abs(gap).toFixed(1)} points ${gap >= 0 ? 'ahead' : 'behind'}`}</Row>
        </dl>
      )}
      <TradeStep ticker={BENCHMARK} />
    </>
  );
}

function ToolsLab() {
  const [ticker, setTicker] = useState('AAPL');
  return (
    <>
      <div className="mb-5"><StockSelect label="Company" value={ticker} onChange={setTicker} /></div>
      <Indicators ticker={ticker} start="averages" />
      <TradeStep ticker={ticker} />
    </>
  );
}

const LABS: Record<string, () => React.ReactNode> = {
  'what-is-a-stock': PieceLab,
  'reading-a-price': PriceLab,
  'spread-your-money': SpreadLab,
  'size-before-price': LossLab,
  'write-the-reason': ReasonLab,
  'beat-the-market': MarketLab,
  indicators: ToolsLab,
};
