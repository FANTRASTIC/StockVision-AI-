'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAccount } from '@/components/account-provider';
import { PageTitle } from '@/components/app-shell';
import { FeedbackList } from '@/components/feedback-list';
import { Summary, useValuation } from '@/components/summary';
import { Term } from '@/components/term';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
      <PageTitle title="Your portfolio">What you own, how it’s doing, and why you bought it.</PageTitle>
      <Summary />
      <Card>
        <CardHeader className="p-4 sm:p-6"><CardTitle className="font-headline text-xl font-bold">What you own</CardTitle></CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          {holdings.length === 0 ? (
            <Empty>{loading ? 'Loading your portfolio…' : 'You only have cash so far. Your first practice trade will show up here.'}</Empty>
          ) : (
            <Table>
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
                        <Link href={`/?stock=${ticker}`} className="font-medium hover:underline">{getStock(ticker)?.name}</Link>
                        <div className="text-xs text-muted-foreground">{ticker}</div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{money(worth)}</TableCell>
                      <TableCell className={cn('text-right tabular-nums', gain !== null && (gain >= 0 ? 'text-up' : 'text-down'))}>
                        {gain === null ? <span className="text-muted-foreground">No price</span> : <>{signedMoney(gain)}<div className="text-xs">{signedPercent(price! / h.avgCost - 1)}</div></>}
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
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="p-4 sm:p-6"><CardTitle className="font-headline text-xl font-bold">Your trades</CardTitle></CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          {account.trades.length === 0 ? (
            <Empty>Each trade is kept here with your reason, so you can check later whether you were right.</Empty>
          ) : (
            <ul className="divide-y">{account.trades.map((t) => <TradeRow key={t.id} trade={t} />)}</ul>
          )}
        </CardContent>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>Your portfolio is saved in this browser only. Clearing the browser’s data removes it.</p>
        <StartOver />
      </div>
    </>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-3 text-sm text-muted-foreground">
    <p>{children}</p>
    <Button asChild size="sm" variant="outline"><Link href="/">Make a practice trade</Link></Button>
  </div>
);

function TradeRow({ trade }: { trade: Trade }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3 text-sm">
        <div className="min-w-0">
          <p className="font-medium">
            {trade.side === 'buy' ? 'Bought' : 'Sold'} {shareCount(trade.shares)} {trade.ticker} at {money(trade.price)}
          </p>
          <p className="break-words text-muted-foreground">“{trade.reason}”</p>
          <p className="mt-1 text-xs text-muted-foreground">{new Date(trade.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <div className="shrink-0 text-right tabular-nums">
          <p>{money(trade.shares * trade.price)}</p>
          {trade.realized !== null && <p className={trade.realized >= 0 ? 'text-up' : 'text-down'}>{signedMoney(trade.realized)}</p>}
        </div>
      </div>
      <Button variant="link" size="sm" className="h-auto px-0 py-1" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide feedback' : 'Show feedback'}
      </Button>
      {open && <div className="mt-2 rounded-md border p-4"><FeedbackList items={trade.feedback} /></div>}
    </li>
  );
}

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
