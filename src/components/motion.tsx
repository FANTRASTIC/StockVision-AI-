'use client';

import { motion, MotionConfig } from 'motion/react';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Turns movement off for people who asked their device for less motion. */
export const MotionSettings = ({ children }: { children: React.ReactNode }) => (
  <MotionConfig reducedMotion="user" transition={{ duration: 0.35, ease: EASE }}>
    {children}
  </MotionConfig>
);

/* Only three things move in StockWise: a card is dealt, a card turns over, and a line is drawn. */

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

export const Skeleton = ({ className }: { className?: string }) => (
  <span aria-hidden className={`block animate-pulse rounded-sm bg-muted ${className ?? ''}`} />
);
