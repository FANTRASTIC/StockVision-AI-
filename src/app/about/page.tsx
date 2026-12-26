import type { Metadata } from 'next';
import { PageTitle } from '@/components/app-shell';

export const metadata: Metadata = { title: 'How it works | StockWise AI' };

const FACTS: [string, string[]][] = [
  ['Where prices come from', [
    'They come from the feed behind Yahoo Finance’s charts. They can be delayed, and each price shows when it is from.',
    'The feed is unofficial. When it doesn’t answer, StockWise says there is no price and doesn’t let you trade on a guess.',
  ]],
  ['How trade feedback is made', [
    'The points you see after a trade are worked out from real prices and a few common rules of thumb, like keeping one stock under a quarter of your money. No AI is involved, and nothing is predicted.',
  ]],
  ['What the AI does', [
    'It answers beginner questions and comments on your reason for a trade, when you ask it to. It gets your question, or that trade’s details with your reason and the feedback points. The text goes to Google’s Gemini, so don’t type anything private.',
    'It is told never to predict a price or tell you what to buy. It can still be wrong.',
  ]],
  ['What StockWise keeps', [
    'Your practice portfolio, reasons, alerts and finished decks are saved in this browser, not on a server. Clearing your browser’s data removes them. “Start over” on the Portfolio page resets your portfolio.',
    'One cookie counts your AI questions for the day. There is no sign-in.',
  ]],
  ['What it is not', [
    'StockWise is for learning. It isn’t a broker, it never handles real money, and nothing here is financial advice.',
  ]],
];

export default function AboutPage() {
  return (
    <>
      <PageTitle title="How StockWise works">What is real, what is worked out, and what is kept.</PageTitle>
      <dl className="max-w-4xl divide-y text-lg border-y">
        {FACTS.map(([title, paragraphs]) => (
          <div key={title} className="grid gap-2 py-6 sm:grid-cols-[18rem_1fr] sm:gap-8">
            <dt className="font-headline text-xl font-bold">{title}</dt>
            <dd className="space-y-3">{paragraphs.map((p) => <p key={p}>{p}</p>)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
