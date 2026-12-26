'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { useAccount } from '@/components/account-provider';
import { PageTitle } from '@/components/app-shell';
import { Rosette } from '@/components/icons';
import { petalsOf } from '@/components/learn/deck';
import { FlipCard } from '@/components/learn/flip-card';
import { GLOSSARY, LESSONS } from '@/lib/learn';
import { cn } from '@/lib/utils';

export default function LearnPage() {
  const { account, ready } = useAccount();
  const isDone = (id: string) => ready && account.lessonsDone.includes(id);
  const done = LESSONS.filter((l) => isDone(l.id)).length;
  const next = LESSONS.find((l) => !isDone(l.id));

  return (
    <>
      <PageTitle title="Learn by playing">Seven small decks. Turn cards, make guesses, and break a few pretend portfolios.</PageTitle>
      <section aria-label="Decks" className="rounded-lg bg-felt p-4 text-felt-foreground sm:p-8">
        <p className="mb-5 text-felt-muted">{done === LESSONS.length ? 'You finished every deck.' : `${done} of ${LESSONS.length} decks finished`}</p>
        <ol className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {LESSONS.map((lesson, i) => {
            const finished = isDone(lesson.id);
            const isNext = ready && lesson === next;
            return (
              <motion.li key={lesson.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Link href={`/learn/${lesson.id}`} className="group flex items-center gap-4 rounded-lg sm:block">
                  <span className="relative block h-32 w-24 shrink-0 sm:h-52 sm:w-full">
                    <span aria-hidden className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-lg border border-felt-muted bg-felt-line" />
                    <span className={cn('absolute inset-0 flex items-center justify-center overflow-hidden rounded-lg border-4 transition-colors', finished ? 'border-felt-foreground bg-felt-foreground text-primary' : 'border-felt-foreground bg-primary text-felt-muted group-hover:text-felt-foreground')}>
                      <Rosette petals={petalsOf(lesson)} className="w-3/4 max-w-32" />
                      <span className="absolute left-2 top-1 font-headline text-lg font-bold sm:left-3 sm:top-2 sm:text-2xl">{i + 1}</span>
                    </span>
                  </span>
                  <span className="block sm:mt-4">
                    {(isNext || finished) && (
                      <span className={cn('mb-1.5 inline-block rounded-sm px-2 py-0.5 text-xs font-semibold', isNext ? 'bg-marigold text-foreground' : 'border border-felt-muted')}>{isNext ? (done ? 'Up next' : 'Start here') : 'Finished'}</span>
                    )}
                    <span className="block font-headline text-lg font-bold leading-snug group-hover:underline">{lesson.title}</span>
                    <span className="mt-1 block text-sm text-felt-muted">{lesson.cards.length} cards. {lesson.promise}</span>
                  </span>
                </Link>
              </motion.li>
            );
          })}
        </ol>
      </section>
      <section aria-labelledby="words" className="space-y-4">
        <div>
          <h2 id="words" className="font-headline text-2xl font-bold">Market words</h2>
          <p className="text-muted-foreground">Guess what each one means, then turn it over.</p>
        </div>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Object.values(GLOSSARY).map(([name, meaning]) => (
            <li key={name}><FlipCard front={name} back={meaning} className="h-52 md:h-44" /></li>
          ))}
        </ul>
      </section>
    </>
  );
}
