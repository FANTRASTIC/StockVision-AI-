'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { useAccount } from '@/components/account-provider';
import { PageTitle } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { GLOSSARY, LESSONS, type Lesson } from '@/lib/learn';
import { cn } from '@/lib/utils';

export default function LearnPage() {
  const { account, ready } = useAccount();
  const done = LESSONS.filter((l) => account.lessonsDone.includes(l.id)).length;
  const next = LESSONS.find((l) => !account.lessonsDone.includes(l.id))?.id;
  // Opens the next unfinished lesson until the reader picks one.
  const [picked, setPicked] = useState<string | null>(null);
  const open = picked ?? next ?? '';

  return (
    <>
      <PageTitle title="Learn the basics">
        {LESSONS.length} short lessons in plain words, each with something to try. You’ve finished {ready ? done : '…'} of {LESSONS.length}.
      </PageTitle>
      <ol className="space-y-3">
        {LESSONS.map((lesson, i) => (
          <LessonItem
            key={lesson.id}
            number={i + 1}
            lesson={lesson}
            finished={account.lessonsDone.includes(lesson.id)}
            open={ready && open === lesson.id}
            onToggle={() => setPicked(open === lesson.id ? 'none' : lesson.id)}
            onStay={() => setPicked(lesson.id)}
          />
        ))}
      </ol>
      <section aria-labelledby="words" className="space-y-4 pt-4">
        <h2 id="words" className="font-headline text-xl font-semibold">Market words, in plain English</h2>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {Object.values(GLOSSARY).map(([name, meaning]) => (
            <div key={name} className="text-sm">
              <dt className="font-medium">{name}</dt>
              <dd className="text-muted-foreground">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

function LessonItem({ number, lesson, finished, open, onToggle, onStay }: {
  number: number;
  lesson: Lesson;
  finished: boolean;
  open: boolean;
  onToggle: () => void;
  onStay: () => void;
}) {
  const { update } = useAccount();
  const [choice, setChoice] = useState<number | null>(null);
  const { quiz } = lesson;
  const right = choice === quiz.answer;

  const answer = (i: number) => {
    setChoice(i);
    onStay(); // Finishing a lesson must not jump to the next one before the answer is read.
    if (i === quiz.answer) {
      update((a) => (a.lessonsDone.includes(lesson.id) ? a : { ...a, lessonsDone: [...a.lessonsDone, lesson.id] }));
    }
  };

  return (
    <li className="rounded-lg border">
      <h2>
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full items-center gap-4 rounded-lg p-4 text-left hover:bg-muted/50">
          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm', finished && 'border-primary bg-primary text-primary-foreground')}>
            {finished ? <Check className="h-4 w-4" aria-label="Finished" /> : number}
          </span>
          <span className="flex-1 font-medium">{lesson.title}</span>
          <span className="text-sm text-muted-foreground">{lesson.minutes} min</span>
        </button>
      </h2>
      {open && (
        <div className="max-w-2xl space-y-4 px-4 pb-5 sm:pl-16">
          {lesson.body.map((p) => <p key={p} className="leading-relaxed text-muted-foreground">{p}</p>)}
          <fieldset className="space-y-2 pt-2">
            <legend className="mb-2 font-medium">{quiz.question}</legend>
            {quiz.options.map((option, i) => (
              <button
                key={option}
                type="button"
                aria-pressed={choice === i}
                onClick={() => answer(i)}
                className={cn(
                  'block w-full rounded-md border px-4 py-2.5 text-left text-sm hover:bg-muted',
                  choice === i && (right ? 'border-up' : 'border-down'),
                )}
              >
                {option}
              </button>
            ))}
          </fieldset>
          <p aria-live="polite" className="text-sm">
            {choice !== null && (right ? <><span className="font-medium text-up">Right.</span> {quiz.why}</> : <><span className="font-medium text-down">Not quite.</span> Read it once more and try again.</>)}
          </p>
          <div className="space-y-2 border-t pt-4 text-sm">
            <p><span className="font-medium">Try it:</span> {lesson.tryIt.text}</p>
            <Button asChild size="sm" variant="outline"><Link href={lesson.tryIt.href}>{lesson.tryIt.label}</Link></Button>
          </div>
        </div>
      )}
    </li>
  );
}
