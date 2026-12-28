import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const money = (n: number) => usd.format(n);

/** Nothing gained is neither a gain nor a loss, so zero has no sign and no color. */
const signed = (text: string, n: number) => (/[1-9]/.test(text) ? (n > 0 ? '+' : '') + text : text.replace('-', ''));

export const signedMoney = (n: number) => signed(usd.format(n), n);

/** The color for a gain or a loss, given the number as it is shown. */
export const tone = (shown: string) => (!/[1-9]/.test(shown) ? undefined : shown.startsWith('-') ? 'text-down' : 'text-up');

export const percent = (fraction: number, digits = 2) => `${(fraction * 100).toFixed(digits)}%`;

export const signedPercent = (fraction: number, digits = 2) => signed(percent(fraction, digits), fraction);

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
