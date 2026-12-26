export const THEME_KEY = 'stockwise.theme';
export const TONE_KEY = 'stockwise.tone';

/** Runs before the first paint, so a saved choice never flashes. Dark evergreen needs no attribute. */
export const THEME_SCRIPT = `try{var d=document.documentElement.dataset,t=localStorage.getItem('${TONE_KEY}');if(localStorage.getItem('${THEME_KEY}')==='light')d.theme='light';if(t==='midnight'||t==='plum')d.tone=t}catch(e){}`;
