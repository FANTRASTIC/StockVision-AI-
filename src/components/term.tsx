'use client';

import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { GLOSSARY, type TermKey } from '@/lib/learn';

/** A market word with its plain meaning one tap away. Works on touch, unlike a hover tooltip. */
export function Term({ k, children }: { k: TermKey; children?: React.ReactNode }) {
  const [name, meaning] = GLOSSARY[k];
  return (
    <Popover>
      <PopoverTrigger className="rounded-sm text-left underline decoration-current decoration-dotted underline-offset-4">
        {children ?? name}
      </PopoverTrigger>
      <PopoverContent className="font-body text-base font-normal tracking-normal">
        <p className="font-headline text-lg font-bold">{name}</p>
        <p className="mt-1 text-muted-foreground">{meaning}</p>
      </PopoverContent>
    </Popover>
  );
}
