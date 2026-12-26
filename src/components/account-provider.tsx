'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useQuotes } from '@/hooks/use-market';
import { alertHit, newAccount, parseAccount, type Account } from '@/lib/portfolio';
import { getStock } from '@/lib/stocks';
import { money } from '@/lib/utils';

const KEY = 'stockwise.account';

type AccountContext = {
  account: Account;
  /** False until the saved account has been read, so pages don't flash an empty one. */
  ready: boolean;
  update: (change: (account: Account) => Account) => void;
  reset: () => void;
};

const Context = createContext<AccountContext | null>(null);

export function useAccount() {
  const value = useContext(Context);
  if (!value) throw new Error('useAccount needs an AccountProvider');
  return value;
}

function read(): Account {
  try {
    const raw = localStorage.getItem(KEY);
    return (raw && parseAccount(raw)) || newAccount();
  } catch {
    return newAccount(); // Storage can be blocked, for example in private windows.
  }
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<Account>(newAccount);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setAccount(read());
    setReady(true);
    // Keeps two open tabs in step.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) setAccount(read());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((change: (account: Account) => Account) => {
    // Starts from what is saved, so another tab's trade is never overwritten.
    const next = change(read());
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // The change still shows until the page closes.
    }
    setAccount(next);
  }, []);

  const reset = useCallback(() => update((a) => ({ ...newAccount(), lessonsDone: a.lessonsDone })), [update]);

  const value = useMemo(() => ({ account, ready, update, reset }), [account, ready, update, reset]);
  return (
    <Context.Provider value={value}>
      <AlertWatcher />
      {children}
    </Context.Provider>
  );
}

/** Checks price alerts while StockWise is open. */
function AlertWatcher() {
  const { account, update } = useAccount();
  const { toast } = useToast();
  const waiting = account.alerts.filter((a) => !a.triggered);
  const { quotes } = useQuotes(waiting.map((a) => a.ticker));

  useEffect(() => {
    const hits = waiting.filter((a) => quotes[a.ticker] && alertHit(a, quotes[a.ticker].price));
    if (hits.length === 0) return;
    update((acc) => ({
      ...acc,
      alerts: acc.alerts.map((a) =>
        hits.some((h) => h.id === a.id)
          ? { ...a, triggered: { at: Date.now(), price: quotes[a.ticker].price } }
          : a,
      ),
    }));
    for (const hit of hits) {
      toast({
        title: `${getStock(hit.ticker)?.name} is ${hit.direction} ${money(hit.price)}`,
        description: `It is at ${money(quotes[hit.ticker].price)} now.`,
      });
    }
  }, [waiting, quotes, update, toast]);

  return null;
}
