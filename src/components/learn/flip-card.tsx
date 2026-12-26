'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/** A card with the word on the front and its meaning on the back. */
export function FlipCard({ front, back, className, large = false }: { front: string; back: string; className?: string; large?: boolean }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setFlipped(!flipped)}
      className={cn('block w-full rounded-lg text-left [perspective:1200px]', className)}
    >
      <motion.span
        className="relative block h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
      >
        <span aria-hidden={flipped} className={cn(FACE, 'bg-card text-card-foreground', large ? 'p-8' : 'p-4')}>
          <span className={cn('text-balance font-headline font-bold', large ? 'text-4xl' : 'text-xl')}>{front}</span>
          <span className={cn('text-muted-foreground', large ? 'text-base' : 'text-xs')}>Tap to turn over</span>
        </span>
        <span aria-hidden={!flipped} className={cn(FACE, 'border-marigold bg-marigold text-foreground [transform:rotateY(180deg)]', large ? 'p-8' : 'p-4')}>
          <span className={cn('leading-snug', large ? 'text-2xl font-medium' : 'text-sm')}>{back}</span>
          <span className={cn('font-headline font-bold', large ? 'text-base' : 'text-xs')}>{front}</span>
        </span>
      </motion.span>
    </button>
  );
}

const FACE = 'absolute inset-0 flex flex-col justify-between rounded-lg border [backface-visibility:hidden]';
