import { cn } from '@/lib/utils';

const W = 100;
const H = 40;

/** A price line without axes. `mark` draws one price across it, like the one you paid. */
export function Spark({ points, mark, className, width = 1.5 }: { points: number[]; mark?: number; className?: string; width?: number }) {
  if (points.length < 2) return <span className={cn('block', className)} aria-hidden />;
  const all = mark === undefined ? points : [...points, mark];
  const min = Math.min(...all);
  const span = Math.max(...all) - min || 1;
  const y = (p: number) => H - 2 - ((p - min) / span) * (H - 4);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * W).toFixed(2)} ${y(p).toFixed(2)}`).join('');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={cn('block', className)} fill="none" aria-hidden>
      {mark !== undefined && <path d={`M0 ${y(mark)}H${W}`} stroke="hsl(var(--signal))" strokeWidth="1.5" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />}
      <path d={d} stroke="currentColor" strokeWidth={width} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
