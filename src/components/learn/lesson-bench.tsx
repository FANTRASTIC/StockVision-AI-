'use client';

import { useRef, useState } from 'react';
import { Deck } from './deck';
import { Lab } from './labs';
import type { Lesson } from '@/lib/learn';
import { cn } from '@/lib/utils';
import { chip } from '../ui/chip';

const SIDES = { card: 'Learn it', lab: 'Try it' } as const;
type Side = keyof typeof SIDES;

/**
 * The lesson and the real thing side by side. A phone shows one at a time. Both stay in
 * place behind the switch, so neither the card nor what you set up gets lost.
 */
export function LessonBench({ lesson }: { lesson: Lesson }) {
  const [at, setAt] = useState(0);
  const [side, setSide] = useState<Side>('card');
  const top = useRef<HTMLDivElement>(null);
  // Each side starts at its beginning, not behind the switch that stays on screen.
  const show = (s: Side) => {
    setSide(s);
    if ((top.current?.getBoundingClientRect().top ?? 0) < 0) top.current?.scrollIntoView();
  };

  return (
    <>
      <div ref={top} className="scroll-mt-2" />
      <div role="group" aria-label="Show" className="sticky top-2 z-30 mb-4 grid grid-cols-2 gap-1 rounded-full border bg-card p-1 lg:hidden">
        {(Object.keys(SIDES) as Side[]).map((s) => (
          <button key={s} type="button" aria-pressed={s === side} onClick={() => show(s)} className={chip(s === side, 'py-2.5 text-base')}>{SIDES[s]}</button>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] lg:gap-14">
        <div className={cn('min-w-0 lg:block', side !== 'card' && 'hidden')}>
          <div className="lg:[@media(min-height:800px)]:sticky lg:[@media(min-height:800px)]:top-8"><Deck lesson={lesson} onMove={setAt} /></div>
          <div className="mt-6 border-t pt-4 lg:hidden">
            <p className="text-muted-foreground">{lesson.cards[at].now}</p>
            <button type="button" onClick={() => show('lab')} className="mt-3 rounded-full bg-secondary px-5 py-2.5 font-semibold">Try it now</button>
          </div>
        </div>
        <div className={cn('min-w-0 rounded-lg border bg-card p-5 sm:p-8 lg:block', side !== 'lab' && 'hidden')}>
          <Lab lesson={lesson} at={at} />
        </div>
      </div>
    </>
  );
}
