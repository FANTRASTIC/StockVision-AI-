// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ReplayPage from '@/app/replay/page';
import PortfolioPage from '@/app/portfolio/page';
import { AccountProvider } from '@/components/account-provider';
import { AskCoach } from '@/components/ask-coach';
import { LessonBench } from '@/components/learn/lesson-bench';
import { MarketBar } from '@/components/market-bar';
import { ThemeMenu } from '@/components/theme-menu';
import { PriceStatus } from '@/components/price-status';
import { refreshQuotes } from '@/hooks/use-market';
import { THEME_SCRIPT } from '@/lib/theme';
import { TourProvider, useTour } from '@/components/tour';
import { Practice } from '@/components/practice';
import { getLesson } from '@/lib/learn';
import { STOCKS } from '@/lib/stocks';
import { Toaster } from '@/components/ui/toaster';

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
  useRouter: () => ({ replace }),
  usePathname: () => '/',
}));

let price: number | null;
let ai: boolean;
let asked: string[];

beforeEach(() => {
  price = 200;
  ai = false;
  asked = [];
  delete document.documentElement.dataset.theme;
  localStorage.clear();
  replace.mockClear();
  window.history.replaceState(null, '', '/');
  window.matchMedia = ((media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {} })) as never;
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.scrollIntoView ??= () => {};
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const u = new URL(url, 'http://test');
    asked.push(url);
    if (u.pathname === '/api/quotes') {
      const now = price ?? 0;
      const tickers = u.searchParams.get('symbols')?.split(',') ?? STOCKS.map((s) => s.ticker);
      const quotes = price === null ? {} : Object.fromEntries(tickers.map((ticker) => [ticker, {
        ticker, price: now, previousClose: 190, change: now - 190, changePercent: now / 190 - 1, asOf: Date.UTC(2026, 11, 24, 18),
        open: 191, dayHigh: 201, dayLow: 189, yearHigh: 250, yearLow: 150, volume: 1e6, month: [180, 190, now],
      }]));
      return Response.json({ quotes, missing: price === null ? tickers : [] });
    }
    if (u.pathname.startsWith('/api/stock/')) {
      return Response.json({ points: Array.from({ length: 500 }, (_, i) => ({ t: i * 864e5, close: 190 + (i % 5) })) });
    }
    if (u.pathname === '/api/replay') {
      return Response.json({ fund: [100, 80, 120], company: [100, 50, 60] });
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
  expect(await screen.findByText(/money that isn’t real/)).toBeTruthy();
  await buy('4000');
  expect(await screen.findByText('You bought 20 AAPL')).toBeTruthy();
  expect(screen.getByText('40% of your money is in Apple')).toBeTruthy();
  expect(saved()).toMatchObject({ cash: 6000, benchmarkStart: 200, holdings: { AAPL: { shares: 20, avgCost: 200 } } });
  unmount();

  price = 220;
  show(<PortfolioPage />);
  expect((await screen.findAllByText('$10,400.00')).length).toBeGreaterThan(0);
  expect(screen.getAllByText('+$400.00').length).toBeGreaterThan(0);
  const card = screen.getByRole('button', { name: /AAPL.*Bought/ });
  expect(within(card).getByText('$200.00')).toBeTruthy();
  await userEvent.click(card);
  expect(within(card).getByText('“Services revenue keeps growing”').closest('[aria-hidden="true"]')).toBeNull();
  expect(within(card).getByText('+10.0%')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'What it risked' }));
  expect(await screen.findByText('40% of your money is in Apple')).toBeTruthy();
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

it('any stock can be found and chosen without leaving the page', async () => {
  const user = userEvent.setup();
  show(<Practice />);
  expect(await screen.findByRole('button', { name: /Boeing/ })).toBeTruthy();
  await user.selectOptions(screen.getByLabelText('Show'), 'Whole market');
  expect(screen.queryByRole('button', { name: /Boeing/ })).toBeNull();
  await user.type(screen.getByRole('searchbox'), 'cola');
  await user.click(await screen.findByRole('button', { name: /Coca-Cola/ }));
  expect(replace).toHaveBeenCalledWith('/?stock=KO', { scroll: false });
});

it('a sentence opening alone is not a reason', async () => {
  const user = userEvent.setup();
  show(<Practice />);
  await screen.findAllByText('$200.00');
  await user.click(screen.getByRole('button', { name: 'More people will buy its…' }));
  await user.click(screen.getByRole('button', { name: 'Buy with practice money' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(/Finish the sentence/);
  expect(localStorage.getItem('stockwise.account')).toBeNull();
});

it('a deck is played with buttons or arrow keys and finishes on the right answer', async () => {
  const user = userEvent.setup();
  const lesson = getLesson('what-is-a-stock')!;
  show(<LessonBench lesson={lesson} />);
  expect(screen.getAllByText(lesson.cards[0].now).length).toBeGreaterThan(0);
  await user.click(screen.getByRole('button', { name: 'Next' }));
  expect(await screen.findByRole('group', { name: 'Card 2 of 6' })).toBeTruthy();
  expect(screen.getAllByText(lesson.cards[1].now).length).toBeGreaterThan(0);
  for (let i = 3; i <= lesson.cards.length; i++) {
    await user.keyboard('{ArrowRight}');
    expect(await screen.findByRole('group', { name: `Card ${i} of 6` })).toBeTruthy();
  }
  await user.click(screen.getByRole('button', { name: '$10 in cash' }));
  expect(await screen.findByText('Not quite.')).toBeTruthy();
  expect(localStorage.getItem('stockwise.account')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'A $10 gain on paper' }));
  expect(await screen.findByText('Deck finished')).toBeTruthy();
  expect(saved().lessonsDone).toEqual(['what-is-a-stock']);
});

it('an alert that is reached is announced once', async () => {
  const user = userEvent.setup();
  localStorage.setItem('stockwise.account', JSON.stringify({
    version: 1, cash: 10000, holdings: {}, trades: [], benchmarkStart: null, watchlist: [], lessonsDone: [],
    alerts: [{ id: 'x', ticker: 'AAPL', direction: 'above', price: 199, triggered: null }],
  }));
  show(<><Practice /><PortfolioPage /></>);
  expect(await screen.findByText(/^Reached: \$200\.00/)).toBeTruthy();
  expect(saved().alerts[0].triggered.price).toBe(200);
  await user.click(screen.getByRole('button', { name: 'Alert' }));
  await user.type(screen.getByLabelText('Tell me when Apple reaches'), '150');
  await user.click(screen.getByRole('button', { name: 'Set alert' }));
  expect(screen.getByText('Apple below $150.00')).toBeTruthy();
});

it('the coach explains words without AI, and uses AI when it is on', async () => {
  const user = userEvent.setup();
  const { unmount } = show(<AskCoach />);
  expect(await screen.findByText(/isn’t switched on/)).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'What does diversification mean?' }));
  await user.click(screen.getByRole('button', { name: 'Look it up' }));
  expect(screen.getByText(/Spreading money over different companies/)).toBeTruthy();
  unmount();

  ai = true;
  show(<AskCoach />);
  await user.click(await screen.findByRole('button', { name: 'What does diversification mean?' }));
  await user.click(await screen.findByRole('button', { name: 'Ask the AI coach' }));
  await waitFor(() => expect(screen.getByText('Spreading money out.')).toBeTruthy());
  expect(within(document.body).getByText('You have 9 AI answers left today.')).toBeTruthy();
});

it('the tour opens once, can be skipped at any step and can be started again', async () => {
  const user = userEvent.setup();
  const Again = () => <button onClick={useTour().start}>Tour</button>;
  const page = <TourProvider><Again /></TourProvider>;
  const { unmount } = render(page);
  expect(await screen.findByRole('dialog', { name: 'Welcome to StockWise' })).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Show me around' }));
  expect(await screen.findByRole('dialog', { name: 'The market right now' })).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Skip' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  unmount();

  render(page);
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Tour' }));
  for (let i = 0; i < 7; i++) await user.click(await screen.findByRole('button', { name: 'Next' }));
  await user.click(await screen.findByRole('button', { name: 'Done' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('the tour closes with Escape and stays closed', async () => {
  const user = userEvent.setup();
  render(<TourProvider><p>Page</p></TourProvider>);
  await screen.findByRole('dialog');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(localStorage.getItem('stockwise.tour')).toBe('seen');
});

it('a replay hides the year until the end and leaves the portfolio alone', async () => {
  const user = userEvent.setup();
  show(<ReplayPage />);
  await user.click(screen.getByRole('button', { name: 'Deal me a year' }));
  await user.click(await screen.findByRole('button', { name: 'S&P 500 fund 100%' }));
  expect(document.body.textContent).not.toMatch(/20\d\d/);
  await user.click(screen.getByRole('button', { name: 'Next week' }));
  await user.click(screen.getByRole('button', { name: 'Next week' }));
  expect(await screen.findByText(/^(January|September).*20\d\d$/)).toBeTruthy();
  expect(screen.getAllByText('+20%').length).toBeGreaterThan(1);
  expect(localStorage.getItem('stockwise.account')).toBeNull();
  expect(JSON.parse(localStorage.getItem('stockwise.replays')!)).toHaveLength(1);
});

it('a lesson leads into a practice trade without leaving it', async () => {
  const user = userEvent.setup();
  show(<LessonBench lesson={getLesson('write-the-reason')!} />);
  await user.type(screen.getByLabelText('Your reason to buy Netflix'), 'Subscribers grow. I check in 3 months');
  expect(screen.getAllByText(': yes')).toHaveLength(3);
  await user.click(screen.getByRole('button', { name: 'Make it a practice trade in Netflix' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Buy with practice money' })).toHaveProperty('disabled', false));
  await user.click(screen.getByRole('button', { name: 'Buy with practice money' }));
  expect(await screen.findByText('You bought 2.5 NFLX')).toBeTruthy();
  expect(saved().trades[0].reason).toBe('Subscribers grow. I check in 3 months');
});

it.each(['what-is-a-stock', 'reading-a-price', 'spread-your-money', 'size-before-price', 'write-the-reason', 'beat-the-market', 'indicators'])('the bench for %s opens with and without prices', async (id) => {
  const { unmount } = show(<LessonBench lesson={getLesson(id)!} />);
  expect(await screen.findByRole('button', { name: /Make it a practice trade/ })).toBeTruthy();
  unmount();
  price = null;
  show(<LessonBench lesson={getLesson(id)!} />);
  expect(await screen.findByRole('region', { name: 'Try it' })).toBeTruthy();
});

it('the market bar and the page share one request for prices', async () => {
  show(<><MarketBar /><Practice /></>);
  expect(await screen.findByRole('link', { name: /^SPDR S&P 500 ETF, \$200\.00/ })).toBeTruthy();
  expect(screen.getByRole('link', { name: /^NVIDIA/ }).getAttribute('href')).toBe('/?stock=NVDA');
  expect(asked.filter((u) => u.startsWith('/api/quotes'))).toEqual(['/api/quotes']);
});

it('leads with what is invested, and shows the rest as the remaining balance', async () => {
  show(<Practice />);
  expect(await screen.findByText('Ready to invest')).toBeTruthy();
  await buy('4000');
  price = 220;
  cleanup();
  show(<PortfolioPage />);
  const invested = await screen.findByRole('region', { name: 'Your money' });
  await waitFor(() => expect(invested.textContent).toMatch(/^Invested now(\$4,400\.00)+\+\$400\.00 \(\+10\.00%\) on \$4,000\.00 you put in/));
  const rest = screen.getByRole('region', { name: 'Remaining balance' });
  expect(rest.textContent).toMatch(/^Remaining balance(\$6,000\.00)+/);
  expect(within(rest).getByText('$10,400.00')).toBeTruthy();
  expect(saved().trades[0].benchmarkPrice).toBe(200);
});

it('a failed refresh is admitted, keeps the older prices, and can be tried again', async () => {
  const user = userEvent.setup();
  price = null;
  show(<PriceStatus />);
  expect(await screen.findByText(/Prices aren’t loading/)).toBeTruthy();
  price = 200;
  await user.click(screen.getByRole('button', { name: 'Try now' }));
  await waitFor(() => expect(screen.queryByText(/Prices aren’t loading/)).toBeNull());
  price = null;
  await act(() => refreshQuotes());
  expect(await screen.findByText(/The last refresh didn’t work/)).toBeTruthy();
  expect(screen.getByText(/You’re seeing prices from/)).toBeTruthy();
});

it('forest in the dark is the default, and another theme is remembered before the next paint', async () => {
  const user = userEvent.setup();
  const root = document.documentElement.dataset;
  render(<ThemeMenu />);
  expect({ ...root }).toEqual({});
  await user.click(screen.getByRole('button', { name: 'Theme' }));
  await user.click(await screen.findByRole('button', { name: /^Oxblood/ }));
  await user.click(screen.getByRole('button', { name: 'Light' }));
  expect({ ...root }).toEqual({ palette: 'oxblood', theme: 'light' });
  delete root.palette;
  delete root.theme;
  new Function(THEME_SCRIPT)();
  expect({ ...root }).toEqual({ palette: 'oxblood', theme: 'light' });
  await user.click(screen.getByRole('button', { name: /^Forest/ }));
  await user.click(screen.getByRole('button', { name: 'Dark' }));
  expect({ ...root }).toEqual({});
  localStorage.setItem('stockwise.palette', 'made-up');
  new Function(THEME_SCRIPT)();
  expect({ ...root }).toEqual({});
});
