'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CardsThree, ChartLineUp, ClockCounterClockwise, Question, Wallet } from '@phosphor-icons/react';
import { Logo } from './icons';
import { MarketBar } from './market-bar';
import { ThemeSwitch } from './theme-switch';
import { TourProvider, useTour } from './tour';
import { cn } from '@/lib/utils';

const PAGES = [
  { href: '/', label: 'Practice', icon: ChartLineUp },
  { href: '/learn', label: 'Learn', icon: CardsThree },
  { href: '/replay', label: 'Replay', icon: ClockCounterClockwise },
  { href: '/portfolio', label: 'Portfolio', icon: Wallet },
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

  return (
    <div className="flex min-h-svh flex-col">
      <a href="#content" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-3">
        Skip to content
      </a>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-[96rem] items-center gap-6 px-4 lg:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-headline text-lg font-bold">
            <Logo className="h-7 w-7" />
            StockWise
          </Link>
          <nav aria-label="Main" className="hidden h-full md:flex">
            {PAGES.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                data-tour={label.toLowerCase()}
                aria-current={isCurrent(path, href) ? 'page' : undefined}
                className={cn(
                  'flex h-full items-center border-y-2 border-transparent px-4 font-medium text-muted-foreground transition-colors hover:text-foreground',
                  isCurrent(path, href) && 'border-b-signal text-foreground',
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <ThemeSwitch />
            <button type="button" data-tour="help" onClick={tour.start} className="flex h-10 items-center gap-1.5 rounded-md px-3 font-medium transition-colors hover:bg-muted">
              <Question size={20} aria-hidden /> Tour
            </button>
          </div>
        </div>
      </header>
      <MarketBar />

      <main id="content" className="mx-auto w-full max-w-[96rem] flex-1 px-4 lg:px-6">{children}</main>

      <footer className="mb-16 mt-12 border-t md:mb-0">
        <p className="mx-auto max-w-[96rem] px-4 py-5 text-sm text-muted-foreground lg:px-6">
          Practice money only, and prices can be delayed. StockWise is for learning and is not financial advice.{' '}
          <Link href="/about" className="text-foreground underline underline-offset-4">How it works, and what it keeps</Link>
        </p>
      </footer>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {PAGES.map(({ href, label, icon: Icon }) => {
          const on = isCurrent(path, href);
          return (
            <Link
              key={href}
              href={href}
              data-tour={label.toLowerCase()}
              aria-current={on ? 'page' : undefined}
              className={cn('-mt-px flex flex-col items-center gap-0.5 border-t-2 border-transparent pb-2 pt-1.5 text-xs font-medium text-muted-foreground', on && 'border-t-signal text-foreground')}
            >
              <Icon size={22} weight={on ? 'fill' : 'regular'} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="pb-8 pt-8 sm:pt-12">
      <h1 className="font-headline text-3xl font-bold sm:text-5xl">{title}</h1>
      {children && <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{children}</p>}
    </div>
  );
}
