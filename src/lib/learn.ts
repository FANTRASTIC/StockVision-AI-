export const GLOSSARY = {
  stock: ['Stock', 'A small piece of ownership in a company. If the company becomes worth more, so does your piece.'],
  share: ['Share', 'One unit of a stock. Here you can also buy part of a share, so $50 is enough to start.'],
  portfolio: ['Portfolio', 'Everything you own together: your stocks plus your cash.'],
  fund: ['Index fund', 'One purchase that holds many companies at once, like all of the S&P 500.'],
  sp500: ['S&P 500', 'A list of about 500 large US companies. People use it to describe how “the market” is doing.'],
  diversification: ['Diversification', 'Spreading money over different companies, so one bad result can’t sink you.'],
  volatility: ['Volatility', 'How much a price swings. High volatility means bigger jumps in both directions.'],
  risk: ['Risk', 'The chance that you lose money, and how much you could lose.'],
  average: ['Average cost', 'What you paid per share on average, if you bought at different prices.'],
  close: ['Previous close', 'The last price on the trading day before. Today’s change is measured from it.'],
  yearrange: ['52-week range', 'The lowest and highest price over the past year.'],
  volume: ['Volume', 'How many shares changed hands today.'],
  movingaverage: ['Moving average', 'The average price over the last 20 or 50 days. It smooths out daily noise.'],
  rsi: ['RSI', 'A 0 to 100 score of how one-sided recent moves were. Above 70 means mostly up, below 30 mostly down.'],
  macd: ['MACD', 'The gap between a fast and a slow average price. It shows whether a move is speeding up or slowing down.'],
  chasing: ['Chasing', 'Buying only because the price just jumped. The jump may already be over.'],
  drawdown: ['Drawdown', 'The fall from a high point to a later low point.'],
  realized: ['Realized gain', 'Profit you locked in by selling. Until you sell, a gain is only on paper.'],
  dividend: ['Dividend', 'Cash that some companies pay to shareholders, often every three months.'],
  stoploss: ['Stop-loss', 'An order to sell by itself if the price falls to a level you chose. StockWise doesn’t place these.'],
} as const satisfies Record<string, readonly [name: string, meaning: string]>;

export type TermKey = keyof typeof GLOSSARY;

export type Lesson = {
  id: string;
  title: string;
  minutes: number;
  body: string[];
  tryIt: { text: string; href: string; label: string };
  quiz: { question: string; options: string[]; answer: number; why: string };
};

export const LESSONS: Lesson[] = [
  {
    id: 'what-is-a-stock',
    title: 'What you own when you buy a stock',
    minutes: 2,
    body: [
      'A stock is a small piece of a company. Buy one share of a coffee company and you own a tiny part of its shops, its brand and its future profits.',
      'The price moves because people keep changing their minds about what that future is worth. Good news can lift it, bad news can sink it, and sometimes it moves for no clear reason.',
      'You make money in two ways: you sell for more than you paid, or the company pays you a dividend. You lose money when you sell for less than you paid.',
    ],
    tryIt: { text: 'Pick a company whose products you use and read what it does.', href: '/explore', label: 'Explore companies' },
    quiz: {
      question: 'You buy a share for $50 and it is now worth $60. You haven’t sold. What do you have?',
      options: ['$10 in cash', 'A $10 gain on paper', 'A $10 dividend'],
      answer: 1,
      why: 'The gain becomes cash only when you sell. Until then, the price can still fall back.',
    },
  },
  {
    id: 'reading-a-price',
    title: 'How to read a price and a chart',
    minutes: 3,
    body: [
      'The big number is the last price someone paid. The change next to it compares it with the previous close, which is the last price of the trading day before.',
      'A percentage tells you more than dollars. A $5 move is huge for a $20 stock and small for a $500 stock.',
      'Always look at more than one time range. A stock can be down today, up this year and down over five years, and all three are true.',
    ],
    tryIt: { text: 'Open a chart and switch from 1D to 5Y. Does your impression change?', href: '/', label: 'Open the chart' },
    quiz: {
      question: 'Stock A rose $4 from $400. Stock B rose $2 from $20. Which had the bigger move?',
      options: ['Stock A', 'Stock B', 'They are equal'],
      answer: 1,
      why: 'Stock B rose 10%. Stock A rose 1%.',
    },
  },
  {
    id: 'spread-your-money',
    title: 'Why you shouldn’t bet on one company',
    minutes: 3,
    body: [
      'Any single company can have a terrible year, even a famous one. If all your money is in it, you have that terrible year too.',
      'Spreading money over companies in different businesses is called diversification. When one falls, others may hold up.',
      'An index fund does this in one step. It holds hundreds of companies, so it rarely wins big, and it rarely gets wiped out.',
    ],
    tryIt: { text: 'Buy a little of the S&P 500 fund and compare it with a single stock for a few weeks.', href: '/?stock=SPY', label: 'See the S&P 500 fund' },
    quiz: {
      question: 'Which portfolio is spread out best?',
      options: ['Three chip companies', 'One large tech company', 'A bank, a food company and a fund'],
      answer: 2,
      why: 'They earn money in different ways, so one problem is less likely to hit all of them.',
    },
  },
  {
    id: 'size-before-price',
    title: 'Decide how much you can lose first',
    minutes: 3,
    body: [
      'Beginners ask “how much can I make?” A better first question is “how much can I lose and still be fine?”',
      'Work it out before you buy. If you put $1,000 into a stock that could fall 30%, you are accepting a possible $300 loss.',
      'A fall also needs a bigger rise to recover. After a 50% loss, you need a 100% gain just to get back to where you started.',
    ],
    tryIt: { text: 'Use real price history to see what a stock could have cost you.', href: '/coach', label: 'Check a possible loss' },
    quiz: {
      question: 'A stock falls from $100 to $80. How much must it rise to reach $100 again?',
      options: ['20%', '25%', '80%'],
      answer: 1,
      why: 'It needs $20 more, and $20 is 25% of $80.',
    },
  },
  {
    id: 'write-the-reason',
    title: 'Write down why, before you buy',
    minutes: 2,
    body: [
      'Memory is kind to us. After a stock rises, we remember being sure. After it falls, we remember having doubts.',
      'A written reason keeps you honest. “It’s going up” is not one. “More people pay for its streaming service each quarter” is, because you can check it later.',
      'When you sell, read the reason again. If you made money but the reason was wrong, you were lucky, and luck is a poor plan.',
    ],
    tryIt: { text: 'Make a practice trade with a reason you could check in three months.', href: '/', label: 'Make a practice trade' },
    quiz: {
      question: 'Which reason can you check later?',
      options: ['A friend says it will double', 'It has a good feeling', 'Its sales grew each quarter this year'],
      answer: 2,
      why: 'Sales are published every quarter, so you can see whether they kept growing.',
    },
  },
  {
    id: 'beat-the-market',
    title: 'Are you doing better than doing nothing?',
    minutes: 2,
    body: [
      'Making 5% feels good. If the whole market made 12% in the same time, your choices cost you 7%.',
      'That is why StockWise compares you with the S&P 500 from your first trade on. It shows what the same money would have made in one simple fund.',
      'Most professionals don’t beat that fund over many years. Finding this out with practice money is one of the best lessons here.',
    ],
    tryIt: { text: 'Look at your result next to the S&P 500.', href: '/portfolio', label: 'See your portfolio' },
    quiz: {
      question: 'You gained 4% while the S&P 500 gained 9%. What does that mean?',
      options: ['You lost money', 'You did better than the market', 'A simple fund would have made you more'],
      answer: 2,
      why: 'You made money, but less than the simplest option would have made.',
    },
  },
  {
    id: 'indicators',
    title: 'What chart indicators can and can’t tell you',
    minutes: 3,
    body: [
      'Indicators like RSI and MACD are sums done on past prices. They describe what has happened, and they don’t know what happens next.',
      'RSI above 70 means recent moves were mostly up. People call that “overbought”, yet strong stocks can stay above 70 for weeks.',
      'Use them to ask better questions, like “why did this rise so fast?”, and not as a signal to buy or sell.',
    ],
    tryIt: { text: 'Find a time when RSI went above 70. What did the price do afterwards?', href: '/charts', label: 'Open the indicators' },
    quiz: {
      question: 'RSI is at 75. What do you know for sure?',
      options: ['The price will fall soon', 'Recent moves were mostly up', 'The company is doing badly'],
      answer: 1,
      why: 'RSI only describes recent moves. What comes next is not in it.',
    },
  },
];

/** Finds glossary entries that a question mentions: the answer when the AI is off. */
export function findTerms(question: string): TermKey[] {
  const q = question.toLowerCase().replace(/[^a-z0-9&\s-]/g, ' ');
  return (Object.keys(GLOSSARY) as TermKey[])
    .filter((key) => {
      const name = GLOSSARY[key][0].toLowerCase();
      return new RegExp(`(^|\\s)${name.replace(/[&-]/g, '.')}s?(\\s|$)`).test(q);
    })
    .slice(0, 3);
}
