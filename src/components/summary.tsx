'use client';

import { motion } from 'motion/react';
import { useAccount } from './account-provider';
import { Counting, Skeleton } from './motion';
import { Term } from './term';
import { useQuotes } from '@/hooks/use-market';
import { benchmarkGain, valueAccount } from '@/lib/portfolio';
import { BENCHMARK } from '@/lib/stocks';
import { cn, money, percent, signedMoney, signedPercent } from '@/lib/utils';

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

const tone = (n: number) => (n > 0 ? 'text-felt-up' : n < 0 ? 'text-felt-down' : undefined);

export function Summary() {
  const { account, quotes, value, market, loading } = useValuation();
  const slices = Object.entries(account.holdings)
    .map(([ticker, h]) => ({ name: ticker, worth: h.shares * (quotes[ticker]?.price ?? h.avgCost) }))
    .sort((a, b) => b.worth - a.worth);

  return (
    <section aria-label="Your money" className="space-y-6 rounded-lg bg-felt p-5 text-felt-foreground sm:p-7">
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <Figure label="Portfolio value" big>{loading ? <Blank /> : <Counting value={value.total} format={money} />}</Figure>
        <Figure label="Cash left">{loading ? <Blank /> : <Counting value={account.cash} format={money} />}</Figure>
        <Figure label="Your result" note={loading ? undefined : signedMoney(value.gain)}>
          {loading ? <Blank /> : <span className={tone(value.gain)}>{signedPercent(value.gainPercent)}</span>}
        </Figure>
        <Figure label={<Term k="sp500">S&P 500 fund</Term>} note={market === null ? undefined : 'Since your first trade'}>
          {loading ? <Blank /> : market === null ? <span className="text-base font-normal text-felt-muted">Starts at your first trade</span> : <span className={tone(market)}>{signedPercent(market)}</span>}
        </Figure>
      </div>
      {!loading && slices.length > 0 && <Slices slices={slices} cash={account.cash} total={value.total} />}
      {!loading && value.unpriced.length > 0 && (
        <p className="text-sm text-felt-muted">
          No price right now for {value.unpriced.join(', ')}, so {value.unpriced.length === 1 ? 'it is' : 'they are'} counted at what you paid.
        </p>
      )}
    </section>
  );
}

const Blank = () => <Skeleton className="my-1 h-7 w-24 bg-felt-line" />;

function Figure({ label, note, big, children }: { label: React.ReactNode; note?: string; big?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-sm text-felt-muted">{label}</p>
      <p className={cn('font-headline font-bold tabular-nums', big ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl')}>{children}</p>
      {note && <p className="text-sm tabular-nums text-felt-muted">{note}</p>}
    </div>
  );
}

/** Where the money is. The slices slide after a trade, so its size is easy to see. */
function Slices({ slices, cash, total }: { slices: { name: string; worth: number }[]; cash: number; total: number }) {
  const all = [...slices, { name: 'Cash', worth: cash }].filter((s) => s.worth > 0.005);
  return (
    <div>
      <div className="flex h-5 gap-0.5 overflow-hidden rounded-sm" aria-hidden>
        {all.map((s, i) => (
          <motion.div
            key={s.name}
            initial={{ width: 0 }}
            animate={{ width: percent(s.worth / total, 3) }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className={s.name === 'Cash' ? 'bg-felt-line' : 'bg-felt-foreground'}
            style={s.name === 'Cash' ? undefined : { opacity: Math.max(0.35, 1 - i * 0.14) }}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {all.map((s) => (
          <li key={s.name} className="tabular-nums"><span className="font-medium">{s.name}</span> <span className="text-felt-muted">{percent(s.worth / total, 0)}</span></li>
        ))}
      </ul>
    </div>
  );
}
