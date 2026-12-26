import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const money = (n: number) => usd.format(n);

export const signedMoney = (n: number) => (n > 0 ? '+' : '') + usd.format(n);

export const percent = (fraction: number, digits = 2) => `${(fraction * 100).toFixed(digits)}%`;

export const signedPercent = (fraction: number, digits = 2) =>
  (fraction > 0 ? '+' : '') + percent(fraction, digits);

/** 48,200,000 as 48.2M. */
export const compact = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const shareCount = (n: number) =>
  n.toLocaleString('en-US', { maximumFractionDigits: 4 });

/** Exchange time, so a visitor in any time zone sees when the price is really from. */
export const marketTime = (ms: number) =>
  new Date(ms).toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }) + ' ET';
