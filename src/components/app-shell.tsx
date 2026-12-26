'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Bell, BookOpen, ChartLine, Compass, Home, Menu, MessageCircleQuestion, Wallet } from 'lucide-react';
import { Icons } from './icons';
import { StockSearch } from './stock-search';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from './ui/sheet';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Practice', icon: Home },
  { href: '/learn', label: 'Learn', icon: BookOpen },
  { href: '/coach', label: 'Coach', icon: MessageCircleQuestion },
  { href: '/portfolio', label: 'Portfolio', icon: Wallet },
  { href: '/explore', label: 'Explore', icon: Compass },
  { href: '/charts', label: 'Charts', icon: ChartLine },
  { href: '/alerts', label: 'Alerts', icon: Bell },
];

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="space-y-1">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={path === href ? 'page' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
            path === href && 'bg-muted font-medium text-foreground',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}

const Brand = () => (
  <Link href="/" className="flex items-center gap-2 font-headline text-lg font-semibold">
    <Icons.logo className="h-6 w-6 text-primary" aria-hidden />
    StockWise AI
  </Link>
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-6 border-r p-4 lg:flex">
        <Brand />
        <Nav />
      </aside>
      <div className="flex min-h-svh min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 space-y-6 p-4">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Pages in StockWise AI</SheetDescription>
              <Brand />
              <Nav onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <StockSearch />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-4 sm:p-6">{children}</main>
        <footer className="border-t px-4 py-4 text-xs text-muted-foreground sm:px-6">
          Practice money only. Prices can be delayed. StockWise AI is for learning and is not financial advice.
        </footer>
      </div>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div>
      <h1 className="font-headline text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {children && <p className="mt-1 max-w-2xl text-muted-foreground">{children}</p>}
    </div>
  );
}
