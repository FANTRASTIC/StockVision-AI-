'use client';

import { useState } from 'react';
import { Deck } from './deck';
import { Lab } from './labs';
import type { Lesson } from '@/lib/learn';
import { cn } from '@/lib/utils';

const SIDES = { card: 'Learn it', lab: 'Try it' } as const;
type Side = keyof typeof SIDES;

/**
 * The lesson and the real thing side by side. A phone shows one at a time. Both stay in
 * place behind the switch, so neither the card nor what you set up gets lost.
 */
export function LessonBench({ lesson }: { lesson: Lesson }) {
  const [at, setAt] = useState(0);
  const [side, setSide] = useState<Side>('card');

  return (
    <>
      <div role="group" aria-label="Show" className="sticky top-0 z-30 -mx-4 mb-6 grid grid-cols-2 border-b bg-background px-4 lg:hidden">
        {(Object.keys(SIDES) as Side[]).map((s) => (
          <button key={s} type="button" aria-pressed={s === side} onClick={() => setSide(s)} className={cn('-mb-px border-b-2 py-3 font-semibold', s === side ? 'border-signal' : 'border-transparent text-muted-foreground')}>{SIDES[s]}</button>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 lg:border-y">
        <div className={cn('min-w-0 lg:block lg:py-8 lg:pr-8', side !== 'card' && 'hidden')}>
          <div className="lg:[@media(min-height:800px)]:sticky lg:[@media(min-height:800px)]:top-8"><Deck lesson={lesson} onMove={setAt} /></div>
          <div className="mt-6 border-t pt-4 lg:hidden">
            <p className="text-muted-foreground">{lesson.cards[at].now}</p>
            <button type="button" onClick={() => { setSide('lab'); window.scrollTo({ top: 0 }); }} className="mt-3 rounded-md border border-input px-4 py-2.5 font-semibold">Try it now</button>
          </div>
        </div>
        <div className={cn('min-w-0 lg:block lg:border-l lg:py-8 lg:pl-8', side !== 'lab' && 'hidden')}>
          <Lab lesson={lesson} at={at} />
        </div>
      </div>
    </>
  );
}
