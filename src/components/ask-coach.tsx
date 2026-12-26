'use client';

import { useId, useState } from 'react';
import { CoachAnswer } from './coach-answer';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { useCoach } from '@/hooks/use-coach';
import { findTerms, GLOSSARY } from '@/lib/learn';

const EXAMPLES = ['What does diversification mean?', 'Why do stock prices move every day?', 'How much of my money should be in one stock?'];

export function AskCoach() {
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
    <div className="grid gap-8 lg:grid-cols-2">
      <form onSubmit={submit} className="space-y-3">
        <p className="text-muted-foreground">
          {status === null
            ? 'Checking the coach…'
            : !status.configured
              ? 'The AI coach isn’t switched on for this site yet. You can still look up market words here.'
              : status.remaining > 0
                ? `You have ${status.remaining} AI answers left today.`
                : 'You’ve used today’s AI answers. You can still look up market words here.'}
        </p>
        <Label htmlFor={id} className="sr-only">Your question</Label>
        <Textarea id={id} rows={3} minLength={3} maxLength={300} required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about anything you don’t understand" />
        <Button type="submit" disabled={loading || status === null}>{loading ? 'Thinking…' : aiOn ? 'Ask the AI coach' : 'Look it up'}</Button>
      </form>
      <div>
        {answer && <CoachAnswer answer={answer} />}
        {error && <p role="alert">{error}</p>}
        {!answer && !loading && looked !== null && (!aiOn || error) && (
          terms.length > 0 ? (
            <dl className="space-y-3" aria-live="polite">
              {terms.map((t) => (
                <div key={t}><dt className="font-semibold">{GLOSSARY[t][0]}</dt><dd className="text-muted-foreground">{GLOSSARY[t][1]}</dd></div>
              ))}
            </dl>
          ) : (
            <p className="text-muted-foreground" aria-live="polite">No market word in that question matched our list. One of the decks above may cover it.</p>
          )
        )}
        {looked === null && (
          <div>
            <p className="text-muted-foreground">People often ask</p>
            <ul className="mt-1 divide-y border-y">
              {EXAMPLES.map((q) => (
                <li key={q}><button type="button" onClick={() => setQuestion(q)} className="w-full py-3 text-left font-medium underline-offset-4 hover:underline">{q}</button></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
