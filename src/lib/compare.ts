import { maxDrawdown } from './indicators';
import type { PricePoint } from './market/types';

/** Prices restated so that the first one is 100, which makes different companies comparable. */
export const from100 = (closes: number[]) => closes.map((c) => (c / closes[0]) * 100);

export type Compared = { change: number; fall: number; line: number[] };

const measure = (line: number[]): Compared => ({ change: line[line.length - 1] / line[0] - 1, fall: -maxDrawdown(line), line });

/**
 * Each stock on its own, and the same money split equally between all of them on the first
 * day and then left alone. Lines are cut to the length that all of them have.
 */
export function compare(history: Record<string, Pick<PricePoint, 'close'>[]>) {
  const closes = Object.fromEntries(Object.entries(history).map(([name, points]) => [name, points.map((p) => p.close)]));
  const names = Object.keys(closes);
  if (names.length === 0) return null;
  const length = Math.min(...names.map((n) => closes[n].length));
  if (length < 2) return null;
  const single: Record<string, Compared> = Object.fromEntries(names.map((n) => [n, measure(from100(closes[n].slice(-length)))]));
  const mix = Array.from({ length }, (_, i) => names.reduce((sum, n) => sum + single[n].line[i], 0) / names.length);
  return { single, mix: measure(mix) };
}
