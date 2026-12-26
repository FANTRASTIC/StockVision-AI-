'use client';

import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageTitle } from '@/components/app-shell';
import { Skeleton } from '@/components/motion';
import { axisPrice } from '@/components/price-chart';
import { StockSelect } from '@/components/stock-select';
import { Term } from '@/components/term';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useHistory } from '@/hooks/use-market';
import { macd, rsi, sma } from '@/lib/indicators';
import { money } from '@/lib/utils';

type Row = { t: number; close: number; sma20: number | null; sma50: number | null; rsi: number | null; macd: number | null; signal: number | null };

const SHOWN = 252; // One year of trading days. The year before it warms up the averages.
const day = (t: number) => new Date(t).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' });
const A = 'hsl(var(--foreground))';
const B = 'hsl(var(--primary))';
const C = 'hsl(var(--warn))';

export default function ChartsPage() {
  const [ticker, setTicker] = useState('AAPL');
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

  return (
    <>
      <PageTitle title="Read the indicators">Three common chart tools over the past year, and what each says today. They describe the past, not the future.</PageTitle>
      <div className="max-w-xs"><StockSelect value={ticker} onChange={setTicker} /></div>
      {error ? (
        <div className="space-y-3 text-muted-foreground"><p>{error}</p><Button size="sm" variant="outline" onClick={retry}>Try again</Button></div>
      ) : !last || loading ? (
        <><span className="sr-only">Loading a year of prices</span>{[0, 1, 2].map((i) => <Skeleton key={i} className="h-80 w-full" />)}</>
      ) : (
        <>
          <Indicator
            title={<>Price and its <Term k="movingaverage">moving averages</Term></>}
            says={averageSays(last)}
            rows={rows}
            lines={[['close', 'Price', A], ['sma20', '20-day average', B], ['sma50', '50-day average', C]]}
            format={money}
            axis={axisPrice}
          />
          <Indicator
            title={<Term k="rsi" />}
            says={rsiSays(last.rsi)}
            rows={rows}
            lines={[['rsi', 'RSI', B]]}
            domain={[0, 100]}
            ticks={[0, 30, 50, 70, 100]}
            marks={[30, 70]}
            format={(n) => n.toFixed(0)}
            axis={(n) => String(n)}
          />
          <Indicator
            title={<Term k="macd" />}
            says={macdSays(last)}
            rows={rows}
            lines={[['macd', 'MACD', B], ['signal', 'Its 9-day average', C]]}
            marks={[0]}
            format={(n) => n.toFixed(2)}
            axis={(n) => String(Math.round(n * 10) / 10)}
          />
        </>
      )}
    </>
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

function Indicator({ title, says, rows, lines, domain, ticks, marks = [], format, axis }: {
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
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <h2 className="font-headline text-xl font-bold">{title}</h2>
        <p className="text-sm">{says}</p>
        {lines.length > 1 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {lines.map(([key, name, color]) => (
              <li key={key} className="flex items-center gap-2"><span className="h-0.5 w-4" style={{ background: color }} aria-hidden />{name}</li>
            ))}
          </ul>
        )}
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="h-56 w-full" role="img" aria-label={says}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="t" tickFormatter={day} minTickGap={48} tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              <YAxis domain={domain ?? ['auto', 'auto']} ticks={ticks} tickFormatter={axis} width={56} tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              {marks.map((y) => <ReferenceLine key={y} y={y} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" />)}
              <Tooltip
                isAnimationActive={false}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                      <p className="text-muted-foreground">{day(payload[0].payload.t)}</p>
                      {payload.map((p) => <p key={String(p.dataKey)} className="tabular-nums">{p.name}: {format(Number(p.value))}</p>)}
                    </div>
                  ) : null
                }
              />
              {lines.map(([key, name, color]) => (
                <Line key={key} dataKey={key} name={name} stroke={color} strokeWidth={key === 'close' ? 2 : 1.5} dot={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
