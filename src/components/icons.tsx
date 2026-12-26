import type { SVGProps } from 'react';
import type { SuitId } from '@/lib/stocks';

type Props = SVGProps<SVGSVGElement>;

/** Two cards, with the front one rising. */
export const Logo = (props: Props) => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden {...props}>
    <rect x="4" y="6" width="15" height="21" rx="3" transform="rotate(-12 11.5 16.5)" fill="hsl(var(--marigold))" />
    <rect x="12" y="5" width="16" height="22" rx="3" fill="hsl(var(--felt-foreground))" />
    <path d="m15.5 20 3.5-4 2.5 2 3.5-6" stroke="hsl(var(--felt))" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SHAPES: Record<SuitId, React.ReactNode> = {
  // A chip
  tech: <path d="M5 5h10v10H5zM7 2v3M10 2v3M13 2v3M7 15v3M10 15v3M13 15v3M2 7h3M2 10h3M2 13h3M15 7h3M15 10h3M15 13h3" fillRule="evenodd" />,
  // A bag
  everyday: <path d="M4 7h12l1 11H3zM7 8V5a3 3 0 0 1 6 0v3" />,
  // A coin
  money: <><circle cx="10" cy="10" r="8" /><path d="M10 5.5v9" stroke="hsl(var(--card))" /></>,
  // A factory
  industry: <path d="M2.5 17.5V9l5 3V9l5 3V3h3l1.5 14.5z" />,
  // A cross
  health: <path d="M7.5 2.5h5v5h5v5h-5v5h-5v-5h-5v-5h5z" />,
  // Many slices, one circle
  fund: <><circle cx="10" cy="10" r="8" /><path d="M10 2v16M2 10h16M4.3 4.3l11.4 11.4M15.7 4.3 4.3 15.7" stroke="hsl(var(--card))" /></>,
};

export const Suit = ({ suit, ...props }: { suit: SuitId } & Props) => (
  <svg viewBox="0 0 20 20" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden {...props}>
    {SHAPES[suit]}
  </svg>
);

/** The engraved rosette on old share certificates, used as the back of every lesson card. */
export const Rosette = ({ petals, ...props }: { petals: number } & Props) => (
  <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden {...props}>
    {Array.from({ length: petals }, (_, i) => (
      <ellipse key={i} rx="92" ry={18 + (petals % 5) * 5} transform={`rotate(${(i * 180) / petals})`} />
    ))}
    <circle r="96" />
    <circle r="22" fill="currentColor" stroke="none" />
  </svg>
);
