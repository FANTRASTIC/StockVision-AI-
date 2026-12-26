'use client';

import { useState } from 'react';
import { Star } from '@phosphor-icons/react';
import { useAccount } from './account-provider';
import { AlertButton } from './alerts';
import { Indicators } from './indicators';
import { Draw, Skeleton } from './motion';
import { PriceChart } from './price-chart';
import { Term } from './term';
import { Button } from './ui/button';
import { useHistory } from '@/hooks/use-market';
import { RANGES, type ChartRange, type Quote } from '@/lib/market/types';
import type { Stock } from '@/lib/stocks';
import { cn, compact, marketTime, money, signedMoney, signedPercent } from '@/lib/utils';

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
  const { account, ready, update } = useAccount();
  const watched = account.watchlist.includes(stock.ticker);

  const toggleWatch = () =>
    update((a) => ({
      ...a,
      watchlist: a.watchlist.includes(stock.ticker)
        ? a.watchlist.filter((t) => t !== stock.ticker)
        : [...a.watchlist, stock.ticker],
    }));

  return (
    <section aria-label={stock.name} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="font-headline text-2xl font-bold sm:text-3xl">{stock.name}</h2>
          <p className="mt-1 text-muted-foreground"><span className="font-semibold text-foreground">{stock.ticker}</span> {stock.about}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={toggleWatch} disabled={!ready} aria-pressed={watched}>
            <Star size={18} weight={watched ? 'fill' : 'regular'} aria-hidden />
            {watched ? 'Watching' : 'Watch'}
          </Button>
          <AlertButton key={stock.ticker} stock={stock} price={quote?.price} />
        </div>
      </div>

      <LastPrice quote={quote} loading={loading} />
      <History stock={stock} />
      {quote && <Stats quote={quote} />}
      <Indicators ticker={stock.ticker} />
    </section>
  );
}

export function LastPrice({ quote, loading }: { quote?: Quote; loading: boolean }) {
  if (quote) {
    return (
      <div>
        <p className="flex flex-wrap items-baseline gap-x-4">
          <span className="font-headline text-4xl font-bold tabular-nums sm:text-6xl">{money(quote.price)}</span>
          <span className={cn('text-lg font-semibold tabular-nums', quote.change >= 0 ? 'text-up' : 'text-down')}>
            {signedMoney(quote.change)} ({signedPercent(quote.changePercent)})
          </span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Last price {marketTime(quote.asOf)}, compared with the previous close.</p>
      </div>
    );
  }
  if (loading) return <div><span className="sr-only">Getting the latest price</span><Skeleton className="h-10 w-52 sm:h-[3.75rem]" /><Skeleton className="mt-2 h-4 w-64" /></div>;
  return <p className="text-muted-foreground">The price isn’t available right now.</p>;
}

/** The big chart, with its time ranges. */
export function History({ stock, className = 'h-72 sm:h-96' }: { stock: Stock; className?: string }) {
  const [range, setRange] = useState<ChartRange>('1M');
  const { points, loading, error, retry } = useHistory(stock.ticker, range);
  const first = points[0]?.close;
  const last = points.at(-1)?.close;
  const moved = first && last ? last / first - 1 : null;
  const flat = moved !== null && Math.abs(moved) < 0.0005;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 border-b">
        <div className="-ml-2.5 flex" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={r === range}
              onClick={() => setRange(r)}
              className={cn('-mb-px border-b-2 px-2.5 py-2.5 text-sm font-semibold transition-colors sm:px-3', r === range ? 'border-signal' : 'border-transparent text-muted-foreground hover:text-foreground')}
            >
              {r}
            </button>
          ))}
        </div>
        <p className="min-h-6 py-2 text-sm tabular-nums">
          {moved !== null && (
            <>
              {flat ? 'About flat' : moved > 0 ? 'Up' : 'Down'}{' '}
              {!flat && <span className={cn('font-semibold', moved > 0 ? 'text-up' : 'text-down')}>{(Math.abs(moved) * 100).toFixed(1)}%</span>}{' '}
              <span className="text-muted-foreground">{RANGE_WORDS[range]}</span>
            </>
          )}
        </p>
      </div>
      <div className={cn('pt-2', className)}>
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={retry}>Try again</Button>
          </div>
        ) : points.length === 0 ? (
          <><span className="sr-only">Loading the chart</span><Skeleton className="h-full w-full" /></>
        ) : (
          <Draw key={`${stock.ticker}-${points[0].t}-${points.length}`} className={cn('h-full transition-opacity', loading && 'opacity-50')}>
            <PriceChart points={points} range={range} label={`${stock.name} price ${RANGE_WORDS[range]}`} className="h-full" />
          </Draw>
        )}
      </div>
    </div>
  );
}

function Stats({ quote }: { quote: Quote }) {
  const range = (low: number | null, high: number | null) =>
    low === null || high === null ? 'Not available' : `${money(low)} to ${money(high)}`;
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y py-4 xl:grid-cols-4">
      <div><dt className="text-sm text-muted-foreground"><Term k="close" /></dt><dd className="tabular-nums">{money(quote.previousClose)}</dd></div>
      <div><dt className="text-sm text-muted-foreground">Day range</dt><dd className="tabular-nums">{range(quote.dayLow, quote.dayHigh)}</dd></div>
      <div><dt className="text-sm text-muted-foreground"><Term k="yearrange" /></dt><dd className="tabular-nums">{range(quote.yearLow, quote.yearHigh)}</dd></div>
      <div><dt className="text-sm text-muted-foreground"><Term k="volume" /></dt><dd className="tabular-nums">{quote.volume === null ? 'Not available' : compact(quote.volume)}</dd></div>
    </dl>
  );
}
