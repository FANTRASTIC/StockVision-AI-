'use client';

import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ChartRange, PricePoint } from '@/lib/market/types';
import { cn, money } from '@/lib/utils';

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

const AXIS_WIDTH = 66;

/** The last price, pinned to the axis like a reading on a gauge. */
function LastPrice({ viewBox, price }: { viewBox?: { x?: number; y?: number; width?: number }; price: number }) {
  if (viewBox?.x === undefined || viewBox.y === undefined || viewBox.width === undefined) return null;
  const x = viewBox.x + viewBox.width;
  return (
    <g>
      <rect x={x} y={viewBox.y - 11} width={AXIS_WIDTH} height={22} rx={11} fill="hsl(var(--primary))" />
      <text x={x + AXIS_WIDTH / 2} y={viewBox.y + 4.5} textAnchor="middle" fontSize={13} fontWeight={600} fill="hsl(var(--primary-foreground))" style={{ fontVariantNumeric: 'tabular-nums' }}>{money(price)}</text>
    </g>
  );
}

/** Keeps the dates clear of the lowest price beside them. */
export const BELOW = { tickMargin: 14, height: 38 };
export const TICK = { fill: 'hsl(var(--muted-foreground))', fontSize: 13 };

export function PriceChart({ points, range, label, className = 'h-72 sm:h-96' }: { points: PricePoint[]; range: ChartRange; label: string; className?: string }) {
  const last = points[points.length - 1].close;
  const color = last >= points[0].close ? 'hsl(var(--up))' : 'hsl(var(--down))';
  const tooltipDate = range === '1D' || range === '5D' ? fullTime : full;
  return (
    <div className={cn('w-full', className)} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 14, right: 0, left: 0, bottom: 0 }}>
          <XAxis dataKey="t" tickFormatter={axisDate(range)} padding={{ left: 20 }} minTickGap={56} {...BELOW} tickLine={false} axisLine={false} tick={TICK} />
          <YAxis orientation="right" domain={['auto', 'auto']} tickFormatter={axisPrice} width={AXIS_WIDTH} tickCount={5} tickLine={false} axisLine={false} tick={TICK} />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: 'hsl(var(--foreground))', strokeWidth: 1 }}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <div className="rounded-md border bg-popover px-3 py-2 text-sm">
                  <p className="font-semibold tabular-nums">{money(payload[0].payload.close)}</p>
                  <p className="text-muted-foreground">{tooltipDate(payload[0].payload.t)}</p>
                </div>
              ) : null
            }
          />
          <Line type="linear" dataKey="close" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" dot={false} activeDot={{ r: 4, fill: color, stroke: 'hsl(var(--background))', strokeWidth: 2 }} isAnimationActive={false} />
          <ReferenceLine y={last} stroke="hsl(var(--signal))" strokeDasharray="2 4" label={<LastPrice price={last} />} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
