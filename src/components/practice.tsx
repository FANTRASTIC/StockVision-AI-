'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef } from 'react';
import { motion } from 'motion/react';
import { useAccount } from './account-provider';
import { PageTitle } from './app-shell';
import { Rosette } from './icons';
import { StockPanel } from './stock-panel';
import { StockPicker } from './stock-picker';
import { Summary } from './summary';
import { TradePanel } from './trade-panel';
import { useQuotes } from '@/hooks/use-market';
import { getStock } from '@/lib/stocks';

export function Practice() {
  const router = useRouter();
  const params = useSearchParams();
  const stock = getStock(params.get('stock') ?? '') ?? getStock('AAPL')!;
  const { account } = useAccount();
  const { quotes, loading } = useQuotes([stock.ticker]);
  const quote = quotes[stock.ticker];
  const panel = useRef<HTMLDivElement>(null);
  // Also true while the saved account loads, because most first visits are by newcomers.
  const isNew = account.trades.length === 0;

  const select = (ticker: string) => {
    router.replace(`/?stock=${ticker}`, { scroll: false });
    // Brings the chart into view, but only when it isn't there already.
    const top = panel.current?.getBoundingClientRect().top ?? 0;
    if (top > window.innerHeight * 0.6) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      panel.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {isNew ? <Welcome /> : <><PageTitle title="Practice" /><Summary /></>}
      <div data-tour="picker"><StockPicker selected={stock.ticker} onSelect={select} /></div>
      <div ref={panel} className="grid scroll-mt-4 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div data-tour="chart" className="min-w-0 scroll-mt-4"><StockPanel stock={stock} quote={quote} loading={loading} /></div>
        <div data-tour="trade" className="scroll-mt-4"><TradePanel key={stock.ticker} stock={stock} quote={quote} /></div>
      </div>
    </>
  );
}

const FAN = [
  { petals: 12, rotate: -14, x: -58 },
  { petals: 18, rotate: 0, x: 0 },
  { petals: 9, rotate: 14, x: 58 },
];

function Welcome() {
  return (
    <section className="overflow-hidden rounded-lg bg-felt text-felt-foreground">
      <div className="grid items-center gap-6 p-6 sm:p-10 md:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <h1 className="text-balance font-headline text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">Learn to invest before it costs you anything</h1>
          <p className="mt-4 max-w-lg text-lg text-felt-muted">
            You have $10,000 of pretend money and real prices. Pick a company below, say why you’d buy it, and see what your choice risks.
          </p>
          <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/learn" className="rounded-md bg-marigold px-5 py-3 font-semibold text-foreground transition-colors hover:bg-felt-foreground">Play the first lesson</Link>
            <span className="text-sm text-felt-muted">or start with a company below</span>
          </p>
        </div>
        <div className="relative hidden h-56 md:block" aria-hidden>
          {FAN.map((card, i) => (
            <motion.div
              key={card.petals}
              initial={{ opacity: 0, x: 0, y: 60, rotate: 0 }}
              animate={{ opacity: 1, x: card.x, y: 0, rotate: card.rotate }}
              transition={{ duration: 0.6, delay: 0.1 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-1/2 top-4 -ml-16 flex h-48 w-32 origin-bottom items-center justify-center rounded-lg border-4 border-felt-foreground bg-primary text-felt-muted"
            >
              <Rosette petals={card.petals} className="w-24" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
