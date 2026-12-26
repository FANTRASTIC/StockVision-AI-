import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { PageTitle } from '@/components/app-shell';
import { Deck } from '@/components/learn/deck';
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
      <div className="space-y-3">
        <Link href="/learn" className="inline-flex items-center gap-2 font-medium hover:underline"><ArrowLeft size={18} aria-hidden /> All decks</Link>
        <PageTitle title={lesson.title} />
      </div>
      <Deck key={lesson.id} lesson={lesson} />
    </>
  );
}
