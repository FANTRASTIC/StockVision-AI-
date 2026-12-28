# StockWise AI

A practice-trading coach for people who are new to the stock market. You get $10,000 of pretend money, buy real companies at real prices, and write down why. StockWise explains what each choice means in plain words and shows whether you did better than simply buying the whole market.

**Live demo:** https://stock-vision-ai-jxr3.vercel.app

StockWise doesn't predict prices or tell you what to buy. It is for learning and is not financial advice.

## What it does

- **Practice:** one workspace with every company on the left, the chart in the middle and your trade on the right. Buy and sell 23 large US companies and an S&P 500 fund in any dollar amount. Every trade needs a reason.
- **Your money first:** what is invested now, with its gain or loss, and the remaining balance beside it. A line compares your gain with the same dollars put into the S&P 500 fund on the same days.
- **Honest prices:** one line says when prices last updated, whether the US market is open, when it next opens in the visitor's own time, and what went wrong if a refresh fails.
- **Trades as cards:** each trade becomes a card. The front is the company's real price line with your price drawn across it. The back is your reason, and how it turned out.
- **Feedback on each trade:** how much of your money is in one stock, how far it usually swings, and whether you are chasing a price that just jumped. This is arithmetic on real prices, so it works without AI. "What could I lose?" shows the stock's real worst day, month and fall over the past two years for the amount you typed.
- **Learn beside real prices:** seven card decks. Next to each card is a bench where you try the same idea with live data, and turn it into a practice trade without leaving the lesson.
- **Market bar:** the S&P 500 fund and the day's biggest movers on every page.
- **Replay:** live through a real past year week by week, with the year and the company hidden until the end, then compare yourself with someone who bought the S&P 500 fund and did nothing.
- **Portfolio:** holdings, your cards, price alerts, and your result next to the S&P 500 fund since your first trade.
- **Chart tools:** moving averages, RSI and MACD under the chart, each with a sentence on what it says today.
- **Coach:** optional AI answers to beginner questions, and a second opinion on your reasoning.
- **Tour:** a short first-visit tour that can be skipped, and started again from the top bar.

It opens in forest green, charcoal and gold. The theme menu in the top bar has four more color themes (oxblood, sapphire, aubergine and espresso), each in dark and light, and remembers the choice.

## How it works

| Part | Where | Notes |
| --- | --- | --- |
| Prices | `src/lib/market/yahoo.ts` | Checks the shape of every answer, skips gaps, and shows "not available" instead of $0.00. Answers are cached for 1 to 60 minutes, and each price shows its time. |
| Shared quotes | `src/hooks/use-market.ts`, `src/app/api/quotes` | The market bar, the list and the portfolio read one set of quotes. The full answer is kept at the edge for a minute, so more visitors don't mean more requests to the price service. |
| Market hours | `src/lib/market/hours.ts`, `status.ts` | NYSE hours, holidays and early closings from its published rules, tested against its 2027 to 2029 calendar. |
| Your line | `src/lib/gain-line.ts` | Works out past gains again from the trades. |
| Lesson benches | `src/components/learn/labs.tsx` | One per deck. Each card has a line that says what to try on the bench. |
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

Next.js (App Router), React, TypeScript, Tailwind CSS, Radix UI, Motion, Recharts, Zod, Genkit with Gemini, and Vitest. The typefaces are Cormorant Garamond and Plus Jakarta Sans, both under the SIL Open Font License and served from the app itself. It began as a Firebase Studio prototype.
