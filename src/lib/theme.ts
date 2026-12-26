export const THEME_KEY = 'stockwise.theme';

/** Runs before the first paint, so a saved light theme never flashes dark. Dark needs no attribute. */
export const THEME_SCRIPT = `try{if(localStorage.getItem('${THEME_KEY}')==='light')document.documentElement.dataset.theme='light'}catch(e){}`;
