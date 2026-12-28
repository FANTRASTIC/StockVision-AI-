'use client';

import { useState } from 'react';
import { refreshQuotes, useQuotes } from '@/hooks/use-market';
import { priceStatus } from '@/lib/market/status';
import { cn } from '@/lib/utils';

/** One quiet line under the market bar that says why prices are, or aren't, moving. */
export function PriceStatus() {
  const market = useQuotes();
  const [trying, setTrying] = useState(false);
  if (market.loading) return <p className="mx-auto min-h-9 max-w-[88rem] px-4 py-2 text-sm text-muted-foreground lg:px-8">Checking the market…</p>;

  // The prices refresh each minute, and so does this line.
  const { state, title, text, retry } = priceStatus(market, Date.now());
  const again = async () => {
    setTrying(true);
    await refreshQuotes();
    setTrying(false);
  };

  return (
    <div role="status" className="mx-auto flex max-w-[88rem] flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2 text-sm lg:px-8">
      <p>
        <span aria-hidden className={cn('mr-2.5 inline-block h-2 w-2 rounded-full', state === 'moving' ? 'bg-up' : state === 'trouble' ? 'bg-signal' : 'border border-muted-foreground')} />
        <span className={cn('font-semibold', state === 'trouble' && 'text-signal')}>{title}.</span> <span className="text-muted-foreground">{text}</span>
      </p>
      {retry && <button type="button" onClick={again} disabled={trying} className="font-semibold underline underline-offset-4 disabled:opacity-60">{trying ? 'Trying…' : 'Try now'}</button>}
    </div>
  );
}
