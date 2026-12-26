'use client';

import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { recoveryNeeded, type LessonCard } from '@/lib/learn';
import { cn, money } from '@/lib/utils';

type Of<K extends LessonCard['kind']> = Extract<LessonCard, { kind: K }>;

const Heading = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-balance font-headline text-2xl font-bold leading-tight">{children}</h2>
);

const Verdict = ({ right, children }: { right: boolean; children: React.ReactNode }) => (
  <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-sm">
    <span className={cn('font-semibold', right ? 'text-up' : 'text-down')}>{right ? 'Right.' : 'Not quite.'}</span> {children}
  </motion.p>
);

const optionStyle = 'w-full rounded-md border border-input px-4 py-3 text-left font-medium transition-colors hover:bg-muted';

export function ChoiceCard({ card, onRight }: { card: Of<'choice'>; onRight: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked === card.answer;
  return (
    <div className="flex h-full flex-col gap-4">
      <Heading>{card.question}</Heading>
      <div className="space-y-2">
        {card.options.map((option, i) => (
          <motion.button
            key={option}
            type="button"
            aria-pressed={picked === i}
            // A wrong pick shakes its head.
            animate={picked === i && !right ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
            onClick={() => {
              setPicked(i);
              if (i === card.answer) onRight();
            }}
            className={cn(optionStyle, picked === i && (right ? 'border-up bg-up/10' : 'border-down bg-down/10'))}
          >
            {option}
          </motion.button>
        ))}
      </div>
      <div aria-live="polite">
        {picked !== null && <Verdict key={picked} right={right}>{right ? card.why : 'Have another go.'}</Verdict>}
      </div>
    </div>
  );
}

const MOVES = [
  { name: 'Company A', from: 400, to: 404 },
  { name: 'Company B', from: 20, to: 22 },
];

export function MovesCard() {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="flex h-full flex-col gap-4">
      <Heading>Which one had the bigger move?</Heading>
      <div className="space-y-3">
        {MOVES.map((m, i) => {
          const change = m.to / m.from - 1;
          return (
            <button key={m.name} type="button" aria-pressed={picked === i} onClick={() => setPicked(i)} className={cn(optionStyle, picked === i && 'border-foreground')}>
              <span className="flex justify-between gap-3"><span>{m.name}</span><span className="tabular-nums">{money(m.from)} to {money(m.to)}</span></span>
              <span className="mt-2 block h-4 rounded-sm bg-muted">
                {picked !== null && (
                  <motion.span initial={{ width: 0 }} animate={{ width: `${change * 1000}%` }} transition={{ duration: 0.7 }} className="block h-full rounded-sm bg-primary" />
                )}
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">{picked === null ? `Up ${money(m.to - m.from)}` : `Up ${Math.round(change * 100)}%`}</span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {picked !== null && <Verdict key={picked} right={picked === 1}>B rose 10% and A rose 1%, although A added more dollars. Percentages let you compare.</Verdict>}
      </div>
    </div>
  );
}

// One made-up company. Every view ends at today's price of $84.
const VIEWS = {
  Today: { prices: [85.6, 85.4, 85.9, 85.1, 84.6, 84.8, 84], says: 'Down 2% today.' },
  'This year': { prices: [66, 68, 72, 70, 76, 79, 84], says: 'Up 27% this year.' },
  '5 years': { prices: [100, 118, 130, 104, 71, 66, 84], says: 'Down 16% over five years.' },
};
type View = keyof typeof VIEWS;

const path = (prices: number[]) => {
  const min = Math.min(...prices);
  const span = Math.max(...prices) - min;
  return prices.map((p, i) => `${i ? 'L' : 'M'}${i * 50} ${(100 - ((p - min) / span) * 90).toFixed(1)}`).join(' ');
};

export function ZoomCard() {
  const [view, setView] = useState<View>('Today');
  return (
    <div className="flex h-full flex-col gap-4">
      <Heading>Same company, three stories</Heading>
      <svg viewBox="-5 0 310 110" className="w-full" role="img" aria-label={`Example chart. ${VIEWS[view].says}`}>
        <motion.path initial={false} animate={{ d: path(VIEWS[view].prices) }} transition={{ duration: 0.5 }} fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(VIEWS) as View[]).map((v) => (
          <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)} className={cn('rounded-md border px-2 py-2.5 text-sm font-medium', v === view ? 'border-primary bg-primary text-primary-foreground' : 'border-input hover:bg-muted')}>{v}</button>
        ))}
      </div>
      <p aria-live="polite" className="font-semibold">{VIEWS[view].says}</p>
      <p className="text-sm text-muted-foreground">All three are true. Look at more than one before you decide. This company is made up.</p>
    </div>
  );
}

const COMPANIES = ['Chip maker', 'Bank', 'Food company', 'Airline'];
const POT = 1000;
const FALL = 0.6;

export function SpreadCard() {
  const [picked, setPicked] = useState<string[]>(['Chip maker']);
  const [bad, setBad] = useState(false);
  const each = POT / picked.length;
  const loss = each * FALL;

  const toggle = (name: string) => {
    setBad(false);
    setPicked((p) => (p.includes(name) ? (p.length > 1 ? p.filter((x) => x !== name) : p) : COMPANIES.filter((c) => c === name || p.includes(c))));
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <Heading>Split $1,000 between companies</Heading>
      <div className="grid grid-cols-2 gap-2">
        {COMPANIES.map((name) => {
          const on = picked.includes(name);
          const hit = bad && name === picked[0];
          return (
            <button key={name} type="button" aria-pressed={on} onClick={() => toggle(name)} className={cn('relative h-20 overflow-hidden rounded-md border p-2.5 text-left', on ? 'border-primary' : 'border-input hover:bg-muted')}>
              <motion.span
                aria-hidden
                initial={false}
                animate={{ height: on ? `${(each / POT) * (hit ? 1 - FALL : 1) * 100}%` : '0%' }}
                transition={{ duration: 0.45 }}
                className={cn('absolute inset-x-0 bottom-0', hit ? 'bg-down/30' : 'bg-primary/20')}
              />
              <span className="relative block text-sm font-semibold">{name}</span>
              <span className="relative block text-sm tabular-nums">{on ? money(hit ? each - loss : each) : 'Nothing'}</span>
            </button>
          );
        })}
      </div>
      <button type="button" onClick={() => setBad(true)} disabled={bad} className="rounded-md bg-primary px-4 py-2.5 font-medium text-primary-foreground disabled:opacity-60">
        Bad news: the {picked[0].toLowerCase()} falls 60%
      </button>
      <div aria-live="polite" className="min-h-[3.75rem] text-sm">
        <AnimatePresence mode="wait">
          {bad && (
            <motion.p key={picked.length} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              You lost <span className="font-semibold text-down">{money(loss)}</span> of $1,000.{' '}
              {picked.length === 1 ? 'Add more companies and try the same bad news again.' : `With everything in one company, it would have been ${money(POT * FALL)}.`}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function RecoverCard() {
  const id = useId();
  const [loss, setLoss] = useState(20);
  const gain = recoveryNeeded(loss / 100);
  const left = 100 - loss;
  return (
    <div className="flex h-full flex-col gap-4">
      <Heading>How far is the way back?</Heading>
      <div className="flex h-32 items-end gap-4" aria-hidden>
        {[{ label: 'Before', value: 100, color: 'bg-primary' }, { label: 'After', value: left, color: 'bg-down' }].map((b) => (
          <div key={b.label} className="flex h-full flex-1 flex-col justify-end text-center text-sm">
            <span className="tabular-nums">${b.value}</span>
            <div className={cn('rounded-t-sm', b.color)} style={{ height: `${b.value * 0.75}%` }} />
            <span className="mt-1 text-muted-foreground">{b.label}</span>
          </div>
        ))}
      </div>
      <div>
        <label htmlFor={id} className="font-medium">The stock falls {loss}%</label>
        <input id={id} type="range" min={5} max={90} step={5} value={loss} onChange={(e) => setLoss(Number(e.target.value))} className="mt-2 h-8 w-full accent-[hsl(var(--primary))]" />
      </div>
      <p aria-live="polite">
        To get back to $100, it must rise <span className="font-headline text-2xl font-bold tabular-nums">{Math.round(gain * 100)}%</span>.
      </p>
      <p className="text-sm text-muted-foreground">Drag to 50% and beyond. The deeper the fall, the steeper the climb.</p>
    </div>
  );
}

export function SortCard({ card }: { card: Of<'sort'> }) {
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const reason = card.reasons[at];

  if (!reason) {
    return (
      <div className="flex h-full flex-col justify-center gap-4">
        <Heading>You sorted {score} of {card.reasons.length} correctly</Heading>
        <p>A good reason names something you can look up in a few months.</p>
        <button type="button" onClick={() => { setAt(0); setScore(0); }} className={optionStyle}>Sort them again</button>
      </div>
    );
  }

  const answer = (checkable: boolean) => {
    setSaid(checkable);
    if (checkable === reason.checkable) setScore(score + 1);
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <Heading>Could you check this reason later?</Heading>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p key={at} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.2 }} className="flex min-h-28 items-center rounded-md bg-muted p-4 text-lg font-medium">
          “{reason.text}”
        </motion.p>
      </AnimatePresence>
      {said === null ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => answer(true)} className={cn(optionStyle, 'text-center')}>I can check it</button>
          <button type="button" onClick={() => answer(false)} className={cn(optionStyle, 'text-center')}>I can’t</button>
        </div>
      ) : (
        <button type="button" autoFocus onClick={() => { setAt(at + 1); setSaid(null); }} className="rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground">
          {at + 1 < card.reasons.length ? 'Next reason' : 'See how you did'}
        </button>
      )}
      <div aria-live="polite">{said !== null && <Verdict right={said === reason.checkable}>{reason.why}</Verdict>}</div>
    </div>
  );
}
