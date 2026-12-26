'use client';

import { useId, useState } from 'react';
import { motion } from 'motion/react';
import { PageTitle } from '@/components/app-shell';
import { CoachAnswer } from '@/components/coach-answer';
import { Skeleton } from '@/components/motion';
import { StockSelect } from '@/components/stock-select';
import { Term } from '@/components/term';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCoach } from '@/hooks/use-coach';
import { useHistory } from '@/hooks/use-market';
import { maxDrawdown, typicalDailyMove, worstStretch } from '@/lib/indicators';
import { findTerms, GLOSSARY } from '@/lib/learn';
import { getStock } from '@/lib/stocks';
import { money, percent } from '@/lib/utils';

const EXAMPLES = ['What does diversification mean?', 'Why do stock prices move every day?', 'How much of my money should be in one stock?'];

export default function CoachPage() {
  return (
    <>
      <PageTitle title="Your coach">Ask a beginner question, or check what a stock could cost you before you buy it.</PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <LossChecker />
        <AskCoach />
      </div>
    </>
  );
}

function LossChecker() {
  const id = useId();
  const [ticker, setTicker] = useState('NVDA');
  const [amount, setAmount] = useState('1000');
  const { points, loading, error, retry } = useHistory(ticker, '2Y');
  const closes = points.map((p) => p.close);
  const dollars = Math.max(0, Number(amount) || 0);
  const move = typicalDailyMove(closes);

  const rows: { label: React.ReactNode; fall: number }[] = [
    { label: 'An ordinary bad day', fall: move ?? 0 },
    { label: 'Its worst day', fall: -worstStretch(closes, 1) },
    { label: 'Its worst month', fall: -worstStretch(closes, 21) },
    { label: <>Its biggest fall from a high (<Term k="drawdown">drawdown</Term>)</>, fall: -maxDrawdown(closes) },
  ];

  return (
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="font-headline text-xl font-bold">What could I lose?</CardTitle>
        <p className="text-sm text-muted-foreground">What your money would have gone through in the past two years.</p>
      </CardHeader>
      <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="grid gap-4 sm:grid-cols-2">
          <StockSelect value={ticker} onChange={setTicker} />
          <div className="space-y-2">
            <Label htmlFor={`${id}-amount`}>Amount in dollars</Label>
            <Input id={`${id}-amount`} type="number" inputMode="decimal" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
        </div>
        {error ? (
          <div className="space-y-3 text-sm text-muted-foreground"><p>{error}</p><Button size="sm" variant="outline" onClick={retry}>Try again</Button></div>
        ) : loading ? (
          <div className="space-y-3"><span className="sr-only">Reading two years of prices</span>{rows.map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : (
          <>
            <dl className="space-y-4 text-sm">
              {rows.map((row, i) => (
                <div key={i}>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt>{row.label}</dt>
                    <dd className="shrink-0 tabular-nums">
                      <span className="font-semibold text-down">{money(-dollars * row.fall)}</span> <span className="text-muted-foreground">({percent(row.fall, 1)})</span>
                    </dd>
                  </div>
                  {/* The dark part is what would have been left. */}
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-sm bg-down/25" aria-hidden>
                    <motion.div className="h-full bg-primary" initial={{ width: '100%' }} animate={{ width: percent(1 - row.fall, 2) }} transition={{ duration: 0.7, delay: i * 0.1 }} />
                  </div>
                </div>
              ))}
            </dl>
            <p className="text-sm text-muted-foreground">
              These are {getStock(ticker)?.name}’s real past falls. The next one can be bigger, so only put in what you could stand to see drop this much.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AskCoach() {
  const id = useId();
  const [question, setQuestion] = useState('');
  const [looked, setLooked] = useState<string | null>(null);
  const { status, answer, error, loading, ask } = useCoach();
  const aiOn = Boolean(status?.configured && status.remaining > 0);
  const terms = looked === null ? [] : findTerms(looked);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setLooked(question);
    if (aiOn) ask({ kind: 'question', question });
  };

  return (
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="font-headline text-xl font-bold">Ask a question</CardTitle>
        <p className="text-sm text-muted-foreground">
          {status === null
            ? 'Checking the coach…'
            : !status.configured
              ? 'The AI coach isn’t switched on for this site yet. You can still look up market words here.'
              : status.remaining > 0
                ? `You have ${status.remaining} AI answers left today.`
                : 'You’ve used today’s AI answers. You can still look up market words here.'}
        </p>
      </CardHeader>
      <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0">
        <form onSubmit={submit} className="space-y-3">
          <Label htmlFor={id} className="sr-only">Your question</Label>
          <Textarea id={id} rows={3} minLength={3} maxLength={300} required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about anything you don’t understand" />
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((q) => (
              <button key={q} type="button" onClick={() => setQuestion(q)} className="rounded-md border border-input px-2.5 py-1.5 text-left text-xs hover:bg-muted">{q}</button>
            ))}
          </div>
          <Button type="submit" disabled={loading || status === null}>{loading ? 'Thinking…' : aiOn ? 'Ask the AI coach' : 'Look it up'}</Button>
        </form>
        {answer && <CoachAnswer answer={answer} />}
        {error && <p role="alert" className="text-sm">{error}</p>}
        {!answer && !loading && looked !== null && (!aiOn || error) && (
          terms.length > 0 ? (
            <dl className="space-y-3 rounded-md border bg-muted/40 p-4 text-sm" aria-live="polite">
              {terms.map((t) => (
                <div key={t}><dt className="font-medium">{GLOSSARY[t][0]}</dt><dd className="text-muted-foreground">{GLOSSARY[t][1]}</dd></div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground" aria-live="polite">No market word in that question matched our list. The lessons on the Learn page may cover it.</p>
          )
        )}
      </CardContent>
    </Card>
  );
}
