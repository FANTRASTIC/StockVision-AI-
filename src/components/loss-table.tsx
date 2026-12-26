'use client';

import { Skeleton } from './motion';
import { Term } from './term';
import { Button } from './ui/button';
import { useHistory } from '@/hooks/use-market';
import { maxDrawdown, typicalDailyMove, worstStretch } from '@/lib/indicators';
import { money, percent } from '@/lib/utils';

/** What an amount would have gone through in this stock's past two years. */
export function LossTable({ ticker, dollars }: { ticker: string; dollars: number }) {
  const { points, loading, error, retry } = useHistory(ticker, '2Y');
  const closes = points.map((p) => p.close);

  const rows: { label: React.ReactNode; fall: number }[] = [
    { label: 'An ordinary bad day', fall: typicalDailyMove(closes) ?? 0 },
    { label: 'Its worst day', fall: -worstStretch(closes, 1) },
    { label: 'Its worst month', fall: -worstStretch(closes, 21) },
    { label: <Term k="drawdown">Its biggest fall</Term>, fall: -maxDrawdown(closes) },
  ];

  if (error) return <div className="space-y-3 text-sm text-muted-foreground"><p>{error}</p><Button size="sm" variant="outline" onClick={retry}>Try again</Button></div>;
  return (
    <dl className="divide-y text-sm">
      {rows.map((row, i) => (
        <div key={i} className="flex items-baseline justify-between gap-4 py-2">
          <dt>{row.label}</dt>
          <dd className="shrink-0 tabular-nums">
            {loading ? <Skeleton className="h-5 w-24" /> : (
              <><span className="font-semibold text-down">{money(-dollars * row.fall)}</span> <span className="inline-block w-14 text-right text-muted-foreground">{percent(row.fall, 1)}</span></>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
