'use client';

import Link from 'next/link';
import { useState } from 'react';
import { PageTitle } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { useQuotes } from '@/hooks/use-market';
import { STOCKS } from '@/lib/stocks';
import { cn, marketTime, money, signedPercent } from '@/lib/utils';

const ALL = STOCKS.map((s) => s.ticker);
const SORTS = { kind: 'By business', up: 'Biggest rises', down: 'Biggest falls' } as const;
type Sort = keyof typeof SORTS;

export default function ExplorePage() {
  const { quotes, loading } = useQuotes(ALL);
  const [sort, setSort] = useState<Sort>('kind');
  const latest = Math.max(0, ...Object.values(quotes).map((q) => q.asOf));

  const stocks = sort === 'kind'
    ? STOCKS
    : STOCKS.filter((s) => quotes[s.ticker]).sort((a, b) => {
        const diff = quotes[b.ticker].changePercent - quotes[a.ticker].changePercent;
        return sort === 'up' ? diff : -diff;
      });

  return (
    <>
      <PageTitle title="Explore companies">{STOCKS.length} well-known names, with what each one does. Start with a business you understand.</PageTitle>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Order">
          {(Object.keys(SORTS) as Sort[]).map((s) => (
            <Button key={s} size="sm" variant={s === sort ? 'secondary' : 'ghost'} aria-pressed={s === sort} onClick={() => setSort(s)}>{SORTS[s]}</Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{latest ? `Prices as of ${marketTime(latest)}` : loading ? 'Getting prices…' : 'Prices aren’t available right now.'}</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stocks.map((s) => {
          const q = quotes[s.ticker];
          return (
            <li key={s.ticker}>
              <Link href={`/?stock=${s.ticker}`} className="flex h-full flex-col justify-between gap-3 rounded-lg border p-4 transition-colors hover:border-muted-foreground/50 hover:bg-muted/40">
                <div>
                  <p className="font-medium">{s.name} <span className="text-sm font-normal text-muted-foreground">{s.ticker}</span></p>
                  <p className="mt-1 text-sm text-muted-foreground">{s.about}</p>
                </div>
                <p className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-xs text-muted-foreground">{s.sector}</span>
                  {q ? (
                    <span className="tabular-nums">{money(q.price)} <span className={cn('ml-1', q.change >= 0 ? 'text-up' : 'text-down')}>{signedPercent(q.changePercent)}</span></span>
                  ) : (
                    <span className="text-muted-foreground">{loading ? 'Loading…' : 'No price'}</span>
                  )}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
