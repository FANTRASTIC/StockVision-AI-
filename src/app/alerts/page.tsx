'use client';

import { useId, useState } from 'react';
import { Trash } from '@phosphor-icons/react';
import { useAccount } from '@/components/account-provider';
import { PageTitle } from '@/components/app-shell';
import { StockSelect } from '@/components/stock-select';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useQuotes } from '@/hooks/use-market';
import { getStock } from '@/lib/stocks';
import { marketTime, money } from '@/lib/utils';

export default function AlertsPage() {
  const id = useId();
  const { account, ready, update } = useAccount();
  const [ticker, setTicker] = useState('AAPL');
  const [target, setTarget] = useState('');
  const { quotes, loading } = useQuotes([ticker]);
  const now = quotes[ticker]?.price;
  const price = Number(target);
  // The current price already decides which way it has to move.
  const direction = now !== undefined && price < now ? 'below' : 'above';
  const valid = now !== undefined && price > 0 && price !== now;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    update((a) => ({ ...a, alerts: [{ id: crypto.randomUUID(), ticker, direction, price, triggered: null }, ...a.alerts] }));
    setTarget('');
  };

  return (
    <>
      <PageTitle title="Price alerts">Choose a price and StockWise tells you when a stock reaches it, as long as you have StockWise open in a tab.</PageTitle>
      <Card>
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={add} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
            <StockSelect value={ticker} onChange={setTicker} />
            <div className="space-y-2">
              <Label htmlFor={id}>Tell me when it reaches</Label>
              <Input id={id} type="number" inputMode="decimal" min="0.01" step="0.01" required value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Price in dollars" />
              <p className="text-xs text-muted-foreground">{now !== undefined ? `It is ${money(now)} now.` : loading ? 'Getting the price…' : 'The price isn’t available right now.'}</p>
            </div>
            <Button type="submit" disabled={!ready || !valid} className="sm:mt-[1.375rem]">Add alert</Button>
          </form>
        </CardContent>
      </Card>
      {ready && account.alerts.length === 0 && <p className="text-sm text-muted-foreground">You have no alerts yet.</p>}
      <ul className="space-y-2">
        {account.alerts.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4 text-sm">
            <div>
              <p className="font-medium">{getStock(a.ticker)?.name} {a.direction} {money(a.price)}</p>
              <p className="text-muted-foreground">{a.triggered ? `Reached: ${money(a.triggered.price)} on ${marketTime(a.triggered.at)}` : 'Waiting'}</p>
            </div>
            <Button variant="ghost" size="icon" aria-label={`Remove the ${a.ticker} alert at ${money(a.price)}`} onClick={() => update((acc) => ({ ...acc, alerts: acc.alerts.filter((x) => x.id !== a.id) }))}>
              <Trash size={18} />
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}
