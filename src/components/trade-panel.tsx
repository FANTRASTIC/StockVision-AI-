'use client';

import { useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useAccount } from './account-provider';
import { CoachAnswer } from './coach-answer';
import { FeedbackList } from './feedback-list';
import { Rosette } from './icons';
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

/** Sentence openings that the person has to finish, so the reason stays their own. */
const STARTERS = {
  buy: ['More people will buy its ', 'It is growing because ', 'I want to spread my money because '],
  sell: ['My reason for buying changed: ', 'It became too big a part because ', 'I need the cash for '],
};

export function TradePanel({ stock, quote }: { stock: Stock; quote?: Quote }) {
  const { account, ready, update } = useAccount();
  const id = useId();
  const [side, setSide] = useState<Order['side']>('buy');
  const [amount, setAmount] = useState('500');
  const [sellAll, setSellAll] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const reasonBox = useRef<HTMLTextAreaElement>(null);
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
      const problem = STARTERS[side].includes(reason) ? 'Finish the sentence, so you can check it later.' : orderProblem(account, order);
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
        <CardTitle className="font-headline text-xl font-bold">Trade {stock.name}</CardTitle>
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
              ref={reasonBox}
              rows={3}
              maxLength={300}
              placeholder={side === 'buy' ? 'For example: more people pay for its service each year' : 'For example: my reason for buying is no longer true'}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
            {reason === '' && (
              <div className="flex flex-wrap gap-2">
                {STARTERS[side].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setReason(s); reasonBox.current?.focus(); }}
                    className="rounded-md border border-input px-2.5 py-1.5 text-left text-xs hover:bg-muted"
                  >
                    {s.trim()}…
                  </button>
                ))}
              </div>
            )}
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
    <Card aria-live="polite" className="relative overflow-hidden">
      <Seal />
      <CardHeader className="border-b-2 border-dashed p-4 pr-28 sm:p-6 sm:pr-28">
        <CardTitle className="font-headline text-xl font-bold">
          You {trade.side === 'buy' ? 'bought' : 'sold'} {shareCount(trade.shares)} {stock.ticker}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {money(trade.shares * trade.price)} in total, at {money(trade.price)} a share.
        </p>
      </CardHeader>
      <CardContent className="space-y-5 p-4 sm:p-6">
        <FeedbackList items={trade.feedback} dealt />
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

/** Rewards writing the reason down, whatever the trade goes on to do. */
function Seal() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.6, rotate: 0 }}
      animate={{ opacity: 1, scale: 1, rotate: -12 }}
      transition={{ delay: 0.25, duration: 0.3, ease: 'easeIn' }}
      className="absolute right-3 top-3 flex h-20 w-20 items-center justify-center text-warn"
    >
      <Rosette petals={14} className="absolute inset-0 h-full w-full [&>circle:last-child]:fill-card" />
      <span className="relative bg-card px-1 text-center font-headline text-xs font-bold leading-tight">Reason noted</span>
    </motion.div>
  );
}
