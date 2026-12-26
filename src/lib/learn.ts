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

type Choice = { question: string; options: string[]; answer: number; why: string };

/** One card in a lesson. Each holds a single idea, or something to do. */
export type LessonCard =
  | { kind: 'idea'; title: string; text: string }
  | { kind: 'flip'; term: TermKey }
  | ({ kind: 'choice' } & Choice)
  | { kind: 'moves' }
  | { kind: 'zoom' }
  | { kind: 'spread' }
  | { kind: 'recover' }
  | { kind: 'sort'; reasons: { text: string; checkable: boolean; why: string }[] };

export type Lesson = {
  id: string;
  title: string;
  /** What the reader can do afterwards. */
  promise: string;
  /** The last card is always a question. Answering it finishes the lesson. */
  cards: LessonCard[];
  tryIt: { text: string; href: string; label: string };
};

export const LESSONS: Lesson[] = [
  {
    id: 'what-is-a-stock',
    title: 'What you own when you buy a stock',
    promise: 'Say what a stock is, and where a gain comes from.',
    cards: [
      { kind: 'idea', title: 'You own a tiny piece', text: 'Buy one share of a coffee company and a small part of its shops, its brand and its future profits is yours.' },
      { kind: 'flip', term: 'share' },
      { kind: 'idea', title: 'The price is an argument', text: 'It moves because people keep changing their minds about what the company’s future is worth. Sometimes it moves for no clear reason.' },
      { kind: 'idea', title: 'Two ways to earn', text: 'You sell for more than you paid, or the company pays you cash along the way. Sell for less than you paid, and you lose money.' },
      { kind: 'flip', term: 'dividend' },
      {
        kind: 'choice',
        question: 'You buy a share for $50 and it is now worth $60. You haven’t sold. What do you have?',
        options: ['$10 in cash', 'A $10 gain on paper', 'A $10 dividend'],
        answer: 1,
        why: 'The gain becomes cash only when you sell. Until then, the price can still fall back.',
      },
    ],
    tryIt: { text: 'Find a company whose products you use, and read what it does.', href: '/', label: 'Pick a company' },
  },
  {
    id: 'reading-a-price',
    title: 'How to read a price and a chart',
    promise: 'Tell a big move from a small one.',
    cards: [
      { kind: 'idea', title: 'The big number is the last deal', text: 'It is the price in the latest trade. The change beside it shows how far that is from the previous close.' },
      { kind: 'flip', term: 'close' },
      { kind: 'moves' },
      { kind: 'zoom' },
      {
        kind: 'choice',
        question: 'A price shows “+2%” during the day. Compared with what?',
        options: ['The first price this morning', 'The last price of the trading day before', 'The price a year ago'],
        answer: 1,
        why: 'Today’s change is always measured from the previous close.',
      },
    ],
    tryIt: { text: 'Open a chart and switch from 1D to 5Y. Does your impression change?', href: '/', label: 'Open a chart' },
  },
  {
    id: 'spread-your-money',
    title: 'Why you shouldn’t bet on one company',
    promise: 'See what spreading your money does to a bad day.',
    cards: [
      { kind: 'idea', title: 'Any company can have a terrible year', text: 'Even a famous one. If all your money is in it, you have that terrible year too.' },
      { kind: 'spread' },
      { kind: 'flip', term: 'diversification' },
      { kind: 'flip', term: 'fund' },
      { kind: 'idea', title: 'The trade-off', text: 'A fund with hundreds of companies rarely wins big. One company failing barely shows in it, though the whole market can still fall.' },
      {
        kind: 'choice',
        question: 'Which portfolio is spread out best?',
        options: ['Three chip companies', 'One large tech company', 'A bank, a food company and a fund'],
        answer: 2,
        why: 'They earn money in different ways, so one problem is less likely to hit all of them.',
      },
    ],
    tryIt: { text: 'Buy a little of the S&P 500 fund and compare it with a single stock for a few weeks.', href: '/?stock=SPY', label: 'See the S&P 500 fund' },
  },
  {
    id: 'size-before-price',
    title: 'Decide how much you can lose first',
    promise: 'Work out a possible loss before you buy.',
    cards: [
      { kind: 'idea', title: 'Swap the question', text: 'Beginners ask how much they can make. Ask how much you can lose and still be fine.' },
      { kind: 'idea', title: 'Do the sum before you buy', text: 'Put $1,000 into a stock that could fall 30%, and you are accepting a possible $300 loss.' },
      { kind: 'recover' },
      { kind: 'flip', term: 'drawdown' },
      {
        kind: 'choice',
        question: 'A stock falls from $100 to $80. How much must it rise to reach $100 again?',
        options: ['20%', '25%', '80%'],
        answer: 1,
        why: 'It needs $20 more, and $20 is 25% of $80.',
      },
    ],
    tryIt: { text: 'Use real price history to see what a stock could have cost you.', href: '/coach', label: 'Check a possible loss' },
  },
  {
    id: 'write-the-reason',
    title: 'Write down why, before you buy',
    promise: 'Tell a real reason from a hunch.',
    cards: [
      { kind: 'idea', title: 'Memory is kind to us', text: 'After a stock rises, we remember being sure. After it falls, we remember having doubts. A note from that day keeps you honest.' },
      {
        kind: 'sort',
        reasons: [
          { text: 'More people pay for its streaming service each quarter', checkable: true, why: 'The company publishes that number.' },
          { text: 'I have a good feeling about it', checkable: false, why: 'A feeling can’t turn out true or false.' },
          { text: 'It opened 200 new shops this year', checkable: true, why: 'You can look up how many opened, and how they did.' },
          { text: 'My friend says it will double', checkable: false, why: 'It doesn’t say why, so there is nothing to look up.' },
        ],
      },
      { kind: 'flip', term: 'chasing' },
      { kind: 'idea', title: 'Read it again when you sell', text: 'If you made money but the reason was wrong, you were lucky. Luck is a poor plan.' },
      {
        kind: 'choice',
        question: 'Which reason can you check later?',
        options: ['It can’t go any lower', 'Everybody is talking about it', 'Its sales grew each quarter this year'],
        answer: 2,
        why: 'Sales are published every quarter, so you can see whether they kept growing.',
      },
    ],
    tryIt: { text: 'Make a practice trade with a reason you could check in three months.', href: '/', label: 'Make a practice trade' },
  },
  {
    id: 'beat-the-market',
    title: 'Are you doing better than doing nothing?',
    promise: 'Judge your result fairly.',
    cards: [
      { kind: 'idea', title: '5% feels good', text: 'If the whole market made 12% in the same time, your choices left you 7 points behind.' },
      { kind: 'flip', term: 'sp500' },
      { kind: 'idea', title: 'Your honest yardstick', text: 'StockWise compares you with an S&P 500 fund from your first trade on. That is what one simple purchase would have made.' },
      { kind: 'idea', title: 'It is hard to beat', text: 'Most professionals don’t manage it over many years. Practice money is a good way to find that out.' },
      {
        kind: 'choice',
        question: 'You gained 4% while the S&P 500 gained 9%. What does that mean?',
        options: ['You lost money', 'You did better than the market', 'A simple fund would have made you more'],
        answer: 2,
        why: 'You made money, but less than the simplest option would have made.',
      },
    ],
    tryIt: { text: 'Look at your result next to the S&P 500.', href: '/portfolio', label: 'See your portfolio' },
  },
  {
    id: 'indicators',
    title: 'What chart indicators can and can’t tell you',
    promise: 'Read RSI and MACD without being fooled.',
    cards: [
      { kind: 'idea', title: 'Sums done on the past', text: 'Indicators describe what a price has already done. They don’t know what happens next.' },
      { kind: 'flip', term: 'movingaverage' },
      { kind: 'flip', term: 'rsi' },
      { kind: 'flip', term: 'macd' },
      { kind: 'idea', title: 'Overbought can stay overbought', text: 'People call an RSI above 70 “overbought”. Strong stocks can stay up there for weeks.' },
      {
        kind: 'choice',
        question: 'RSI is at 75. What do you know for sure?',
        options: ['The price will fall soon', 'Recent moves were mostly up', 'The company is doing badly'],
        answer: 1,
        why: 'RSI only describes recent moves. What comes next is not in it.',
      },
    ],
    tryIt: { text: 'Find a time when RSI went above 70. What did the price do afterwards?', href: '/charts', label: 'Open the indicators' },
  },
];

export const getLesson = (id: string) => LESSONS.find((l) => l.id === id);

/** The rise needed to get back to where you were after a loss. Both are fractions. */
export const recoveryNeeded = (loss: number) => loss / (1 - loss);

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
