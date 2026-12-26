'use client';

import { useAccount } from './account-provider';
import { Term } from './term';
import { Card, CardContent } from './ui/card';
import { useQuotes } from '@/hooks/use-market';
import { benchmarkGain, valueAccount } from '@/lib/portfolio';
import { BENCHMARK } from '@/lib/stocks';
import { cn, money, signedMoney, signedPercent } from '@/lib/utils';

export function useValuation() {
  const { account, ready } = useAccount();
  const { quotes, loading } = useQuotes(ready ? [BENCHMARK, ...Object.keys(account.holdings)] : []);
  const prices = Object.fromEntries(Object.entries(quotes).map(([t, q]) => [t, q.price]));
  return {
    account,
    quotes,
    loading: !ready || loading,
    value: valueAccount(account, prices),
    market: benchmarkGain(account, prices[BENCHMARK]),
  };
}

const tone = (n: number) => (n > 0 ? 'text-up' : n < 0 ? 'text-down' : undefined);

export function Summary() {
  const { account, value, market, loading } = useValuation();
  const dash = '—';
  return (
    <Card>
      <CardContent className="grid grid-cols-2 gap-4 p-4 sm:p-6 lg:grid-cols-4">
        <Figure label="Portfolio value" value={loading ? dash : money(value.total)} />
        <Figure label="Cash" value={loading ? dash : money(account.cash)} />
        <Figure
          label="Your result"
          value={loading ? dash : signedPercent(value.gainPercent)}
          note={loading ? undefined : signedMoney(value.gain)}
          className={loading ? undefined : tone(value.gain)}
        />
        <Figure
          label={<Term k="sp500">S&P 500 fund</Term>}
          value={loading || market === null ? dash : signedPercent(market)}
          note={!loading && market === null ? 'Starts at your first trade' : 'Since your first trade'}
          className={loading || market === null ? undefined : tone(market)}
        />
        {!loading && value.unpriced.length > 0 && (
          <p className="col-span-full text-sm text-muted-foreground">
            No price right now for {value.unpriced.join(', ')}, so {value.unpriced.length === 1 ? 'it is' : 'they are'} counted at what you paid.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Figure({ label, value, note, className }: { label: React.ReactNode; value: string; note?: string; className?: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn('text-xl font-semibold tabular-nums sm:text-2xl', className)}>{value}</p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
