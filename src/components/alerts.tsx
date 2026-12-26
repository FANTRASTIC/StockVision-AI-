'use client';

import { useId, useState } from 'react';
import { Bell, Trash } from '@phosphor-icons/react';
import { useAccount } from './account-provider';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { getStock, type Stock } from '@/lib/stocks';
import { marketTime, money } from '@/lib/utils';

/** Sets a price alert from the chart. */
export function AlertButton({ stock, price }: { stock: Stock; price?: number }) {
  const id = useId();
  const { ready, update } = useAccount();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const wanted = Number(target);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (price === undefined || !(wanted > 0) || wanted === price) return;
    // The current price already decides which way it has to move.
    const direction = wanted < price ? 'below' : 'above';
    update((a) => ({ ...a, alerts: [{ id: crypto.randomUUID(), ticker: stock.ticker, direction, price: wanted, triggered: null }, ...a.alerts] }));
    setTarget('');
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" disabled={!ready || price === undefined}><Bell size={18} aria-hidden /> Alert</Button>
      </PopoverTrigger>
      <PopoverContent align="end">
        <form onSubmit={add} className="space-y-3">
          <Label htmlFor={id}>Tell me when {stock.name} reaches</Label>
          <Input id={id} type="number" inputMode="decimal" min="0.01" step="0.01" required placeholder={price?.toFixed(2)} value={target} onChange={(e) => setTarget(e.target.value)} />
          <p className="text-sm text-muted-foreground">It works while StockWise is open in a tab. Your alerts are listed on the Portfolio page.</p>
          <Button type="submit" className="w-full">Set alert</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function AlertList() {
  const { account, ready, update } = useAccount();
  if (ready && account.alerts.length === 0) {
    return <p className="text-muted-foreground">None yet. Press Alert beside a company’s chart to hear when it reaches a price.</p>;
  }
  return (
    <ul className="divide-y border-y">
      {account.alerts.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-3 py-3">
          <div>
            <p className="font-medium">{getStock(a.ticker)?.name} {a.direction} {money(a.price)}</p>
            <p className="text-sm text-muted-foreground">{a.triggered ? `Reached: ${money(a.triggered.price)} on ${marketTime(a.triggered.at)}` : 'Waiting'}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label={`Remove the ${a.ticker} alert at ${money(a.price)}`} onClick={() => update((acc) => ({ ...acc, alerts: acc.alerts.filter((x) => x.id !== a.id) }))}>
            <Trash size={18} />
          </Button>
        </li>
      ))}
    </ul>
  );
}
