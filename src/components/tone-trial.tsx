'use client';

import { useEffect, useState } from 'react';
import { TONE_KEY } from '@/lib/theme';
import { chip } from './ui/chip';

const TONES = { evergreen: 'Evergreen', midnight: 'Midnight', plum: 'Plum' } as const;
type Tone = keyof typeof TONES;

/** Temporary: lets us choose the app's color by eye. app/tones.css says how to take it out. */
export function ToneTrial() {
  const [tone, setTone] = useState<Tone>('evergreen');
  useEffect(() => setTone((document.documentElement.dataset.tone as Tone) ?? 'evergreen'), []);

  const choose = (next: Tone) => {
    if (next === 'evergreen') delete document.documentElement.dataset.tone;
    else document.documentElement.dataset.tone = next;
    setTone(next);
    try {
      localStorage.setItem(TONE_KEY, next);
    } catch {
      // Lasts until the page closes.
    }
  };

  return (
    <div role="group" aria-label="Try a tone" className="mx-auto flex max-w-[88rem] items-center gap-1.5 px-4 pt-3 text-sm lg:px-8">
      <span className="mr-2 whitespace-nowrap text-muted-foreground">Try a tone</span>
      {(Object.keys(TONES) as Tone[]).map((t) => (
        <button key={t} type="button" aria-pressed={t === tone} onClick={() => choose(t)} className={chip(t === tone, 'px-3 py-1')}>{TONES[t]}</button>
      ))}
    </div>
  );
}
