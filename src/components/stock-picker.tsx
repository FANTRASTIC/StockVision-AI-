'use client';

import { useId, useState } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useAccount } from './account-provider';
import { Skeleton } from './motion';
import { Spark } from './spark';
import { Input } from './ui/input';
import { useQuotes } from '@/hooks/use-market';
import type { Quote } from '@/lib/market/types';
import { getStock, GROUPS, searchStocks, STOCKS, type Stock } from '@/lib/stocks';
import { cn, money, signedPercent } from '@/lib/utils';

const ORDERS = { listed: 'Our order', up: 'Biggest rise', down: 'Biggest fall' } as const;
type Order = keyof typeof ORDERS;
const SELECT = 'h-9 min-w-0 rounded-md border border-input bg-card px-2 text-sm';

/** Every company in one list beside the chart. On a phone it is a row of cards to slide through. */
export function StockPicker({ selected, onSelect }: { selected: string; onSelect: (ticker: string) => void }) {
  const id = useId();
  const { account } = useAccount();
  const { quotes, loading } = useQuotes();
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<Order>('listed');

  const groups = [
    { id: 'all', label: `All ${STOCKS.length} companies`, tickers: STOCKS.map((s) => s.ticker) },
    { id: 'watching', label: `Watching (${account.watchlist.length})`, tickers: account.watchlist },
    ...GROUPS,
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
    <section aria-labelledby={`${id}-title`} className="flex h-full min-h-0 flex-col">
      <h2 id={`${id}-title`} className="sr-only">Pick a company</h2>
      <div className="grid grid-cols-2 gap-2 py-4 lg:pr-4">
        <div className="relative col-span-2">
          <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label="Search companies" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" />
        </div>
        <select aria-label="Show" value={group} onChange={(e) => { setGroup(e.target.value); setQuery(''); }} className={SELECT}>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
        <select aria-label="Order" value={order} onChange={(e) => setOrder(e.target.value as Order)} className={SELECT}>
          {(Object.keys(ORDERS) as Order[]).map((o) => <option key={o} value={o}>{ORDERS[o]}</option>)}
        </select>
      </div>

      {shown.length === 0 ? (
        <p className="pb-4 text-sm text-muted-foreground lg:pr-4">
          {searching ? 'No match. StockWise covers a short list of large companies.' : 'Press Watch on a company to keep it here without buying.'}
        </p>
      ) : (
        <ul className="no-scrollbar lg:thin-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-4 lg:mx-0 lg:block lg:min-h-0 lg:flex-1 lg:snap-none lg:overflow-y-auto lg:overflow-x-hidden lg:border-t lg:px-0 lg:pb-0">
          {shown.map((s) => (
            <li key={s.ticker} className="w-36 shrink-0 snap-start lg:w-auto lg:border-b lg:last:border-b-0">
              <Row stock={s} quote={quotes[s.ticker]} loading={loading} selected={s.ticker === selected} onSelect={() => onSelect(s.ticker)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({ stock, quote, loading, selected, onSelect }: {
  stock: Stock;
  quote?: Quote;
  loading: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'flex w-full flex-col gap-2 rounded-md border p-3 text-left text-sm transition-colors focus-visible:-outline-offset-2',
        'lg:grid lg:grid-cols-[minmax(0,1fr)_3.5rem_4.5rem] lg:items-center lg:gap-3 lg:rounded-none lg:border-0 lg:px-3 lg:py-2.5',
        selected ? 'border-signal bg-muted' : 'hover:bg-card',
      )}
    >
      <span className="min-w-0 leading-tight">
        <span className={cn('block font-semibold', selected && 'text-signal')}>{stock.ticker}</span>
        <span className="block truncate text-muted-foreground">{stock.name}</span>
      </span>
      {quote ? (
        <>
          <Spark points={quote.month} className="h-10 w-full text-muted-foreground lg:h-7" />
          <span className="flex justify-between leading-tight tabular-nums lg:block lg:text-right">
            <span className="block">{money(quote.price)}</span>
            <span className={cn('block font-semibold', quote.change >= 0 ? 'text-up' : 'text-down')}>{signedPercent(quote.changePercent, 1)}</span>
          </span>
        </>
      ) : loading ? (
        <Skeleton className="h-10 w-full lg:col-span-2 lg:h-8" />
      ) : (
        <span className="text-muted-foreground lg:col-span-2 lg:text-right">No price now</span>
      )}
    </button>
  );
}
