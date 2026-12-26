export type Quote = {
  ticker: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  /** When the exchange last reported this price, in ms. */
  asOf: number;
  open: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  yearHigh: number | null;
  yearLow: number | null;
  volume: number | null;
  /** Daily closing prices of the past month, oldest first. They draw the small charts. */
  month: number[];
};

export type PricePoint = { t: number; close: number };

export const RANGES = ['1D', '5D', '1M', '6M', 'YTD', '1Y', '5Y', 'Max'] as const;
export type ChartRange = (typeof RANGES)[number];
/** 2Y is not a button: the indicators and risk numbers use it. */
export type HistoryRange = ChartRange | '2Y';
