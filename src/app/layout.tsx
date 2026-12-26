import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/sofia-sans/wght.css';
import './globals.css';
import { AccountProvider } from '@/components/account-provider';
import { AppShell } from '@/components/app-shell';
import { MotionSettings } from '@/components/motion';
import { Toaster } from '@/components/ui/toaster';
import { THEME_SCRIPT } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'StockWise AI: learn to invest with practice money',
  description: 'A practice-trading coach for beginners. Trade real companies at real prices with pretend money, and get plain-words feedback on every trade.',
};

export const viewport: Viewport = { themeColor: '#0d0c0a' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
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
