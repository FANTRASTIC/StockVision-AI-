# StockWise AI

A practice-trading coach for people who are new to the stock market. You get $10,000 of pretend money, buy real companies at real prices, and write down why. StockWise explains what each choice means in plain words and shows whether you did better than simply buying the whole market.

**Live demo:** https://stock-vision-ai-jxr3.vercel.app

StockWise doesn't predict prices or tell you what to buy. It is for learning and is not financial advice.

## What it does

- **Practice:** find a company by name or by kind, then buy and sell 23 large US companies and an S&P 500 fund, in any dollar amount. Every trade needs a reason.
- **Feedback on each trade:** how much of your money is in one stock, how far it usually swings, and whether you are chasing a price that just jumped. This is arithmetic on real prices, so it works without AI.
- **Coach:** optional AI answers to beginner questions, and a second opinion on your reasoning. "What could I lose?" shows a stock's real worst day, month and fall over the past two years.
- **Learn:** seven card decks to play by tap, swipe or arrow key: turn a card for a word, guess the bigger move, drag a loss to see the rise that wins it back. The same word meanings open when you tap a term on other pages.
- **Replay:** live through a real past year week by week, with the year and the company hidden until the end, then compare yourself with someone who bought the S&P 500 fund and did nothing.
- **Portfolio:** holdings, trade history with your reasons, and your result next to the S&P 500 fund since your first trade.
- **Charts:** moving averages, RSI and MACD, each with a sentence on what it says today.
- **Alerts:** a message when a stock reaches your price, while StockWise is open in a tab.
- **Tour:** a short first-visit tour that can be skipped, and started again from the top bar.

## How it works

| Part | Where | Notes |
| --- | --- | --- |
| Prices | `src/lib/market/yahoo.ts` | Checks the shape of every answer, skips gaps, and shows "not available" instead of $0.00. Answers are cached for 1 to 60 minutes, and each price shows its time. |
| Trading rules | `src/lib/portfolio.ts` | Pure functions: average cost, realized gain, refusing bad orders. |
| Trade feedback | `src/lib/feedback.ts` | Rules of thumb with fixed limits at the top of the file. |
| Market replay | `src/lib/replay.ts` | Old weekly prices are fetched when needed and shown from a starting point of 100, so they don't give the year away. No price history is stored in this repo. |
| Indicators | `src/lib/indicators.ts` | RSI (Wilder), MACD, moving averages and drawdown, written from their formulas. |
| AI coach | `src/ai/coach.ts`, `src/app/api/coach` | Gemini through Genkit, with a fixed answer format. The key stays on the server. |
| AI limit | `src/ai/quota.ts` | A daily limit per visitor and for everyone together. |
| Saved data | `src/components/account-provider.tsx` | Kept in the browser and checked when it loads. |

## Known limits

- Prices come from the endpoint behind Yahoo Finance's charts. It needs no key, but it is unofficial and can change or stop. A public product would need a licensed feed. Only `yahoo.ts` would change.
- Portfolios live in one browser. Using them on several devices would need sign-in and a database.
- The AI limit counts in memory and in a cookie, so it stops casual overuse, not a determined person. Set a hard limit on the Google project too.

## Run it

You need Node.js 20 or later.

```sh
git clone https://github.com/FANTRASTIC/StockVision-AI-.git
cd StockVision-AI-
npm install
cp .env.example .env.local   # optional: add a Gemini key to switch on the AI coach
npm run dev                  # http://localhost:9002
```

`npm run check` runs the linter, the type check and the tests.

## Built with

Next.js (App Router), React, TypeScript, Tailwind CSS, Radix UI, Motion, Recharts, Zod, Genkit with Gemini, and Vitest. It began as a Firebase Studio prototype.
