'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAccount } from './account-provider';
import { PageTitle } from './app-shell';
import { StockPanel } from './stock-panel';
import { Summary } from './summary';
import { TradePanel } from './trade-panel';
import { Watchlist } from './watchlist';
import { Button } from './ui/button';
import { useQuotes } from '@/hooks/use-market';
import { LESSONS } from '@/lib/learn';
import { getStock, STOCKS } from '@/lib/stocks';

export function Practice() {
  const params = useSearchParams();
  const stock = getStock(params.get('stock') ?? 'AAPL') ?? STOCKS[1];
  const { account, ready } = useAccount();
  const { quotes, loading } = useQuotes([stock.ticker]);
  const quote = quotes[stock.ticker];
  const isNew = ready && account.trades.length === 0;

  return (
    <>
      <PageTitle title="Learn to invest with practice money">
        Buy real companies at real prices with $10,000 that isn’t real. Say why, and see what your choice means before you ever risk your own money.
      </PageTitle>
      {isNew ? <FirstSteps lessonsDone={account.lessonsDone.length} /> : <Summary />}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <StockPanel key={`chart-${stock.ticker}`} stock={stock} quote={quote} loading={loading} />
        <div className="space-y-6">
          <TradePanel key={stock.ticker} stock={stock} quote={quote} />
          <Watchlist />
        </div>
      </div>
    </>
  );
}

function FirstSteps({ lessonsDone }: { lessonsDone: number }) {
  return (
    <section aria-labelledby="first-steps" className="rounded-lg border border-primary/40 bg-primary/5 p-4 sm:p-6">
      <h2 id="first-steps" className="font-headline text-lg font-semibold">New here? Start with these three steps</h2>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
        <li>Read the first lesson. It takes {LESSONS[0].minutes} minutes{lessonsDone > 0 && ', and you’ve already started'}.</li>
        <li>Choose a company you know, and look at more than one time range on its chart.</li>
        <li>Buy a small amount and write down why. You’ll get feedback on the trade straight away.</li>
      </ol>
      <Button asChild size="sm" className="mt-4"><Link href="/learn">{lessonsDone > 0 ? 'Continue learning' : 'Read the first lesson'}</Link></Button>
    </section>
  );
}
