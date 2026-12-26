import type { SVGProps } from 'react';

/** A card with a price line on it. */
export const Logo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden {...props}>
    <rect x="6" y="3" width="20" height="26" rx="5" fill="hsl(var(--primary))" />
    <path d="M6 21l5-4 4 3 5-9 6-3" stroke="hsl(var(--primary-foreground))" strokeWidth="2.5" strokeLinejoin="bevel" />
  </svg>
);
