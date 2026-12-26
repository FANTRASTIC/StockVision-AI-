'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from '@phosphor-icons/react';
import { THEME_KEY } from '@/lib/theme';

export function ThemeSwitch() {
  const [light, setLight] = useState(false);
  useEffect(() => setLight(document.documentElement.dataset.theme === 'light'), []);

  const toggle = () => {
    const next = light ? 'dark' : 'light';
    if (light) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = 'light';
    setLight(!light);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Lasts until the page closes.
    }
  };

  return (
    <button type="button" onClick={toggle} aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-muted">
      {light ? <Moon size={20} aria-hidden /> : <Sun size={20} aria-hidden />}
    </button>
  );
}
