'use client';

import { CheckCircle, Info, Warning } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import type { Feedback } from '@/lib/portfolio';

const ICON = {
  good: { Icon: CheckCircle, color: 'text-up', word: 'Good' },
  watch: { Icon: Warning, color: 'text-warn', word: 'Watch out' },
  info: { Icon: Info, color: 'text-muted-foreground', word: 'Good to know' },
};

/** `dealt` brings the points in one at a time, so each gets read. */
export function FeedbackList({ items, dealt = false }: { items: Feedback[]; dealt?: boolean }) {
  return (
    <ul className="space-y-4">
      {items.map((item, i) => {
        const { Icon, color, word } = ICON[item.tone];
        return (
          <motion.li
            key={item.title}
            initial={dealt ? { opacity: 0, x: 24 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: dealt ? 0.15 + i * 0.18 : 0 }}
            className="flex gap-3 text-sm"
          >
            <Icon size={20} weight="fill" className={`shrink-0 ${color}`} aria-label={word} />
            <div>
              <p className="font-semibold">{item.title}</p>
              <p className="text-muted-foreground">{item.detail}</p>
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}
