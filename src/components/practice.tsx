'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useAccount } from './account-provider';
import { StockPanel } from './stock-panel';
import { StockPicker } from './stock-picker';
import { Money, Results } from './summary';
import { TradeCard } from './trade-card';
import { TradePanel } from './trade-panel';
import { Button } from './ui/button';
import { useQuotes } from '@/hooks/use-market';
import { getStock } from '@/lib/stocks';

/** One workspace: companies on the left, the chart in the middle, your trade on the right. */
export function Practice() {
  const router = useRouter();
  const params = useSearchParams();
  const stock = getStock(params.get('stock') ?? '') ?? getStock('AAPL')!;
  const { account } = useAccount();
  const { quotes, loading } = useQuotes();
  const quote = quotes[stock.ticker];
  const chart = useRef<HTMLDivElement>(null);
  const shown = useRef(stock.ticker);
  // Also true while the saved account loads, because most first visits are by newcomers.
  const isNew = account.trades.length === 0;

  // On a phone the chart can be off screen when a company is chosen in the market bar or the list.
  useEffect(() => {
    if (shown.current === stock.ticker) return;
    shown.current = stock.ticker;
    const { top = 0, bottom = 0 } = chart.current?.getBoundingClientRect() ?? {};
    if (top > window.innerHeight * 0.6 || bottom < 80) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      chart.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }
  }, [stock.ticker]);

  return (
    <>
      {isNew ? (
        <div className="grid items-center gap-x-16 gap-y-10 grid-cols-[minmax(0,1fr)] pb-14 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div>
            <h1 className="font-headline text-5xl sm:text-6xl xl:text-7xl">Learn to invest with money that isn’t real</h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">The prices are. Pick a company, say why you’d buy it, and see what it risks.</p>
            <Button asChild size="lg" className="mt-7"><Link href="/learn/what-is-a-stock">Start with the first lesson</Link></Button>
          </div>
          <Money />
        </div>
      ) : (
        <div className="grid gap-x-16 gap-y-6 grid-cols-[minmax(0,1fr)] pb-14 pt-8 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <h1 className="sr-only">Practice</h1>
          <Money />
          <div className="self-end"><Results /></div>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-y-8 lg:grid-cols-[16rem_minmax(0,1fr)_20rem] lg:gap-x-8 xl:grid-cols-[18rem_minmax(0,1fr)_23rem] xl:gap-x-10">
        {/* The list fills the height that the chart and the trade need, and scrolls inside it. */}
        <div data-tour="picker" className="min-w-0 lg:relative">
          <div className="lg:absolute lg:inset-0"><StockPicker selected={stock.ticker} onSelect={(t) => router.replace(`/?stock=${t}`, { scroll: false })} /></div>
        </div>
        <div ref={chart} data-tour="chart" className="min-w-0 scroll-mt-4"><StockPanel stock={stock} quote={quote} loading={loading} /></div>
        <div data-tour="trade" className="min-w-0 scroll-mt-4 self-start rounded-lg bg-card p-5 sm:p-6"><TradePanel key={stock.ticker} stock={stock} quote={quote} /></div>
      </div>

      <section aria-labelledby="cards" data-tour="cards" className="pt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="cards" className="font-headline text-2xl">Your cards</h2>
          {!isNew && <Link href="/portfolio" className="font-medium underline underline-offset-4">All {account.trades.length} in Portfolio</Link>}
        </div>
        <ul className="no-scrollbar -mx-4 mt-4 flex gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:px-0">
          {account.trades.slice(0, 12).map((t) => <li key={t.id} className="shrink-0"><TradeCard trade={t} quote={quotes[t.ticker]} /></li>)}
          {isNew && (
            <li className="flex h-72 w-48 shrink-0 flex-col justify-end rounded-lg border border-dashed border-input p-4">
              <span className="font-semibold">Your first trade goes here</span>
              <span className="mt-1 text-sm text-muted-foreground">Its price line on the front. Your reason, and how it turned out, on the back.</span>
            </li>
          )}
        </ul>
      </section>
    </>
  );
}
