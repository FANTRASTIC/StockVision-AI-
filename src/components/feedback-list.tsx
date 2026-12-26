import { CheckCircle, Info, Warning } from '@phosphor-icons/react';
import type { Feedback } from '@/lib/portfolio';

// Green and red are kept for gains and losses, so these differ by shape and by the accent color.
const ICON = {
  good: { Icon: CheckCircle, color: 'text-foreground', word: 'Good' },
  watch: { Icon: Warning, color: 'text-signal', word: 'Watch out' },
  info: { Icon: Info, color: 'text-muted-foreground', word: 'Good to know' },
};

export const FeedbackList = ({ items }: { items: Feedback[] }) => (
  <ul className="divide-y">
    {items.map((item) => {
      const { Icon, color, word } = ICON[item.tone];
      return (
        <li key={item.title} className="flex gap-3 py-3 first:pt-0 last:pb-0">
          <Icon size={20} weight={item.tone === 'watch' ? 'fill' : 'regular'} className={`mt-0.5 shrink-0 ${color}`} aria-label={word} />
          <div>
            <p className="font-semibold leading-snug">{item.title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{item.detail}</p>
          </div>
        </li>
      );
    })}
  </ul>
);
