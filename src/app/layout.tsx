import type { Metadata } from 'next';
import './globals.css';
import { AccountProvider } from '@/components/account-provider';
import { AppShell } from '@/components/app-shell';
import { MotionSettings } from '@/components/motion';
import { Toaster } from '@/components/ui/toaster';

export const metadata: Metadata = {
  title: 'StockWise AI: learn to invest with practice money',
  description: 'A practice-trading coach for beginners. Trade real companies at real prices with pretend money, and get plain-words feedback on every trade.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&family=Hanken+Grotesk:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <MotionSettings>
          <AccountProvider>
            <AppShell>{children}</AppShell>
          </AccountProvider>
        </MotionSettings>
        <Toaster />
      </body>
    </html>
  );
}
