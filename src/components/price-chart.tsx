'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ChartRange, PricePoint } from '@/lib/market/types';
import { money } from '@/lib/utils';

const format = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...options });
  return (t: number) => f.format(t);
};

const time = format({ hour: 'numeric', minute: '2-digit' });
const day = format({ month: 'short', day: 'numeric' });
const month = format({ month: 'short', year: '2-digit' });
const full = format({ month: 'short', day: 'numeric', year: 'numeric' });
const fullTime = format({ month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const axisDate = (range: ChartRange) =>
  range === '1D' ? time : range === '1Y' || range === '5Y' || range === 'Max' ? month : day;

/** Rounds axis prices to what the size of the price calls for. */
export const axisPrice = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: n < 20 ? 2 : 0 })}`;

export function PriceChart({ points, range, label }: { points: PricePoint[]; range: ChartRange; label: string }) {
  const rose = points[points.length - 1].close >= points[0].close;
  const color = rose ? 'hsl(var(--up))' : 'hsl(var(--down))';
  const tooltipDate = range === '1D' || range === '5D' ? fullTime : full;
  return (
    <div className="h-64 w-full sm:h-80" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="price-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="t" tickFormatter={axisDate(range)} minTickGap={48} tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
          <YAxis domain={['auto', 'auto']} tickFormatter={axisPrice} width={56} tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
          <Tooltip
            isAnimationActive={false}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                  <p className="text-muted-foreground">{tooltipDate(payload[0].payload.t)}</p>
                  <p className="text-sm font-medium tabular-nums">{money(payload[0].payload.close)}</p>
                </div>
              ) : null
            }
          />
          <Area type="linear" dataKey="close" stroke={color} strokeWidth={2} fill="url(#price-fill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
