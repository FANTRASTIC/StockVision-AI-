'use client';

import Link from 'next/link';
import { useAccount } from './account-provider';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { useQuotes } from '@/hooks/use-market';
import { getStock } from '@/lib/stocks';
import { cn, money, signedPercent } from '@/lib/utils';

export function Watchlist() {
  const { account, ready } = useAccount();
  const { quotes, loading } = useQuotes(ready ? account.watchlist : []);
  return (
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="font-headline text-lg">Watchlist</CardTitle>
      </CardHeader>
      <CardContent className="p-2 pt-0 sm:p-4 sm:pt-0">
        {ready && account.watchlist.length === 0 && (
          <p className="px-2 pb-2 text-sm text-muted-foreground">Press Watch on a stock to follow it here without buying.</p>
        )}
        <ul>
          {account.watchlist.map((ticker) => {
            const q = quotes[ticker];
            return (
              <li key={ticker}>
                <Link href={`/?stock=${ticker}`} className="flex items-center justify-between gap-3 rounded-md px-2 py-2.5 text-sm hover:bg-muted">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{ticker}</span> <span className="text-muted-foreground">{getStock(ticker)?.name}</span>
                  </span>
                  {q ? (
                    <span className="shrink-0 tabular-nums">
                      {money(q.price)} <span className={cn('ml-2', q.change >= 0 ? 'text-up' : 'text-down')}>{signedPercent(q.changePercent)}</span>
                    </span>
                  ) : (
                    <span className="shrink-0 text-muted-foreground">{loading || !ready ? 'Loading…' : 'No price'}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
