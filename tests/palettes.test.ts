import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { PALETTES } from '@/lib/theme';

const css = readFileSync('src/app/globals.css', 'utf8') + readFileSync('src/app/palettes.css', 'utf8');

/** Reads a token block by the first line of its selector. */
function tokens(selector: string) {
  const from = css.indexOf(`${selector},`);
  expect(from, selector).toBeGreaterThan(-1);
  const body = css.slice(css.indexOf('{', from), css.indexOf('}', from));
  return Object.fromEntries([...body.matchAll(/--([\w-]+): ([\d.]+) ([\d.]+)% ([\d.]+)%/g)].map(([, name, h, s, l]) => [name, luminance(+h, +s / 100, +l / 100)]));
}

function luminance(h: number, s: number, l: number) {
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
}
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const root = (id: string) => (id === 'forest' ? ':root' : `:root[data-palette='${id}']`);
it.each(PALETTES.flatMap(({ id }) => [[id, 'dark', root(id)], [id, 'light', `${root(id)}[data-theme='light']`]]))('%s in the %s can be read', (_, __, selector) => {
  const t = tokens(selector);
  for (const ground of ['background', 'card']) {
    for (const text of ['foreground', 'muted-foreground', 'signal', 'up', 'down']) {
      expect(contrast(t[text], t[ground]), `${text} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(t.input, t[ground]), `field edge on ${ground}`).toBeGreaterThanOrEqual(3);
  }
  for (const gold of ['primary', 'gilt-from', 'gilt-to']) expect(contrast(t['primary-foreground'], t[gold]), gold).toBeGreaterThanOrEqual(4.5);
});
