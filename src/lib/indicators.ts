type Series = (number | null)[];

/** Average of the last `period` values. */
export function sma(values: number[], period: number): Series {
  let sum = 0;
  return values.map((v, i) => {
    sum += v;
    if (i >= period) sum -= values[i - period];
    return i >= period - 1 ? sum / period : null;
  });
}

/** Average that weights recent values more. Starts from a plain average. */
export function ema(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (values.length < period) return out;
  const k = 2 / (period + 1);
  let prev = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/**
 * Wilder's RSI. The first value needs `period` price changes, so it lands on index
 * `period`, seeded with their plain average. Seeding from zero skews the early values.
 */
export function rsi(closes: number[], period = 14): Series {
  const out: Series = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let gain = 0;
  let loss = 0;
  const value = () => (gain + loss === 0 ? 50 : (100 * gain) / (gain + loss));
  for (let i = 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    const up = Math.max(change, 0);
    const down = Math.max(-change, 0);
    if (i <= period) {
      gain += up / period;
      loss += down / period;
    } else {
      gain = (gain * (period - 1) + up) / period;
      loss = (loss * (period - 1) + down) / period;
    }
    if (i >= period) out[i] = value();
  }
  return out;
}

export function macd(closes: number[], fast = 12, slow = 26, signalPeriod = 9) {
  const fastLine = ema(closes, fast);
  const slowLine = ema(closes, slow);
  const line: Series = closes.map((_, i) => {
    const f = fastLine[i];
    const s = slowLine[i];
    return f === null || s === null ? null : f - s;
  });
  const start = line.findIndex((v) => v !== null);
  const signal: Series = new Array(closes.length).fill(null);
  if (start >= 0) {
    ema(line.slice(start) as number[], signalPeriod).forEach((v, i) => (signal[start + i] = v));
  }
  return { line, signal };
}

const dailyReturns = (closes: number[]) => closes.slice(1).map((c, i) => c / closes[i] - 1);

/** Standard deviation of daily moves: the size of an ordinary day's swing. */
export function typicalDailyMove(closes: number[]): number | null {
  const r = dailyReturns(closes);
  if (r.length < 20) return null;
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  return Math.sqrt(r.reduce((a, b) => a + (b - mean) ** 2, 0) / (r.length - 1));
}

/** Worst change over any `days` trading days, as a negative fraction (0 if it never fell). */
export function worstStretch(closes: number[], days: number): number {
  let worst = 0;
  for (let i = days; i < closes.length; i++) worst = Math.min(worst, closes[i] / closes[i - days] - 1);
  return worst;
}

/** Biggest fall from a high to a later low, as a negative fraction. */
export function maxDrawdown(closes: number[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const c of closes) {
    peak = Math.max(peak, c);
    worst = Math.min(worst, c / peak - 1);
  }
  return worst;
}
