export const THEME_KEY = 'stockwise.theme';
export const PALETTE_KEY = 'stockwise.palette';

/** The color themes. `ground` and `metal` paint the sample in the menu; the rest is in palettes.css. */
export const PALETTES = [
  { id: 'forest', name: 'Forest', note: 'Green and brass', ground: '#17382B', metal: '#C5A059' },
  { id: 'oxblood', name: 'Oxblood', note: 'Wine red and rose gold', ground: '#4A1720', metal: '#C98F7A' },
  { id: 'sapphire', name: 'Sapphire', note: 'Royal navy and champagne', ground: '#16294D', metal: '#EDD9A8' },
  { id: 'aubergine', name: 'Aubergine', note: 'Deep purple and antique gold', ground: '#38203F', metal: '#BE9A4E' },
  { id: 'espresso', name: 'Espresso', note: 'Dark brown and copper', ground: '#3A271D', metal: '#C17E50' },
] as const;

export type PaletteId = (typeof PALETTES)[number]['id'];

/** Runs before the first paint, so a saved theme never flashes. Forest in the dark needs no attribute. */
export const THEME_SCRIPT = `try{var d=document.documentElement.dataset,p=localStorage.getItem('${PALETTE_KEY}');if(localStorage.getItem('${THEME_KEY}')==='light')d.theme='light';if(${JSON.stringify(PALETTES.slice(1).map((p) => p.id))}.indexOf(p)>=0)d.palette=p}catch(e){}`;
