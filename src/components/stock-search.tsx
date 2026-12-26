'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from './ui/input';
import { searchStocks } from '@/lib/stocks';
import { cn } from '@/lib/utils';

export function StockSearch() {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = searchStocks(query);
  const show = open && query.trim() !== '';

  const choose = (ticker: string) => {
    setQuery('');
    setOpen(false);
    router.push(`/?stock=${ticker}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    if (!show || results.length === 0) return;
    if (e.key === 'ArrowDown') setActive((active + 1) % results.length);
    else if (e.key === 'ArrowUp') setActive((active - 1 + results.length) % results.length);
    else if (e.key === 'Enter') choose(results[active].ticker);
    else return;
    e.preventDefault();
  };

  return (
    <div className="relative w-full max-w-sm" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
      <Input
        role="combobox"
        aria-label="Search stocks"
        aria-expanded={show}
        aria-controls={listId}
        aria-activedescendant={show && results.length ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder="Search by company or symbol"
        className="pl-9"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {show && (
        <ul id={listId} role="listbox" className="absolute top-full z-50 mt-2 max-h-72 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-lg">
          {results.map((s, i) => (
            <li
              key={s.ticker}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(s.ticker)}
              className={cn('cursor-pointer rounded px-3 py-2 text-sm', i === active && 'bg-muted')}
            >
              <span className="font-medium">{s.name}</span> <span className="text-muted-foreground">{s.ticker}</span>
            </li>
          ))}
          {results.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted-foreground">No match. StockWise covers a short list of large companies.</li>
          )}
        </ul>
      )}
    </div>
  );
}
