// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AlertsPage from '@/app/alerts/page';
import CoachPage from '@/app/coach/page';
import LearnPage from '@/app/learn/page';
import PortfolioPage from '@/app/portfolio/page';
import { AccountProvider } from '@/components/account-provider';
import { Practice } from '@/components/practice';
import { Toaster } from '@/components/ui/toaster';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('stock=AAPL'),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/',
}));

let price: number | null;
let ai: boolean;

beforeEach(() => {
  price = 200;
  ai = false;
  localStorage.clear();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.scrollIntoView ??= () => {};
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const u = new URL(url, 'http://test');
    if (u.pathname === '/api/quotes') {
      const now = price ?? 0;
      const tickers = u.searchParams.get('symbols')!.split(',');
      const quotes = price === null ? {} : Object.fromEntries(tickers.map((ticker) => [ticker, {
        ticker, price: now, previousClose: 190, change: now - 190, changePercent: now / 190 - 1, asOf: Date.UTC(2026, 11, 24, 18),
        open: 191, dayHigh: 201, dayLow: 189, yearHigh: 250, yearLow: 150, volume: 1e6,
      }]));
      return Response.json({ quotes, missing: price === null ? tickers : [] });
    }
    if (u.pathname.startsWith('/api/stock/')) {
      return Response.json({ points: Array.from({ length: 500 }, (_, i) => ({ t: i * 864e5, close: 190 + (i % 5) })) });
    }
    if (u.pathname === '/api/coach' && !init) return Response.json({ configured: ai, remaining: ai ? 10 : 10, perDay: 10 });
    if (u.pathname === '/api/coach') return Response.json({ answer: 'Spreading money out.', thinkAbout: 'What do you own?', remaining: 9 });
    throw new Error(`Unexpected ${url}`);
  });
});

afterEach(cleanup);

const show = (page: React.ReactNode) => render(<AccountProvider>{page}<Toaster /></AccountProvider>);
const saved = () => JSON.parse(localStorage.getItem('stockwise.account')!);

async function buy(amount: string) {
  const user = userEvent.setup();
  await screen.findAllByText('$200.00');
  await user.clear(screen.getByLabelText('Amount in dollars'));
  await user.type(screen.getByLabelText('Amount in dollars'), amount);
  await user.type(screen.getByLabelText('Why are you buying it?'), 'Services revenue keeps growing');
  await user.click(screen.getByRole('button', { name: 'Buy with practice money' }));
}

it('a buy is saved, explained and shown in the portfolio', async () => {
  const { unmount } = show(<Practice />);
  expect(await screen.findByText(/New here/)).toBeTruthy();
  await buy('4000');
  expect(await screen.findByText('You bought 20 AAPL')).toBeTruthy();
  expect(screen.getByText('40% of your money is in Apple')).toBeTruthy();
  expect(saved()).toMatchObject({ cash: 6000, benchmarkStart: 200, holdings: { AAPL: { shares: 20, avgCost: 200 } } });
  unmount();

  price = 220;
  show(<PortfolioPage />);
  expect(await screen.findByText('$10,400.00')).toBeTruthy();
  expect(screen.getAllByText('+$400.00').length).toBeGreaterThan(0);
  expect(screen.getByText('“Services revenue keeps growing”')).toBeTruthy();
});

it('a buy above the cash balance is refused and nothing is saved', async () => {
  show(<Practice />);
  await buy('10001');
  expect((await screen.findByRole('alert')).textContent).toMatch(/enough practice cash/);
  expect(localStorage.getItem('stockwise.account')).toBeNull();
});

it('without prices it says so, never shows $0.00 and blocks trading', async () => {
  price = null;
  show(<Practice />);
  expect(await screen.findByText('The price isn’t available right now.')).toBeTruthy();
  expect(screen.queryByText('$0.00')).toBeNull();
  expect(screen.getByRole('button', { name: 'Buy with practice money' })).toHaveProperty('disabled', true);
});

it('a finished lesson is remembered', async () => {
  const user = userEvent.setup();
  show(<LearnPage />);
  await user.click(await screen.findByRole('button', { name: '$10 in cash' }));
  expect(screen.getByText('Not quite.')).toBeTruthy();
  expect(localStorage.getItem('stockwise.account')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'A $10 gain on paper' }));
  expect(screen.getByText('Right.')).toBeTruthy();
  expect(saved().lessonsDone).toEqual(['what-is-a-stock']);
});

it('an alert that is reached is announced once', async () => {
  const user = userEvent.setup();
  localStorage.setItem('stockwise.account', JSON.stringify({
    version: 1, cash: 10000, holdings: {}, trades: [], benchmarkStart: null, watchlist: [], lessonsDone: [],
    alerts: [{ id: 'x', ticker: 'AAPL', direction: 'above', price: 199, triggered: null }],
  }));
  show(<AlertsPage />);
  expect(await screen.findByText(/^Reached: \$200\.00/)).toBeTruthy();
  expect(saved().alerts[0].triggered.price).toBe(200);
  await user.type(screen.getByLabelText('Tell me when it reaches'), '150');
  await user.click(screen.getByRole('button', { name: 'Add alert' }));
  expect(screen.getByText('Apple below $150.00')).toBeTruthy();
});

it('the coach explains words without AI, and uses AI when it is on', async () => {
  const user = userEvent.setup();
  const { unmount } = show(<CoachPage />);
  expect(await screen.findByText(/isn’t switched on/)).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'What does diversification mean?' }));
  await user.click(screen.getByRole('button', { name: 'Look it up' }));
  expect(screen.getByText(/Spreading money over different companies/)).toBeTruthy();
  unmount();

  ai = true;
  show(<CoachPage />);
  await user.click(await screen.findByRole('button', { name: 'What does diversification mean?' }));
  await user.click(await screen.findByRole('button', { name: 'Ask the AI coach' }));
  await waitFor(() => expect(screen.getByText('Spreading money out.')).toBeTruthy());
  expect(within(document.body).getByText('You have 9 AI answers left today.')).toBeTruthy();
});
