'use client';

import Link from 'next/link';
import { useAccount } from '@/components/account-provider';
import { PageTitle } from '@/components/app-shell';
import { AskCoach } from '@/components/ask-coach';
import { Flip } from '@/components/flip';
import { LessonArt } from '@/components/learn/lesson-art';
import { Deal } from '@/components/motion';
import { GLOSSARY, LESSONS } from '@/lib/learn';
import { cn } from '@/lib/utils';

export default function LearnPage() {
  const { account, ready } = useAccount();
  const isDone = (id: string) => ready && account.lessonsDone.includes(id);
  const done = LESSONS.filter((l) => isDone(l.id)).length;
  const next = LESSONS.find((l) => !isDone(l.id));

  return (
    <>
      <PageTitle title="Learn it, then try it">Seven small decks. Each one has a card on one side and real prices on the other, so you can use an idea the moment you meet it.</PageTitle>

      <section aria-label="Decks">
        <p className="mb-4 text-muted-foreground">{done === LESSONS.length ? 'You finished every deck.' : `${done} of ${LESSONS.length} decks finished`}</p>
        <ol className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {LESSONS.map((lesson, i) => {
            const finished = isDone(lesson.id);
            const isNext = ready && lesson === next;
            return (
              <li key={lesson.id}>
                <Link href={`/learn/${lesson.id}`} className="group block rounded-lg">
                  <Deal delay={i * 0.06}>
                    {/* A finished card lies face up, in the opposite theme. */}
                    <span className={cn('flex aspect-[5/7] flex-col rounded-lg border bg-card p-3 text-foreground transition-colors', finished && 'inverse', isNext ? 'border-signal' : 'border-input group-hover:border-foreground')}>
                      <span className="flex items-baseline justify-between">
                        <span className="font-headline text-2xl font-bold">{i + 1}</span>
                        <span className={cn('text-sm', isNext ? 'font-semibold text-signal' : 'text-muted-foreground')}>{isNext ? (done ? 'Up next' : 'Start here') : finished ? 'Finished' : `${lesson.cards.length} cards`}</span>
                      </span>
                      <LessonArt id={lesson.id} className="m-auto w-full max-w-36 p-2" />
                    </span>
                  </Deal>
                  <span className="mt-3 block font-semibold leading-snug underline-offset-4 group-hover:underline">{lesson.title}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{lesson.promise}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="ask" aria-labelledby="ask-title" className="mt-14 scroll-mt-4 border-t pt-8">
        <h2 id="ask-title" className="mb-4 font-headline text-2xl font-bold">Ask a question</h2>
        <AskCoach />
      </section>

      <section aria-labelledby="words" className="mt-14 border-t pt-8">
        <h2 id="words" className="font-headline text-2xl font-bold">Market words</h2>
        <p className="mt-1 text-muted-foreground">Guess what each one means, then turn it over.</p>
        <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
          {Object.values(GLOSSARY).map(([name, meaning]) => (
            <li key={name}>
              <Flip
                className="h-48 lg:h-44"
                faceClassName="justify-between p-3 sm:p-4"
                front={<span className="stretch-tight font-headline text-xl font-bold">{name}</span>}
                back={<><span className="text-sm leading-snug sm:text-base sm:leading-snug">{meaning}</span><span className="text-sm font-semibold">{name}</span></>}
              />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
