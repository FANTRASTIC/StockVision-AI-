'use client';

import { useId, useState } from 'react';
import { useAccount } from './account-provider';
import { CoachAnswer } from './coach-answer';
import { FeedbackList } from './feedback-list';
import { Term } from './term';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { Textarea } from './ui/textarea';
import { useCoach } from '@/hooks/use-coach';
import { fetchHistory, fetchQuotes } from '@/hooks/use-market';
import { reviewTrade } from '@/lib/feedback';
import type { Quote } from '@/lib/market/types';
import { orderProblem, placeOrder, type Order, type Trade } from '@/lib/portfolio';
import { BENCHMARK, type Stock } from '@/lib/stocks';
import { money, shareCount } from '@/lib/utils';

const QUICK = [100, 500, 1000];

export function TradePanel({ stock, quote }: { stock: Stock; quote?: Quote }) {
  const { account, ready, update } = useAccount();
  const id = useId();
  const [side, setSide] = useState<Order['side']>('buy');
  const [amount, setAmount] = useState('500');
  const [sellAll, setSellAll] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState<Trade | null>(null);

  const held = account.holdings[stock.ticker]?.shares ?? 0;
  const dollars = Number(amount);

  const buildOrder = (price: number): Order => ({
    side,
    ticker: stock.ticker,
    shares: side === 'sell' && sellAll ? held : dollars / price,
    price,
    reason,
  });
  const preview = quote && (sellAll || dollars > 0) ? buildOrder(quote.price) : null;

  const switchSide = (next: string) => {
    setSide(next as Order['side']);
    setSellAll(false);
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPlacing(true);
    try {
      // Fills at a fresh price, not at whatever was on screen.
      const [quotes, history] = await Promise.all([
        fetchQuotes([...new Set([stock.ticker, BENCHMARK, ...Object.keys(account.holdings)])]),
        fetchHistory(stock.ticker, '2Y').catch(() => []),
      ]);
      const price = quotes[stock.ticker]?.price;
      if (!price) throw new Error('There is no price for this stock right now, so the trade wasn’t made.');
      const order = buildOrder(price);
      const problem = orderProblem(account, order);
      if (problem) throw new Error(problem);

      const prices = Object.fromEntries(Object.entries(quotes).map(([t, q]) => [t, q.price]));
      const extra = {
        id: crypto.randomUUID(),
        at: Date.now(),
        feedback: reviewTrade(account, order, prices, history.map((p) => p.close)),
        benchmarkPrice: quotes[BENCHMARK]?.price ?? null,
      };
      const trade = placeOrder(account, order, extra).trades[0];
      update((a) => placeOrder(a, order, extra));
      setDone(trade);
      setReason('');
      setSellAll(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The trade wasn’t made. Try again.');
    } finally {
      setPlacing(false);
    }
  };

  if (done) return <TradeResult trade={done} stock={stock} onClose={() => setDone(null)} />;

  return (
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="font-headline text-lg">Practice with {stock.name}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {ready ? `${money(account.cash)} practice cash left` : 'Loading your account…'}
          {held > 0 && ` · you own ${shareCount(held)} shares`}
        </p>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        <form onSubmit={submit} className="space-y-4">
          <Tabs value={side} onValueChange={switchSide}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="buy">Buy</TabsTrigger>
              <TabsTrigger value="sell" disabled={held === 0}>Sell</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="space-y-2">
            <Label htmlFor={`${id}-amount`}>Amount in dollars</Label>
            <Input
              id={`${id}-amount`}
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={sellAll && quote ? (held * quote.price).toFixed(2) : amount}
              onChange={(e) => {
                setSellAll(false);
                setAmount(e.target.value);
              }}
              required
            />
            <div className="flex flex-wrap gap-2">
              {QUICK.map((n) => (
                <Button key={n} type="button" size="sm" variant="outline" onClick={() => { setSellAll(false); setAmount(String(n)); }}>
                  ${n.toLocaleString('en-US')}
                </Button>
              ))}
              {side === 'sell' && (
                <Button type="button" size="sm" variant={sellAll ? 'secondary' : 'outline'} aria-pressed={sellAll} onClick={() => setSellAll(true)}>
                  All of it
                </Button>
              )}
            </div>
            {preview && (
              <p className="text-sm text-muted-foreground">
                About {shareCount(preview.shares)} <Term k="share">shares</Term> at {money(preview.price)}.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${id}-reason`}>{side === 'buy' ? 'Why are you buying it?' : 'Why are you selling it?'}</Label>
            <Textarea
              id={`${id}-reason`}
              rows={3}
              maxLength={300}
              placeholder={side === 'buy' ? 'For example: more people pay for its service each year' : 'For example: my reason for buying is no longer true'}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>

          {error && <p role="alert" className="text-sm text-down">{error}</p>}
          <Button type="submit" className="w-full" disabled={!ready || !quote || placing}>
            {placing ? 'Placing your trade…' : `${side === 'buy' ? 'Buy' : 'Sell'} with practice money`}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function TradeResult({ trade, stock, onClose }: { trade: Trade; stock: Stock; onClose: () => void }) {
  const { status, answer, error, loading, ask } = useCoach();
  const canAsk = status?.configured && status.remaining > 0;
  return (
    <Card aria-live="polite">
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="font-headline text-lg">
          You {trade.side === 'buy' ? 'bought' : 'sold'} {shareCount(trade.shares)} {stock.ticker}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {money(trade.shares * trade.price)} in total, at {money(trade.price)} a share.
        </p>
      </CardHeader>
      <CardContent className="space-y-5 p-4 pt-0 sm:p-6 sm:pt-0">
        <FeedbackList items={trade.feedback} />
        <p className="text-xs text-muted-foreground">Worked out from real prices and common rules of thumb, not from a prediction.</p>
        {answer && <CoachAnswer answer={answer} />}
        {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button onClick={onClose}>Done</Button>
          {canAsk && !answer && (
            <Button
              variant="outline"
              disabled={loading}
              onClick={() =>
                ask({
                  kind: 'trade',
                  side: trade.side,
                  ticker: trade.ticker,
                  shares: trade.shares,
                  price: trade.price,
                  reason: trade.reason,
                  checks: trade.feedback.map((f) => `${f.title}. ${f.detail}`.slice(0, 300)),
                })
              }
            >
              {loading ? 'Reading your reason…' : 'Ask AI about my reason'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
