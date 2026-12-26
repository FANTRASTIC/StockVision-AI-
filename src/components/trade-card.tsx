'use client';

import { Flip } from './flip';
import { Spark } from './spark';
import type { Quote } from '@/lib/market/types';
import type { Trade } from '@/lib/portfolio';
import { getStock } from '@/lib/stocks';
import { cn, money, shareCount, signedMoney, signedPercent } from '@/lib/utils';

const day = (at: number) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * A trade as a card. The front is the company's own price line with your price drawn
 * across it. The back is your reason, and what has happened since.
 */
export function TradeCard({ trade, quote, className }: { trade: Trade; quote?: Quote; className?: string }) {
  const name = getStock(trade.ticker)?.name ?? trade.ticker;
  const verb = trade.side === 'buy' ? 'Bought' : 'Sold';
  return (
    <Flip
      className={cn('h-72 w-48', className)}
      faceClassName="bg-secondary group-hover:bg-border"
      front={
        <>
          <span className="flex items-baseline justify-between px-4 pt-3.5">
            <span className="text-xl font-semibold">{trade.ticker}</span>
            <span className="text-sm text-muted-foreground">{verb}</span>
          </span>
          <span className="truncate px-4 text-sm text-muted-foreground">{name}</span>
          <span className="bg-graph mt-3 bg-card flex flex-1 py-3">
            {quote ? <Spark points={quote.month} mark={trade.price} width={2} className="h-full w-full" /> : <span className="m-auto text-sm text-muted-foreground">No price now</span>}
          </span>
          <span className="px-4 pb-3.5 pt-3">
            <span className="block text-2xl font-medium tracking-tight tabular-nums">{money(trade.price)}</span>
            <span className="block text-sm tabular-nums text-muted-foreground">{shareCount(trade.shares)} {trade.shares === 1 ? 'share' : 'shares'}, {day(trade.at)}</span>
          </span>
        </>
      }
      back={
        <span className="flex h-full flex-col justify-between gap-2 p-4">
          <span>
            <span className="block text-sm text-muted-foreground">Why you {trade.side === 'buy' ? 'bought' : 'sold'} {trade.ticker}</span>
            <span className="mt-1 line-clamp-5 break-words font-medium leading-snug">“{trade.reason}”</span>
          </span>
          <Outcome trade={trade} price={quote?.price} />
        </span>
      }
    />
  );
}

function Outcome({ trade, price }: { trade: Trade; price?: number }) {
  const since = price === undefined ? null : price / trade.price - 1;
  // A gain on paper for a buy. For a sell, the result is what was locked in.
  const [figure, good] = trade.realized !== null
    ? [signedMoney(trade.realized), trade.realized >= 0]
    : [since === null ? null : signedPercent(since, 1), (since ?? 0) >= 0];
  return (
    <span className="border-t pt-2">
      <span className="block text-sm text-muted-foreground">How it turned out</span>
      {figure && <span className={cn('block text-2xl font-medium tracking-tight tabular-nums', good ? 'text-up' : 'text-down')}>{figure}</span>}
      <span className="block text-sm tabular-nums">
        {since === null ? 'No price right now.' : trade.realized !== null ? `Locked in. The price moved ${signedPercent(since, 1)} since.` : `The price is ${money(price!)} now.`}
      </span>
    </span>
  );
}
