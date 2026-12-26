'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Bell, CardsThree, ChartLine, ChatCircleText, ClockCounterClockwise, DotsThree, HandCoins, Info, Question, Wallet } from '@phosphor-icons/react';
import { Logo } from './icons';
import { TourProvider, useTour } from './tour';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from './ui/sheet';
import { cn } from '@/lib/utils';

const MAIN = [
  { href: '/', label: 'Practice', icon: HandCoins },
  { href: '/learn', label: 'Learn', icon: CardsThree },
  { href: '/replay', label: 'Replay', icon: ClockCounterClockwise },
  { href: '/portfolio', label: 'Portfolio', icon: Wallet },
];
const MORE = [
  { href: '/coach', label: 'Coach', icon: ChatCircleText },
  { href: '/charts', label: 'Charts', icon: ChartLine },
  { href: '/alerts', label: 'Alerts', icon: Bell },
  { href: '/about', label: 'How it works', icon: Info },
];

const isCurrent = (path: string, href: string) => (href === '/' ? path === '/' : path.startsWith(href));

export const AppShell = ({ children }: { children: React.ReactNode }) => (
  <TourProvider>
    <Shell>{children}</Shell>
  </TourProvider>
);

function Shell({ children }: { children: React.ReactNode }) {
  const tour = useTour();
  const path = usePathname();
  const [more, setMore] = useState(false);

  return (
    <div className="flex min-h-svh flex-col">
      <a href="#content" className="sr-only z-50 rounded-md bg-card px-4 py-2 focus:not-sr-only focus:absolute focus:left-4 focus:top-3">
        Skip to content
      </a>
      <header className="bg-felt text-felt-foreground">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-headline text-xl font-bold">
            <Logo className="h-8 w-8" />
            StockWise
          </Link>
          <nav aria-label="Main" className="ml-auto hidden h-full lg:flex">
            {[...MAIN, ...MORE].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                data-tour={label.toLowerCase()}
                aria-current={isCurrent(path, href) ? 'page' : undefined}
                className={cn(
                  'flex h-full items-center border-b-4 border-t-4 border-transparent px-3 text-sm font-medium text-felt-muted transition-colors hover:text-felt-foreground',
                  isCurrent(path, href) && 'border-b-marigold text-felt-foreground',
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
          <button type="button" data-tour="help" onClick={tour.start} className="flex shrink-0 items-center gap-1.5 rounded-md border border-felt-muted px-3 py-2 text-sm font-medium hover:bg-felt-line">
            <Question size={18} weight="bold" aria-hidden /> Tour
          </button>
        </div>
      </header>

      <main id="content" className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="mb-16 border-t lg:mb-0">
        <p className="mx-auto max-w-6xl px-4 py-5 text-sm text-muted-foreground sm:px-6">
          Practice money only, and prices can be delayed. StockWise is for learning and is not financial advice.{' '}
          <Link href="/about" className="text-foreground underline underline-offset-4">How it works</Link>
        </p>
      </footer>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 bg-felt pb-[env(safe-area-inset-bottom)] text-felt-muted lg:hidden">
        {MAIN.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} data-tour={label.toLowerCase()} aria-current={isCurrent(path, href) ? 'page' : undefined} className={cn(TAB, isCurrent(path, href) && TAB_ON)}>
            <Icon size={22} weight={isCurrent(path, href) ? 'fill' : 'regular'} aria-hidden />
            {label}
          </Link>
        ))}
        <Sheet open={more} onOpenChange={setMore}>
          <SheetTrigger className={cn(TAB, MORE.some((m) => isCurrent(path, m.href)) && TAB_ON)}>
            <DotsThree size={22} weight="bold" aria-hidden />
            More
          </SheetTrigger>
          <SheetContent side="bottom" className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <SheetTitle className="font-headline">More</SheetTitle>
            <SheetDescription className="sr-only">Other pages in StockWise</SheetDescription>
            <ul className="mt-3">
              {MORE.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} onClick={() => setMore(false)} className="flex items-center gap-3 rounded-md px-2 py-3 hover:bg-muted">
                    <Icon size={22} aria-hidden /> {label}
                  </Link>
                </li>
              ))}
            </ul>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  );
}

const TAB = 'flex flex-col items-center gap-0.5 border-t-4 border-transparent pb-2 pt-1.5 text-xs font-medium';
const TAB_ON = 'border-t-marigold text-felt-foreground';

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-balance font-headline text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-lg text-muted-foreground">{children}</p>}
    </div>
  );
}
