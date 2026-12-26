'use client';

import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Draw, Skeleton } from './motion';
import { axisPrice, TICK } from './price-chart';
import { Term } from './term';
import { Button } from './ui/button';
import { useHistory } from '@/hooks/use-market';
import { macd, rsi, sma } from '@/lib/indicators';
import { cn, money } from '@/lib/utils';

type Row = { t: number; close: number; sma20: number | null; sma50: number | null; rsi: number | null; macd: number | null; signal: number | null };

const SHOWN = 252; // One year of trading days. The year before it warms up the averages.
const day = (t: number) => new Date(t).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' });

const MAIN = 'hsl(var(--foreground))';
const FIRST = 'hsl(var(--signal))';
const SECOND = 'hsl(var(--muted-foreground))';

const TOOLS = { averages: 'Averages', rsi: 'RSI', macd: 'MACD' } as const;
export type Tool = keyof typeof TOOLS;

/** Three common chart tools over the past year, each with a sentence on what it says today. */
export function Indicators({ ticker, start = null }: { ticker: string; start?: Tool | null }) {
  const [tool, setTool] = useState<Tool | null>(start);
  return (
    <section aria-label="Chart tools">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        <h3 className="mr-3 font-semibold">Chart tools</h3>
        {(Object.keys(TOOLS) as Tool[]).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={t === tool}
            onClick={() => setTool(t === tool ? null : t)}
            className={cn('rounded-md border px-3 py-1.5 text-sm font-medium transition-colors', t === tool ? 'border-signal text-signal' : 'border-input hover:bg-muted')}
          >
            {TOOLS[t]}
          </button>
        ))}
      </div>
      {tool && <Reading ticker={ticker} tool={tool} />}
    </section>
  );
}

function Reading({ ticker, tool }: { ticker: string; tool: Tool }) {
  const { points, loading, error, retry } = useHistory(ticker, '2Y');

  const rows = useMemo<Row[]>(() => {
    const closes = points.map((p) => p.close);
    const s20 = sma(closes, 20);
    const s50 = sma(closes, 50);
    const strength = rsi(closes);
    const m = macd(closes);
    return points
      .map((p, i) => ({ ...p, sma20: s20[i], sma50: s50[i], rsi: strength[i], macd: m.line[i], signal: m.signal[i] }))
      .slice(-SHOWN);
  }, [points]);
  const last = rows.at(-1);

  if (error) return <div className="mt-4 space-y-3 text-sm text-muted-foreground"><p>{error}</p><Button size="sm" variant="outline" onClick={retry}>Try again</Button></div>;
  if (loading || !last) return <div className="mt-4"><span className="sr-only">Loading a year of prices</span><Skeleton className="h-72 w-full" /></div>;

  if (tool === 'averages') {
    return (
      <Plot
        title={<Term k="movingaverage">Moving averages</Term>}
        says={averageSays(last)}
        rows={rows}
        lines={[['close', 'Price', MAIN], ['sma20', '20-day average', FIRST], ['sma50', '50-day average', SECOND]]}
        format={money}
        axis={axisPrice}
      />
    );
  }
  if (tool === 'rsi') {
    return (
      <Plot
        title={<Term k="rsi" />}
        says={rsiSays(last.rsi)}
        rows={rows}
        lines={[['rsi', 'RSI', FIRST]]}
        domain={[0, 100]}
        ticks={[0, 30, 50, 70, 100]}
        marks={[30, 70]}
        format={(n) => n.toFixed(0)}
        axis={(n) => String(n)}
      />
    );
  }
  return (
    <Plot
      title={<Term k="macd" />}
      says={macdSays(last)}
      rows={rows}
      lines={[['macd', 'MACD', FIRST], ['signal', 'Its 9-day average', SECOND]]}
      marks={[0]}
      format={(n) => n.toFixed(2)}
      axis={(n) => String(Math.round(n * 10) / 10)}
    />
  );
}

function averageSays({ close, sma20, sma50 }: Row) {
  if (sma20 === null || sma50 === null) return 'There isn’t enough history for the averages yet.';
  if (close > sma20 && close > sma50) return 'The price is above both averages, so it has been rising lately.';
  if (close < sma20 && close < sma50) return 'The price is below both averages, so it has been falling lately.';
  return 'The price is between the two averages, so there is no clear direction.';
}

function rsiSays(value: number | null) {
  if (value === null) return 'There isn’t enough history for RSI yet.';
  const n = value.toFixed(0);
  if (value >= 70) return `RSI is ${n}. Recent moves were mostly up, which people call overbought.`;
  if (value <= 30) return `RSI is ${n}. Recent moves were mostly down, which people call oversold.`;
  return `RSI is ${n}, in the middle. Recent rises and falls roughly balance out.`;
}

function macdSays({ macd: line, signal }: Row) {
  if (line === null || signal === null) return 'There isn’t enough history for MACD yet.';
  return line > signal
    ? 'MACD is above its average line, so the recent trend is getting stronger to the upside.'
    : 'MACD is below its average line, so the recent trend is losing strength or turning down.';
}

function Plot({ title, says, rows, lines, domain, ticks, marks = [], format, axis }: {
  title: React.ReactNode;
  says: string;
  rows: Row[];
  lines: [key: keyof Row, name: string, color: string][];
  domain?: [number, number];
  ticks?: number[];
  marks?: number[];
  format: (n: number) => string;
  axis: (n: number) => string;
}) {
  return (
    <div className="mt-4">
      <p className="max-w-prose"><span className="font-semibold">{title}.</span> {says}</p>
      {lines.length > 1 && (
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          {lines.map(([key, name, color]) => (
            <li key={key} className="flex items-center gap-2"><span className="h-0.5 w-5" style={{ background: color }} aria-hidden />{name}</li>
          ))}
        </ul>
      )}
      <Draw key={lines[0][0]} className="mt-3 h-60 w-full">
        <div className="h-full" role="img" aria-label={says}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="hsl(var(--grid))" />
              <XAxis dataKey="t" tickFormatter={day} minTickGap={56} tickLine={false} axisLine={false} tick={TICK} />
              <YAxis orientation="right" domain={domain ?? ['auto', 'auto']} ticks={ticks} tickFormatter={axis} width={66} tickLine={false} axisLine={false} tick={TICK} />
              {marks.map((y) => <ReferenceLine key={y} y={y} stroke="hsl(var(--muted-foreground))" strokeDasharray="2 4" />)}
              <Tooltip
                isAnimationActive={false}
                cursor={{ stroke: 'hsl(var(--foreground))', strokeWidth: 1 }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="rounded-md border border-input bg-popover px-3 py-2 text-sm">
                      {payload.map((p) => <p key={String(p.dataKey)} className="tabular-nums">{p.name}: <span className="font-semibold">{format(Number(p.value))}</span></p>)}
                      <p className="text-muted-foreground">{day(payload[0].payload.t)}</p>
                    </div>
                  ) : null
                }
              />
              {lines.map(([key, name, color]) => (
                <Line key={key} dataKey={key} name={name} stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Draw>
    </div>
  );
}
