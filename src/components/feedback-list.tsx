import { CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { Feedback } from '@/lib/portfolio';

const ICON = {
  good: { Icon: CircleCheck, color: 'text-up', word: 'Good' },
  watch: { Icon: TriangleAlert, color: 'text-warn', word: 'Watch out' },
  info: { Icon: Info, color: 'text-muted-foreground', word: 'Good to know' },
};

export function FeedbackList({ items }: { items: Feedback[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const { Icon, color, word } = ICON[item.tone];
        return (
          <li key={item.title} className="flex gap-3 text-sm">
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${color}`} aria-label={word} />
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-muted-foreground">{item.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
