'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { useAccount } from '../account-provider';
import { Rosette } from '../icons';
import { ChoiceCard, MovesCard, RecoverCard, SortCard, SpreadCard, ZoomCard } from './activities';
import { FlipCard } from './flip-card';
import { GLOSSARY, LESSONS, type Lesson, type LessonCard } from '@/lib/learn';
import { cn } from '@/lib/utils';

export const petalsOf = (lesson: Lesson) => 8 + LESSONS.indexOf(lesson) * 3;

const SWIPE = 90;

/** Plays a lesson as a deck: one card at a time, by button, arrow key or swipe. */
export function Deck({ lesson }: { lesson: Lesson }) {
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

  // Moves focus to the new card, so a screen reader reads it and Tab continues from it.
  useEffect(() => {
    if (moved.current) cardRef.current?.focus({ preventScroll: true });
  }, [at]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.metaKey || e.ctrlKey) return;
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
    <section aria-label={lesson.title} className="overflow-hidden rounded-lg bg-felt px-4 py-6 text-felt-foreground sm:px-8 sm:py-10">
      <div className="mx-auto max-w-md">
        <div className="flex gap-1.5" aria-hidden>
          {lesson.cards.map((_, i) => (
            <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-sm bg-felt-line">
              <motion.span initial={false} animate={{ width: i <= at ? '100%' : '0%' }} className="block h-full bg-marigold" />
            </span>
          ))}
        </div>

        <div className="relative mt-8">
          {/* The rest of the deck gets thinner as you play. */}
          {[2, 1].map((n) => (
            <motion.div
              key={n}
              aria-hidden
              initial={false}
              animate={{ opacity: at + n < total ? 1 : 0, rotate: n * 2.5, y: n * 5 }}
              className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-lg border-4 border-felt-foreground bg-primary text-felt-muted"
            >
              <Rosette petals={petalsOf(lesson)} className="w-1/2" />
            </motion.div>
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
                enter: (d: number) => ({ x: d * 60, rotate: d * 4, opacity: 0 }),
                rest: { x: 0, rotate: 0, opacity: 1 },
                leave: (d: number) => ({ x: d * -280, rotate: d * -14, opacity: 0 }),
              }}
              initial="enter"
              animate="rest"
              exit="leave"
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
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
              className={cn('relative min-h-[27rem] outline-none', swipes && 'cursor-grab active:cursor-grabbing')}
            >
              <Face card={card} onRight={finish} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-8 flex items-center justify-between gap-3">
          <button type="button" onClick={() => go(-1)} disabled={at === 0} className="flex items-center gap-2 rounded-md px-3 py-3 font-medium text-felt-muted hover:text-felt-foreground disabled:invisible">
            <ArrowLeft size={18} aria-hidden /> Back
          </button>
          <span className="text-sm tabular-nums text-felt-muted">{at + 1} of {total}</span>
          <button type="button" onClick={() => go(1)} disabled={isLast} className="flex items-center gap-2 rounded-md bg-marigold px-5 py-3 font-semibold text-foreground transition-colors hover:bg-felt-foreground disabled:invisible">
            Next <ArrowRight size={18} aria-hidden />
          </button>
        </div>

        <div aria-live="polite">{isLast && passed && <Finished lesson={lesson} />}</div>
      </div>
    </section>
  );
}

function Face({ card, onRight }: { card: LessonCard; onRight: () => void }) {
  if (card.kind === 'flip') {
    const [name, meaning] = GLOSSARY[card.term];
    return <FlipCard front={name} back={meaning} large className="h-[27rem]" />;
  }
  return (
    <div className="min-h-[27rem] rounded-lg border bg-card p-5 text-card-foreground sm:p-7">
      {card.kind === 'idea' && (
        <div className="flex min-h-[23rem] flex-col justify-center gap-5">
          <h2 className="text-balance font-headline text-4xl font-bold leading-[1.05]">{card.title}</h2>
          <p className="text-xl leading-relaxed text-muted-foreground">{card.text}</p>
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
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-6 rounded-lg border-2 border-marigold p-5">
      <p className="font-headline text-xl font-bold">Deck finished</p>
      <p className="mt-1 text-felt-muted">You can now: {lesson.promise.charAt(0).toLowerCase() + lesson.promise.slice(1)}</p>
      <p className="mt-4"><span className="font-semibold">Try it:</span> {lesson.tryIt.text}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href={lesson.tryIt.href} className="rounded-md bg-marigold px-4 py-2.5 font-semibold text-foreground hover:bg-felt-foreground">{lesson.tryIt.label}</Link>
        <Link href={next ? `/learn/${next.id}` : '/learn'} className="rounded-md border border-felt-muted px-4 py-2.5 font-medium hover:bg-felt-line">{next ? 'Next deck' : 'All decks'}</Link>
      </div>
    </motion.div>
  );
}
