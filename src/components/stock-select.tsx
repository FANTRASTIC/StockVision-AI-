'use client';

import { useId } from 'react';
import { Label } from './ui/label';
import { STOCKS } from '@/lib/stocks';

/** A native select, so phones show their own picker. */
export function StockSelect({ value, onChange, label = 'Stock' }: { value: string; onChange: (ticker: string) => void; label?: string }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
      >
        {STOCKS.map((s) => <option key={s.ticker} value={s.ticker}>{s.name} ({s.ticker})</option>)}
      </select>
    </div>
  );
}
