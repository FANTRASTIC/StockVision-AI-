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

/** One card in a lesson. Each holds a single idea, or something to do. `now` is the same idea to try with real prices beside it. */
export type LessonCard = { now: string } & (
  | { kind: 'idea'; title: string; text: string }
  | { kind: 'flip'; term: TermKey }
  | ({ kind: 'choice' } & Choice)
  | { kind: 'moves' }
  | { kind: 'zoom' }
  | { kind: 'spread' }
  | { kind: 'recover' }
  | { kind: 'sort'; reasons: { text: string; checkable: boolean; why: string }[] }
);

export type Lesson = {
  id: string;
  title: string;
  /** What the reader can do afterwards. */
  promise: string;
  /** The last card is always a question. Answering it finishes the lesson. */
  cards: LessonCard[];
};

export const LESSONS: Lesson[] = [
  {
    id: 'what-is-a-stock',
    title: 'What you own when you buy a stock',
    promise: 'Say what a stock is, and where a gain comes from.',
    cards: [
      { kind: 'idea', title: 'You own a tiny piece', text: 'Buy one share of a coffee company and a small part of its shops, its brand and its future profits is yours.', now: 'Pick a company you know and see how much of a share $100 gets you.' },
      { kind: 'flip', term: 'share', now: 'Set the amount to $50. You still own part of a share.' },
      { kind: 'idea', title: 'The price is an argument', text: 'It moves because people keep changing their minds about what the company’s future is worth. Sometimes it moves for no clear reason.', now: 'Drag the price up and down. Your number of shares stays the same.' },
      { kind: 'idea', title: 'Two ways to earn', text: 'You sell for more than you paid, or the company pays you cash along the way. Sell for less than you paid, and you lose money.', now: 'Drag the price down until your gain turns into a loss.' },
      { kind: 'flip', term: 'dividend', now: 'The gain here leaves out dividends. They would come on top.' },
      {
        now: 'Drag the price up, then look at the cash line.',
        kind: 'choice',
        question: 'You buy a share for $50 and it is now worth $60. You haven’t sold. What do you have?',
        options: ['$10 in cash', 'A $10 gain on paper', 'A $10 dividend'],
        answer: 1,
        why: 'The gain becomes cash only when you sell. Until then, the price can still fall back.',
      },
    ],
  },
  {
    id: 'reading-a-price',
    title: 'How to read a price and a chart',
    promise: 'Tell a big move from a small one.',
    cards: [
      { kind: 'idea', title: 'The big number is the last deal', text: 'It is the price in the latest trade. The change beside it shows how far that is from the previous close.', now: 'Find the last price, then the change beside it.' },
      { kind: 'flip', term: 'close', now: 'Check the sum: last price minus previous close is the change.' },
      { kind: 'moves', now: 'Switch between two companies. Compare the percentages, not the dollars.' },
      { kind: 'zoom', now: 'Go from 1D to 5Y. Does your impression change?' },
      {
        now: 'Look at the sum again if you’re unsure.',
        kind: 'choice',
        question: 'A price shows “+2%” during the day. Compared with what?',
        options: ['The first price this morning', 'The last price of the trading day before', 'The price a year ago'],
        answer: 1,
        why: 'Today’s change is always measured from the previous close.',
      },
    ],
  },
  {
    id: 'spread-your-money',
    title: 'Why you shouldn’t bet on one company',
    promise: 'See what spreading your money does to a bad day.',
    cards: [
      { kind: 'idea', title: 'Any company can have a terrible year', text: 'Even a famous one. If all your money is in it, you have that terrible year too.', now: 'Keep one company and read its biggest fall.' },
      { kind: 'spread', now: 'Add a second company from a different business.' },
      { kind: 'flip', term: 'diversification', now: 'Add two more and watch the biggest fall change.' },
      { kind: 'flip', term: 'fund', now: 'Choose only the S&P 500 fund. That is about 500 companies at once.' },
      { kind: 'idea', title: 'The trade-off', text: 'A fund with hundreds of companies rarely wins big. One company failing barely shows in it, though the whole market can still fall.', now: 'Compare the fund’s year with the best single company’s year.' },
      {
        now: 'Try three tech companies, then three that differ.',
        kind: 'choice',
        question: 'Which portfolio is spread out best?',
        options: ['Three chip companies', 'One large tech company', 'A bank, a food company and a fund'],
        answer: 2,
        why: 'They earn money in different ways, so one problem is less likely to hit all of them.',
      },
    ],
  },
  {
    id: 'size-before-price',
    title: 'Decide how much you can lose first',
    promise: 'Work out a possible loss before you buy.',
    cards: [
      { kind: 'idea', title: 'Swap the question', text: 'Beginners ask how much they can make. Ask how much you can lose and still be fine.', now: 'Enter an amount and read the last line first.' },
      { kind: 'idea', title: 'Do the sum before you buy', text: 'Put $1,000 into a stock that could fall 30%, and you are accepting a possible $300 loss.', now: 'Find a company whose biggest fall would cost you more than you’d accept.' },
      { kind: 'recover', now: 'Read a real biggest fall here, then drag the card to about the same number.' },
      { kind: 'flip', term: 'drawdown', now: 'The last line is this stock’s drawdown over the past two years.' },
      {
        now: 'Compare Coca-Cola with NVIDIA. Which one could you sit through?',
        kind: 'choice',
        question: 'A stock falls from $100 to $80. How much must it rise to reach $100 again?',
        options: ['20%', '25%', '80%'],
        answer: 1,
        why: 'It needs $20 more, and $20 is 25% of $80.',
      },
    ],
  },
  {
    id: 'write-the-reason',
    title: 'Write down why, before you buy',
    promise: 'Tell a real reason from a hunch.',
    cards: [
      { kind: 'idea', title: 'Memory is kind to us', text: 'After a stock rises, we remember being sure. After it falls, we remember having doubts. A note from that day keeps you honest.', now: 'Write one reason for buying a company you know.' },
      {
        now: 'Use what you just sorted: name something you can look up.',
        kind: 'sort',
        reasons: [
          { text: 'More people pay for its streaming service each quarter', checkable: true, why: 'The company publishes that number.' },
          { text: 'I have a good feeling about it', checkable: false, why: 'A feeling can’t turn out true or false.' },
          { text: 'It opened 200 new shops this year', checkable: true, why: 'You can look up how many opened, and how they did.' },
          { text: 'My friend says it will double', checkable: false, why: 'It doesn’t say why, so there is nothing to look up.' },
        ],
      },
      { kind: 'flip', term: 'chasing', now: 'If your reason is only that the price rose, write another one.' },
      { kind: 'idea', title: 'Read it again when you sell', text: 'If you made money but the reason was wrong, you were lucky. Luck is a poor plan.', now: 'Add what you would check, and when.' },
      {
        now: 'Get all three marks, then use your reason in a practice trade.',
        kind: 'choice',
        question: 'Which reason can you check later?',
        options: ['It can’t go any lower', 'Everybody is talking about it', 'Its sales grew each quarter this year'],
        answer: 2,
        why: 'Sales are published every quarter, so you can see whether they kept growing.',
      },
    ],
  },
  {
    id: 'beat-the-market',
    title: 'Are you doing better than doing nothing?',
    promise: 'Judge your result fairly.',
    cards: [
      { kind: 'idea', title: '5% feels good', text: 'If the whole market made 12% in the same time, your choices left you 7 points behind.', now: 'Pick a company and compare its year with the fund’s.' },
      { kind: 'flip', term: 'sp500', now: 'The thicker line is the S&P 500 fund.' },
      { kind: 'idea', title: 'Your honest yardstick', text: 'StockWise puts the same money into an S&P 500 fund on the same days as you. That is what the simple choice would have made.', now: 'Switch to five years. Is the answer the same?' },
      { kind: 'idea', title: 'It is hard to beat', text: 'Most professionals don’t manage it over many years. Practice money is a good way to find that out.', now: 'Look for companies that beat the fund. It is easy afterwards, and hard to know before.' },
      {
        now: 'Read the difference in points under the chart.',
        kind: 'choice',
        question: 'You gained 4% while the S&P 500 gained 9%. What does that mean?',
        options: ['You lost money', 'You did better than the market', 'A simple fund would have made you more'],
        answer: 2,
        why: 'You made money, but less than the simplest option would have made.',
      },
    ],
  },
  {
    id: 'indicators',
    title: 'What chart indicators can and can’t tell you',
    promise: 'Read RSI and MACD without being fooled.',
    cards: [
      { kind: 'idea', title: 'Sums done on the past', text: 'Indicators describe what a price has already done. They don’t know what happens next.', now: 'Turn a tool on and read what it says about today.' },
      { kind: 'flip', term: 'movingaverage', now: 'Show the averages. Is the price above or below them?' },
      { kind: 'flip', term: 'rsi', now: 'Show RSI and find a time above 70. What did the price do next?' },
      { kind: 'flip', term: 'macd', now: 'Show MACD and look for a place where the lines cross.' },
      { kind: 'idea', title: 'Overbought can stay overbought', text: 'People call an RSI above 70 “overbought”. Strong stocks can stay up there for weeks.', now: 'Look for a stretch where RSI stayed above 70.' },
      {
        now: 'Try another company. Do all three tools agree?',
        kind: 'choice',
        question: 'RSI is at 75. What do you know for sure?',
        options: ['The price will fall soon', 'Recent moves were mostly up', 'The company is doing badly'],
        answer: 1,
        why: 'RSI only describes recent moves. What comes next is not in it.',
      },
    ],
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
