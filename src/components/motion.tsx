'use client';

import { animate, MotionConfig, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

/** Turns movement off for people who asked their device for less motion. */
export const MotionSettings = ({ children }: { children: React.ReactNode }) => (
  <MotionConfig reducedMotion="user" transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
    {children}
  </MotionConfig>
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
      duration: 0.6,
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
  <span aria-hidden className={`block animate-pulse rounded-sm bg-muted ${className ?? ''}`} />
);
