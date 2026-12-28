'use client';

import { useId, useRef, useState } from 'react';
import { useAccount } from './account-provider';
import { CoachAnswer } from './coach-answer';
import { FeedbackList } from './feedback-list';
import { LossTable } from './loss-table';
import { Deal } from './motion';
import { Term } from './term';
import { TradeCard } from './trade-card';
import { Button } from './ui/button';
import { chip } from './ui/chip';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { Textarea } from './ui/textarea';
import { useCoach } from '@/hooks/use-coach';
import { fetchHistory, fetchQuotes } from '@/hooks/use-market';
import { reviewTrade } from '@/lib/feedback';
import { marketSession } from '@/lib/market/hours';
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

export function TradePanel({ stock, quote, startAmount = '500', startReason = '', showRisk = true }: {
  stock: Stock;
  quote?: Quote;
  startAmount?: string;
  startReason?: string;
  showRisk?: boolean;
}) {
  const { account, ready, update } = useAccount();
  const id = useId();
  const [side, setSide] = useState<Order['side']>('buy');
  const [amount, setAmount] = useState(startAmount);
  const [sellAll, setSellAll] = useState(false);
  const [reason, setReason] = useState(startReason);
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

  if (done) return <TradeResult trade={done} quote={quote} onClose={() => setDone(null)} />;

  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="font-headline text-3xl">Trade {stock.name}</h2>
      <p className="mt-1 text-sm tabular-nums text-muted-foreground">
        {ready ? `${money(account.cash)} left to invest` : 'Loading your account…'}
        {held > 0 && `. You own ${shareCount(held)} shares.`}
      </p>
      <form onSubmit={submit} className="mt-5 space-y-5">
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
                About {shareCount(preview.shares)} <Term k="share">shares</Term> at {money(preview.price)}{marketSession(Date.now()).open ? '' : ', the last price before the market closed'}.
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
                    className={chip(false, 'px-3 py-1.5 text-left')}
                  >
                    {s.trim()}…
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && <p role="alert" className="font-medium text-signal">{error}</p>}
          <Button type="submit" className="w-full" disabled={!ready || !quote || placing}>
            {placing ? 'Placing your trade…' : `${side === 'buy' ? 'Buy' : 'Sell'} with practice money`}
          </Button>
      </form>
      {showRisk && side === 'buy' && dollars > 0 && (
        <div className="mt-6 border-t pt-4">
          <h3 className="font-semibold">What could I lose?</h3>
          <p className="mb-1 text-sm text-muted-foreground">What {money(dollars)} in {stock.name} would have gone through in the past two years. The next fall can be bigger.</p>
          <LossTable ticker={stock.ticker} dollars={dollars} />
        </div>
      )}
    </section>
  );
}

function TradeResult({ trade, quote, onClose }: { trade: Trade; quote?: Quote; onClose: () => void }) {
  const { status, answer, error, loading, ask } = useCoach();
  const canAsk = status?.configured && status.remaining > 0;
  return (
    <section aria-live="polite">
      <h2 className="font-headline text-3xl">You {trade.side === 'buy' ? 'bought' : 'sold'} {shareCount(trade.shares)} {trade.ticker}</h2>
      <p className="mt-1 text-sm tabular-nums text-muted-foreground">{money(trade.shares * trade.price)} in total. This is your card for it. Turn it over to see your reason.</p>
      <div className="my-6 flex justify-center"><Deal><TradeCard trade={trade} quote={quote} /></Deal></div>
      <FeedbackList items={trade.feedback} />
      <p className="mt-4 text-sm text-muted-foreground">Worked out from real prices and common rules of thumb, not from a prediction.</p>
      {answer && <div className="mt-4"><CoachAnswer answer={answer} /></div>}
      {error && <p role="alert" className="mt-4 text-sm text-muted-foreground">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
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
    </section>
  );
}
