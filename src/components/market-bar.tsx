'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Skeleton } from './motion';
import { Spark } from './spark';
import { useQuotes } from '@/hooks/use-market';
import { moversOf } from '@/lib/market/movers';
import type { Quote } from '@/lib/market/types';
import { BENCHMARK, getStock } from '@/lib/stocks';
import { cn, money, signedPercent } from '@/lib/utils';

/** The market at a glance on every page: the whole market first, then whatever moved most. */
export function MarketBar() {
  const { quotes, loading } = useQuotes();
  const movers = moversOf(quotes, 6);
  const fund = quotes[BENCHMARK];

  return (
    <section aria-label="Market today" data-tour="market" className="border-b bg-card">
      <div className="no-scrollbar mx-auto flex h-16 max-w-[96rem] items-stretch overflow-x-auto lg:px-6">
        {loading ? (
          <div className="flex items-center gap-8 px-4 lg:px-0">
            <span className="sr-only">Getting the market’s prices</span>
            {Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-8 w-36 shrink-0" />)}
          </div>
        ) : !fund && movers.length === 0 ? (
          <p className="self-center px-4 text-sm text-muted-foreground lg:px-0">Market prices aren’t available right now. They come back by themselves when they are.</p>
        ) : (
          <>
            {fund && <><Caption title="Whole market" note="S&P 500 fund" /><Item quote={fund} /></>}
            {movers.length > 0 && <Caption title="Biggest moves" note="Latest trading day" />}
            {movers.map((q) => <Item key={q.ticker} quote={q} />)}
          </>
        )}
      </div>
    </section>
  );
}

const Caption = ({ title, note }: { title: string; note: string }) => (
  <p className="flex shrink-0 flex-col justify-center px-4 text-sm leading-tight lg:first:pl-0">
    <span className="font-semibold">{title}</span>
    <span className="text-muted-foreground">{note}</span>
  </p>
);

function Item({ quote }: { quote: Quote }) {
  const onPractice = usePathname() === '/';
  const name = getStock(quote.ticker)!.name;
  return (
    <Link
      href={`/?stock=${quote.ticker}`}
      scroll={!onPractice}
      aria-label={`${name}, ${money(quote.price)}, ${signedPercent(quote.changePercent)}`}
      title={`${name}. The line shows the past month.`}
      className="flex shrink-0 items-center gap-2.5 border-l px-3.5 text-sm tabular-nums transition-colors last:border-r hover:bg-muted focus-visible:-outline-offset-2"
    >
      <span className="leading-tight">
        <span className="block font-semibold">{quote.ticker}</span>
        <span className="block text-muted-foreground">{money(quote.price)}</span>
      </span>
      <Spark points={quote.month} className="h-8 w-14" />
      <span className={cn('font-semibold', quote.change >= 0 ? 'text-up' : 'text-down')}>{signedPercent(quote.changePercent, 1)}</span>
    </Link>
  );
}
