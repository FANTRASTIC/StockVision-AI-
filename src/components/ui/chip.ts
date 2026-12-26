import { cn } from '@/lib/utils';

/** A small pill to choose with. The chosen one is filled with the text color, so the accent stays for actions. */
export const chip = (on: boolean, className?: string) =>
  cn('rounded-full px-4 py-2 text-sm font-medium transition-colors', on ? 'bg-foreground text-background' : 'bg-secondary hover:bg-border', className);
