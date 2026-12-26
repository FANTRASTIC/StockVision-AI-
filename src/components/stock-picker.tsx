'use client';

import { useId, useState } from 'react';
import { motion } from 'motion/react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useAccount } from './account-provider';
import { Suit } from './icons';
import { Skeleton } from './motion';
import { Input } from './ui/input';
import { useQuotes } from '@/hooks/use-market';
import type { Quote } from '@/lib/market/types';
import { getStock, GROUPS, searchStocks, STOCKS, suitOf, type Stock } from '@/lib/stocks';
import { cn, money, signedPercent } from '@/lib/utils';

const ALL = STOCKS.map((s) => s.ticker);
const ORDERS = { listed: 'Our order', up: 'Biggest rise today', down: 'Biggest fall today' } as const;
type Order = keyof typeof ORDERS;

/** Browse every stock without leaving the page: search, or pick a kind of company. */
export function StockPicker({ selected, onSelect }: { selected: string; onSelect: (ticker: string) => void }) {
  const id = useId();
  const { account } = useAccount();
  const { quotes, loading } = useQuotes(ALL);
  const [group, setGroup] = useState<string>('brands');
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<Order>('listed');

  const groups = [
    ...GROUPS,
    { id: 'watching', label: `Watching (${account.watchlist.length})`, tickers: account.watchlist },
    { id: 'all', label: `All ${STOCKS.length}`, tickers: ALL },
  ];
  const searching = query.trim() !== '';
  const listed = searching
    ? searchStocks(query)
    : groups.find((g) => g.id === group)!.tickers.flatMap((t) => getStock(t) ?? []);
  const shown = order === 'listed' ? listed : [...listed].sort((a, b) => {
    // Stocks without a price go last, whichever way the list is ordered.
    const change = (s: Stock) => quotes[s.ticker]?.changePercent;
    const [x, y] = [change(a), change(b)];
    if (x === undefined || y === undefined) return Number(x === undefined) - Number(y === undefined);
    return order === 'up' ? y - x : x - y;
  });

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={`${id}-title`} className="font-headline text-2xl font-bold">Pick a company</h2>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" aria-label="Search companies" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} className="bg-card pl-10" />
          </div>
          <select aria-label="Order" value={order} onChange={(e) => setOrder(e.target.value as Order)} className="h-10 rounded-md border border-input bg-card px-2 text-sm">
            {(Object.keys(ORDERS) as Order[]).map((o) => <option key={o} value={o}>{ORDERS[o]}</option>)}
          </select>
        </div>
      </div>

      <div role="group" aria-label="Kinds of company" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {groups.map((g) => {
          const on = !searching && g.id === group;
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={on}
              onClick={() => { setGroup(g.id); setQuery(''); }}
              className={cn('shrink-0 rounded-md border px-3 py-2 text-sm font-medium transition-colors', on ? 'border-felt bg-felt text-felt-foreground' : 'border-input bg-card hover:bg-muted')}
            >
              {g.label}
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <p className="text-muted-foreground">
          {searching ? 'No match. StockWise covers a short list of large companies.' : 'Press Watch on a stock to keep it here without buying.'}
        </p>
      ) : (
        <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1.5 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] sm:overflow-visible sm:px-0">
          {shown.map((s) => (
            <motion.li key={s.ticker} layout="position" className="w-40 shrink-0 snap-start sm:w-auto">
              <StockCard stock={s} quote={quotes[s.ticker]} loading={loading} selected={s.ticker === selected} onSelect={() => onSelect(s.ticker)} />
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StockCard({ stock, quote, loading, selected, onSelect }: {
  stock: Stock;
  quote?: Quote;
  loading: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      // The chosen card is drawn up out of the hand.
      animate={{ y: selected ? -6 : 0 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'flex h-44 w-full flex-col justify-between rounded-lg border p-3 text-left transition-colors',
        selected ? 'border-felt bg-felt text-felt-foreground' : 'bg-card hover:border-foreground',
      )}
    >
      <span className="flex w-full items-start justify-between">
        <span className="font-headline text-lg font-bold leading-none">{stock.ticker}</span>
        <Suit suit={suitOf(stock)} className={cn('h-5 w-5', selected ? 'text-marigold' : 'text-primary')} />
      </span>
      <span>
        <span className="block font-semibold leading-tight">{stock.name}</span>
        <span className={cn('mt-1 line-clamp-2 text-xs leading-snug', selected ? 'text-felt-muted' : 'text-muted-foreground')}>{stock.about}</span>
      </span>
      <span className="flex min-h-5 items-baseline justify-between text-sm tabular-nums">
        {quote ? (
          <>
            <span className="font-medium">{money(quote.price)}</span>
            <span className={cn('font-medium', quote.change >= 0 ? (selected ? 'text-felt-up' : 'text-up') : selected ? 'text-felt-down' : 'text-down')}>{signedPercent(quote.changePercent, 1)}</span>
          </>
        ) : loading ? (
          <Skeleton className="h-4 w-full" />
        ) : (
          <span className={selected ? 'text-felt-muted' : 'text-muted-foreground'}>No price now</span>
        )}
      </span>
    </motion.button>
  );
}
