'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Star } from '@phosphor-icons/react';
import { useAccount } from './account-provider';
import { Counting, Skeleton } from './motion';
import { PriceChart } from './price-chart';
import { Term } from './term';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { useHistory } from '@/hooks/use-market';
import { RANGES, type ChartRange, type Quote } from '@/lib/market/types';
import type { Stock } from '@/lib/stocks';
import { cn, marketTime, money, signedMoney, signedPercent } from '@/lib/utils';

const RANGE_WORDS: Record<ChartRange, string> = {
  '1D': 'in the latest trading day',
  '5D': 'over 5 trading days',
  '1M': 'over a month',
  '6M': 'over 6 months',
  YTD: 'since January 1',
  '1Y': 'over a year',
  '5Y': 'over 5 years',
  Max: 'since the first price on record',
};

export function StockPanel({ stock, quote, loading }: { stock: Stock; quote?: Quote; loading: boolean }) {
  const [range, setRange] = useState<ChartRange>('1M');
  const history = useHistory(stock.ticker, range);
  const { account, ready, update } = useAccount();
  const watched = account.watchlist.includes(stock.ticker);

  const toggleWatch = () =>
    update((a) => ({
      ...a,
      watchlist: a.watchlist.includes(stock.ticker)
        ? a.watchlist.filter((t) => t !== stock.ticker)
        : [...a.watchlist, stock.ticker],
    }));

  const first = history.points[0]?.close;
  const last = history.points.at(-1)?.close;
  const moved = first && last ? last / first - 1 : null;

  return (
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-headline text-2xl font-bold">
              {stock.name} <span className="font-normal text-muted-foreground">{stock.ticker}</span>
            </h2>
            <p className="text-sm text-muted-foreground">{stock.about}</p>
          </div>
          <Button variant="outline" size="sm" onClick={toggleWatch} disabled={!ready} aria-pressed={watched}>
            <Star size={18} weight={watched ? 'fill' : 'regular'} aria-hidden />
            {watched ? 'Watching' : 'Watch'}
          </Button>
        </div>
        <div className="min-h-[4.5rem]">
          {quote ? (
            <>
              <p className="flex flex-wrap items-baseline gap-x-3">
                <Counting key={stock.ticker} value={quote.price} format={money} className="font-headline text-4xl font-bold tabular-nums" />
                <span className={cn('font-medium tabular-nums', quote.change >= 0 ? 'text-up' : 'text-down')}>
                  {signedMoney(quote.change)} ({signedPercent(quote.changePercent)})
                </span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Last price {marketTime(quote.asOf)}, compared with the previous close.</p>
            </>
          ) : (
            loading ? (
              <><span className="sr-only">Getting the latest price</span><Skeleton className="h-9 w-40" /><Skeleton className="mt-2 h-4 w-60" /></>
            ) : (
              <p className="text-muted-foreground">The price isn’t available right now.</p>
            )
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={r === range} onClick={() => setRange(r)} className="relative rounded-md px-3 py-2 text-sm font-medium">
              {r === range && <motion.span layoutId="chart-range" className="absolute inset-0 rounded-md bg-secondary" transition={{ duration: 0.2 }} />}
              <span className="relative">{r}</span>
            </button>
          ))}
        </div>
        {history.error ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-center text-muted-foreground sm:h-80">
            <p>{history.error}</p>
            <Button variant="outline" size="sm" onClick={history.retry}>Try again</Button>
          </div>
        ) : history.points.length === 0 ? (
          <div className="h-[18.25rem] sm:h-[22.25rem]"><span className="sr-only">Loading the chart</span><Skeleton className="h-full w-full" /></div>
        ) : (
          <div className={cn('transition-opacity', history.loading && 'opacity-50')}>
            {moved !== null && (
              <p className="mb-2 text-sm">
                {Math.abs(moved) < 0.0005 ? 'About flat' : moved > 0 ? 'Up' : 'Down'}{' '}
                {Math.abs(moved) >= 0.0005 && <span className={cn('font-medium', moved > 0 ? 'text-up' : 'text-down')}>{(Math.abs(moved) * 100).toFixed(1)}%</span>}{' '}
                <span className="text-muted-foreground">{RANGE_WORDS[range]}</span>
              </p>
            )}
            <AnimatePresence mode="wait" initial={false}>
              {/* Drawn from left to right, the way time runs. */}
              <motion.div key={`${stock.ticker}-${history.points[0].t}-${history.points.length}`} initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: 0.6 }}>
                <PriceChart points={history.points} range={range} label={`${stock.name} price ${RANGE_WORDS[range]}`} />
              </motion.div>
            </AnimatePresence>
          </div>
        )}
        {quote && <Stats quote={quote} />}
      </CardContent>
    </Card>
  );
}

function Stats({ quote }: { quote: Quote }) {
  const range = (low: number | null, high: number | null) =>
    low === null || high === null ? 'Not available' : `${money(low)} to ${money(high)}`;
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 text-sm sm:grid-cols-4">
      <div><dt className="text-muted-foreground"><Term k="close" /></dt><dd className="tabular-nums">{money(quote.previousClose)}</dd></div>
      <div><dt className="text-muted-foreground">Day range</dt><dd className="tabular-nums">{range(quote.dayLow, quote.dayHigh)}</dd></div>
      <div><dt className="text-muted-foreground"><Term k="yearrange" /></dt><dd className="tabular-nums">{range(quote.yearLow, quote.yearHigh)}</dd></div>
      <div><dt className="text-muted-foreground"><Term k="volume" /></dt><dd className="tabular-nums">{quote.volume === null ? 'Not available' : new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(quote.volume)}</dd></div>
    </dl>
  );
}
