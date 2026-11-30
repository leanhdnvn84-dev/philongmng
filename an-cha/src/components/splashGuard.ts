export const SPLASH_KEY = 'ancha-splash-seen';

/** Runs before first paint: hides the splash if it was already shown this session or motion is reduced. */
export const splashGuard = `try{if(sessionStorage.getItem('${SPLASH_KEY}')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('no-splash')}catch(e){}`;
