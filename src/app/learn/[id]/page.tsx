import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { LessonBench } from '@/components/learn/lesson-bench';
import { getLesson, LESSONS } from '@/lib/learn';

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => LESSONS.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson((await params).id);
  return { title: lesson && `${lesson.title} | StockWise AI` };
}

export default async function LessonPage({ params }: Props) {
  const lesson = getLesson((await params).id);
  if (!lesson) notFound();
  return (
    <>
      <div className="py-6">
        <Link href="/learn" className="inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft size={18} aria-hidden /> All decks</Link>
        <h1 className="mt-2 font-headline text-2xl font-bold sm:text-3xl">{lesson.title}</h1>
      </div>
      <LessonBench key={lesson.id} lesson={lesson} />
    </>
  );
}
