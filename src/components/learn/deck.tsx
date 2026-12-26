'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { useAccount } from '../account-provider';
import { Flip } from '../flip';
import { ChoiceCard, MovesCard, RecoverCard, SortCard, SpreadCard, ZoomCard } from './activities';
import { GLOSSARY, LESSONS, type Lesson, type LessonCard } from '@/lib/learn';
import { cn } from '@/lib/utils';

const SWIPE = 90;

/** Plays a lesson as a deck: one card at a time, by button, arrow key or swipe. */
export function Deck({ lesson, onMove }: { lesson: Lesson; onMove?: (at: number) => void }) {
  const { account, update } = useAccount();
  const [at, setAt] = useState(0);
  const [direction, setDirection] = useState(1);
  const [finished, setFinished] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const dragged = useRef(false);
  const total = lesson.cards.length;
  const card = lesson.cards[at];
  const isLast = at === total - 1;
  const passed = finished || account.lessonsDone.includes(lesson.id);

  const go = useCallback((step: number) => {
    setDirection(step);
    moved.current = true;
    setAt((i) => Math.min(Math.max(i + step, 0), total - 1));
  }, [total]);

  useEffect(() => {
    onMove?.(at);
    // Moves focus to the new card, so a screen reader reads it and Tab continues from it.
    if (moved.current) cardRef.current?.focus({ preventScroll: true });
  }, [at, onMove]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Fields use the arrows themselves, and so does everything on the "try it" side.
      if ((e.target as Element).closest?.('input, textarea, select, [data-lab]') || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const finish = () => {
    setFinished(true);
    update((a) => (a.lessonsDone.includes(lesson.id) ? a : { ...a, lessonsDone: [...a.lessonsDone, lesson.id] }));
  };

  // Only cards with nothing to press or drag inside can be swiped.
  const swipes = card.kind === 'idea' || card.kind === 'flip';

  return (
    <section aria-label={lesson.title} className="mx-auto max-w-md">
      <div className="flex gap-1" aria-hidden>
        {lesson.cards.map((_, i) => <span key={i} className={cn('h-1 flex-1', i <= at ? 'bg-signal' : 'bg-muted')} />)}
      </div>

      <div className="relative mt-5">
        {/* The rest of the deck gets thinner as you play. */}
        {[2, 1].map((n) => (
          <div key={n} aria-hidden className={cn('absolute inset-0 rounded-lg border border-input bg-card transition-opacity', at + n >= total && 'opacity-0')} style={{ transform: `translate(${n * 5}px, ${n * 6}px)` }} />
        ))}
        <AnimatePresence mode="popLayout" custom={direction} initial={false}>
          <motion.div
            key={at}
            ref={cardRef}
            tabIndex={-1}
            role="group"
            aria-label={`Card ${at + 1} of ${total}`}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: d * 50, rotate: d * 3, opacity: 0 }),
              rest: { x: 0, rotate: 0, opacity: 1 },
              leave: (d: number) => ({ x: d * -260, rotate: d * -12, opacity: 0 }),
            }}
            initial="enter"
            animate="rest"
            exit="leave"
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            drag={swipes ? 'x' : false}
            dragSnapToOrigin
            dragElastic={0.6}
            dragConstraints={{ left: 0, right: 0 }}
            onDragStart={() => { dragged.current = true; }}
            onDragEnd={(_, { offset }) => {
              if (offset.x < -SWIPE && !isLast) go(1);
              else if (offset.x > SWIPE && at > 0) go(-1);
              setTimeout(() => { dragged.current = false; });
            }}
            // Letting go of a swipe must not also turn the card over.
            onClickCapture={(e) => { if (dragged.current) { e.stopPropagation(); e.preventDefault(); } }}
            className={cn('relative min-h-[27rem] outline-none', swipes && 'cursor-grab touch-pan-y active:cursor-grabbing')}
          >
            <Face card={card} onRight={finish} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button type="button" onClick={() => go(-1)} disabled={at === 0} className="flex items-center gap-2 rounded-md py-3 pr-3 font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:invisible">
          <ArrowLeft size={18} aria-hidden /> Back
        </button>
        <span className="text-sm tabular-nums text-muted-foreground">{at + 1} of {total}</span>
        <button type="button" onClick={() => go(1)} disabled={isLast} className="flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:invisible">
          Next <ArrowRight size={18} aria-hidden />
        </button>
      </div>

      <div aria-live="polite">{isLast && passed && <Finished lesson={lesson} />}</div>
    </section>
  );
}

function Face({ card, onRight }: { card: LessonCard; onRight: () => void }) {
  if (card.kind === 'flip') {
    const [name, meaning] = GLOSSARY[card.term];
    return (
      <Flip
        className="h-[27rem]"
        faceClassName="justify-between p-6 sm:p-8"
        front={<><span className="font-headline text-3xl font-bold sm:text-4xl">{name}</span><span className="text-muted-foreground">Say what you think it means, then turn it over.</span></>}
        back={<><span className="text-2xl font-medium leading-snug">{meaning}</span><span className="font-headline font-bold">{name}</span></>}
      />
    );
  }
  return (
    <div className="min-h-[27rem] rounded-lg border border-input bg-card p-6 sm:p-8">
      {card.kind === 'idea' && (
        <div className="flex min-h-[22rem] flex-col justify-between gap-8">
          <h2 className="font-headline text-3xl font-bold leading-[1.1] sm:text-4xl sm:leading-[1.05]">{card.title}</h2>
          <p className="text-xl leading-relaxed">{card.text}</p>
        </div>
      )}
      {card.kind === 'choice' && <ChoiceCard card={card} onRight={onRight} />}
      {card.kind === 'moves' && <MovesCard />}
      {card.kind === 'zoom' && <ZoomCard />}
      {card.kind === 'spread' && <SpreadCard />}
      {card.kind === 'recover' && <RecoverCard />}
      {card.kind === 'sort' && <SortCard card={card} />}
    </div>
  );
}

function Finished({ lesson }: { lesson: Lesson }) {
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  return (
    <div className="mt-6 border-t-2 border-signal pt-4">
      <p className="font-headline text-xl font-bold">Deck finished</p>
      <p className="mt-1 text-muted-foreground">You can now {lesson.promise.charAt(0).toLowerCase() + lesson.promise.slice(1)}</p>
      <Link href={next ? `/learn/${next.id}` : '/learn'} className="mt-4 inline-block rounded-md border border-input px-4 py-2.5 font-semibold transition-colors hover:bg-muted">{next ? `Next: ${next.title}` : 'All decks'}</Link>
    </div>
  );
}
