'use client';

import Link from 'next/link';
import { useAccount } from '@/components/account-provider';
import { AlertList } from '@/components/alerts';
import { PageTitle } from '@/components/app-shell';
import { FeedbackList } from '@/components/feedback-list';
import { Money, Results, Slices, useValuation } from '@/components/summary';
import { Term } from '@/components/term';
import { TradeCard } from '@/components/trade-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Trade } from '@/lib/portfolio';
import { getStock } from '@/lib/stocks';
import { cn, money, percent, shareCount, signedMoney, signedPercent } from '@/lib/utils';

export default function PortfolioPage() {
  const { account, quotes, value, loading } = useValuation();
  const holdings = Object.entries(account.holdings);

  return (
    <>
      <PageTitle title="Your portfolio" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Money />
        <div className="self-end"><Results /></div>
      </div>
      <div className="pt-10"><Slices /></div>

      <section aria-labelledby="own" className="pt-14">
        <h2 id="own" className="mb-3 font-headline text-3xl">What you own</h2>
        {holdings.length === 0 ? (
          <Empty>{loading ? 'Loading your portfolio…' : 'You only have cash so far. Your first practice trade will show up here.'}</Empty>
        ) : (
          <Table className="text-base">
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className="text-right">Gain or loss</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Shares</TableHead>
                <TableHead className="hidden text-right md:table-cell"><Term k="average" /></TableHead>
                <TableHead className="hidden text-right md:table-cell">Price now</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Part of total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {holdings.map(([ticker, h]) => {
                const price = quotes[ticker]?.price;
                const worth = h.shares * (price ?? h.avgCost);
                const gain = price === undefined ? null : h.shares * (price - h.avgCost);
                return (
                  <TableRow key={ticker}>
                    <TableCell>
                      <Link href={`/?stock=${ticker}`} className="font-semibold underline-offset-4 hover:underline">{getStock(ticker)?.name}</Link>
                      <div className="text-sm text-muted-foreground">{ticker}</div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(worth)}</TableCell>
                    <TableCell className={cn('text-right tabular-nums', gain !== null && (gain >= 0 ? 'text-up' : 'text-down'))}>
                      {gain === null ? <span className="text-muted-foreground">No price</span> : <>{signedMoney(gain)}<div className="text-sm">{signedPercent(price! / h.avgCost - 1)}</div></>}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{shareCount(h.shares)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">{money(h.avgCost)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">{price === undefined ? 'No price' : money(price)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{percent(worth / value.total, 0)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>

      <section aria-labelledby="cards" className="pt-16">
        <h2 id="cards" className="font-headline text-3xl">Your cards</h2>
        <p className="mb-5 mt-1 text-muted-foreground">One for every trade. Turn one over to see your reason, and whether it held.</p>
        {account.trades.length === 0 ? (
          <Empty>Each trade is kept here with your reason, so you can check later whether you were right.</Empty>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-[repeat(auto-fill,12rem)]">
            {account.trades.map((t) => (
              <li key={t.id}>
                <TradeCard trade={t} quote={quotes[t.ticker]} className="w-full" />
                {t.feedback.length > 0 && <Feedback trade={t} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="alerts" aria-labelledby="alerts-title" className="scroll-mt-4 pt-16">
        <h2 id="alerts-title" className="mb-3 font-headline text-3xl">Price alerts</h2>
        <AlertList />
      </section>

      <div className="mt-16 flex flex-wrap items-center justify-between gap-3 text-muted-foreground">
        <p>Your portfolio is saved in this browser only. Clearing the browser’s data removes it.</p>
        <StartOver />
      </div>
    </>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-4 text-muted-foreground">
    <p>{children}</p>
    <Button asChild variant="outline"><Link href="/">Make a practice trade</Link></Button>
  </div>
);

const Feedback = ({ trade }: { trade: Trade }) => (
  <Dialog>
    <DialogTrigger className="mt-2 text-sm font-medium underline underline-offset-4">What it risked</DialogTrigger>
    <DialogContent className="max-h-[85svh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{trade.side === 'buy' ? 'Bought' : 'Sold'} {shareCount(trade.shares)} {trade.ticker} at {money(trade.price)}</DialogTitle>
        <DialogDescription>You wrote: “{trade.reason}”</DialogDescription>
      </DialogHeader>
      <FeedbackList items={trade.feedback} />
    </DialogContent>
  </Dialog>
);

function StartOver() {
  const { reset } = useAccount();
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline" size="sm">Start over</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start over with $10,000?</DialogTitle>
          <DialogDescription>This removes your holdings, trades, watchlist and alerts for good. Your finished lessons stay.</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <DialogClose asChild><Button variant="outline">Keep my portfolio</Button></DialogClose>
          <DialogClose asChild><Button variant="destructive" onClick={reset}>Start over</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
