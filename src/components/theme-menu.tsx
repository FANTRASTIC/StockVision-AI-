'use client';

import { useEffect, useState } from 'react';
import { Moon, Palette, Sun } from '@phosphor-icons/react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { PALETTE_KEY, PALETTES, THEME_KEY, type PaletteId } from '@/lib/theme';
import { cn } from '@/lib/utils';

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Lasts until the page closes.
  }
}

/** Five color themes, each in dark and light. Changes at once, so people can judge by eye. */
export function ThemeMenu() {
  const [palette, setPalette] = useState<PaletteId>('forest');
  const [light, setLight] = useState(false);
  useEffect(() => {
    const { palette, theme } = document.documentElement.dataset;
    setPalette(PALETTES.find((p) => p.id === palette)?.id ?? 'forest');
    setLight(theme === 'light');
  }, []);

  const pick = (id: PaletteId) => {
    if (id === 'forest') delete document.documentElement.dataset.palette;
    else document.documentElement.dataset.palette = id;
    setPalette(id);
    save(PALETTE_KEY, id);
  };
  const shine = (on: boolean) => {
    if (on) document.documentElement.dataset.theme = 'light';
    else delete document.documentElement.dataset.theme;
    setLight(on);
    save(THEME_KEY, on ? 'light' : 'dark');
  };

  return (
    <Popover>
      <PopoverTrigger className="flex h-10 items-center gap-1.5 rounded-full px-3 font-medium transition-colors hover:bg-muted sm:px-4">
        <Palette size={20} aria-hidden /> Theme
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={16} aria-label="Theme" className="p-2">
        <div role="group" aria-label="Color">
          {PALETTES.map(({ id, name, note, ground, metal }) => (
            <button key={id} type="button" aria-pressed={id === palette} onClick={() => pick(id)} className={cn('flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-secondary', id === palette && 'bg-secondary')}>
              <span aria-hidden className="h-8 w-8 shrink-0 rounded-full border border-input" style={{ background: `linear-gradient(135deg, ${ground} 58%, ${metal} 58%)` }} />
              <span className="leading-tight">
                <span className="block font-semibold">{name}</span>
                <span className="block text-sm text-popover-foreground/75">{note}</span>
              </span>
            </button>
          ))}
        </div>
        <div role="group" aria-label="Brightness" className="mt-2 grid grid-cols-2 gap-1 border-t pt-2">
          {[false, true].map((on) => (
            <button key={String(on)} type="button" aria-pressed={light === on} onClick={() => shine(on)} className={cn('flex items-center justify-center gap-2 rounded-md py-2.5 font-medium transition-colors hover:bg-secondary', light === on && 'bg-secondary')}>
              {on ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />} {on ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
