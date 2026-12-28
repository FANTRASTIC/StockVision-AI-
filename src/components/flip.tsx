'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/** A card with two sides. The back wears the opposite theme, so you can see that it turned. */
export function Flip({ front, back, className, faceClassName }: { front: React.ReactNode; back: React.ReactNode; className?: string; faceClassName?: string }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button type="button" onClick={() => setFlipped(!flipped)} className={cn('group block w-full rounded-lg text-left [perspective:1200px]', className)}>
      <motion.span
        className="relative block h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
      >
        <span aria-hidden={flipped} className={cn(FACE, 'transition-colors group-hover:border-signal', faceClassName)}>{front}</span>
        <span aria-hidden={!flipped} className={cn(FACE, 'inverse [transform:rotateY(180deg)]', faceClassName)}>{back}</span>
      </motion.span>
    </button>
  );
}

const FACE = 'absolute inset-0 flex flex-col overflow-hidden rounded-lg border bg-card text-foreground [backface-visibility:hidden]';
