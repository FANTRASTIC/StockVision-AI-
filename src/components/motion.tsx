'use client';

import { useEffect, useRef } from 'react';
import { animate, motion, MotionConfig, useReducedMotion } from 'motion/react';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Turns movement off for people who asked their device for less motion. */
export const MotionSettings = ({ children }: { children: React.ReactNode }) => (
  <MotionConfig reducedMotion="user" transition={{ duration: 0.35, ease: EASE }}>
    {children}
  </MotionConfig>
);

/* Four things move in StockWise: a card is dealt, a card turns over, a line is drawn, and your money counts to its new amount. */

/** Draws what is inside from left to right, the way time runs. */
export const Draw = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <motion.div initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: 0.7, ease: 'easeInOut' }} className={className}>
    {children}
  </motion.div>
);

/** Deals a card onto the page. */
export const Deal = ({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) => (
  <motion.div initial={{ opacity: 0, y: -36, rotate: -7 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.45, delay, ease: EASE }} className={className}>
    {children}
  </motion.div>
);

/** A number that counts to its new value, so a change after a trade is easy to see. */
export function Counting({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || shown.current === value) return;
    if (reduced) {
      shown.current = value;
      el.textContent = format(value);
      return;
    }
    const controls = animate(shown.current, value, {
      duration: 0.5,
      ease: 'easeOut',
      onUpdate: (n) => {
        shown.current = n;
        el.textContent = format(n);
      },
    });
    return () => controls.stop();
  }, [value, format, reduced]);

  // Rendered once with the first value. After that the effect owns the text.
  const first = useRef(format(value));
  return (
    <span className={className}>
      <span className="sr-only">{format(value)}</span>
      <span ref={ref} aria-hidden suppressHydrationWarning>{first.current}</span>
    </span>
  );
}

export const Skeleton = ({ className }: { className?: string }) => (
  <span aria-hidden className={`block animate-pulse rounded-md bg-muted ${className ?? ''}`} />
);
