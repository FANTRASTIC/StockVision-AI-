/** The picture on each lesson's card. Each one is the lesson's idea, drawn. */
const line = 'hsl(var(--foreground))';
const faint = 'hsl(var(--muted-foreground))';
const accent = 'hsl(var(--signal))';

const path = (ys: number[], x0 = 0, x1 = 100) => ys.map((y, i) => `${i ? 'L' : 'M'}${(x0 + (i / (ys.length - 1)) * (x1 - x0)).toFixed(1)} ${y}`).join('');

const ART: Record<string, React.ReactNode> = {
  // One square out of a hundred: a share of a company.
  'what-is-a-stock': Array.from({ length: 100 }, (_, i) => {
    const mine = i === 63;
    return <rect key={i} x={6 + (i % 10) * 9} y={6 + Math.floor(i / 10) * 9} width="7" height="7" fill={mine ? accent : 'none'} stroke={mine ? accent : faint} strokeWidth="0.6" />;
  }),
  // A price against the previous close.
  'reading-a-price': <><path d="M0 62H100" stroke={accent} strokeDasharray="3 3" /><path d={path([62, 55, 60, 48, 52, 40, 46, 30, 36, 26, 32, 20])} stroke={line} strokeWidth="1.8" /></>,
  // Many companies, and the calmer line they make together.
  'spread-your-money': <>
    {[[50, 38, 44, 20, 28, 8], [50, 60, 52, 70, 78, 92], [50, 44, 62, 58, 40, 46], [50, 66, 58, 48, 66, 60], [50, 42, 34, 52, 46, 26]].map((ys, i) => <path key={i} d={path(ys)} stroke={faint} strokeWidth="0.8" />)}
    <path d={path([50, 50, 50, 49.6, 51.6, 46.4])} stroke={accent} strokeWidth="2.4" />
  </>,
  // A fall, and the steeper climb back.
  'size-before-price': <><path d="M0 22H100" stroke={faint} strokeDasharray="3 3" strokeWidth="0.8" /><path d={path([22, 30, 27, 48, 56, 82], 0, 58)} stroke={line} strokeWidth="1.8" /><path d="M58 82L100 22" stroke={accent} strokeWidth="1.8" strokeDasharray="4 3" /></>,
  // A note to yourself.
  'write-the-reason': <>{[84, 92, 70, 88].map((w, i) => <path key={i} d={`M8 ${24 + i * 14}H${w}`} stroke={line} strokeWidth="1.6" />)}<path d="M8 80H44" stroke={accent} strokeWidth="1.6" /></>,
  // You, and the line that did nothing.
  'beat-the-market': <><path d={path([80, 74, 76, 64, 60, 52, 46, 36, 30, 20])} stroke={accent} strokeWidth="2" /><path d={path([80, 66, 78, 58, 70, 62, 72, 54, 60, 48])} stroke={line} strokeWidth="1.8" /></>,
  // A score that swings between its two limits.
  indicators: <><path d="M0 30H100M0 70H100" stroke={accent} strokeDasharray="3 3" /><path d={path([58, 44, 34, 24, 20, 32, 50, 66, 78, 74, 60, 42, 28, 36])} stroke={line} strokeWidth="1.8" /></>,
};

export const LessonArt = ({ id, className }: { id: string; className?: string }) => (
  <svg viewBox="0 0 100 100" fill="none" strokeLinejoin="round" aria-hidden className={className}>{ART[id]}</svg>
);
