'use client';

import { useEffect, useState } from 'react';

import { SPLASH_KEY as KEY } from './splashGuard';

/**
 * Opening screen built from the original An cha logo pieces.
 * Timing lives in CSS (globals.css, .splash*) so it also finishes without JS.
 * Shown once per browser session; tap to skip; skipped for reduced motion.
 */
export default function Splash() {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* storage blocked: splash still ends on its own timer */
    }
    const t = setTimeout(() => setGone(true), 3000);
    return () => clearTimeout(t);
  }, []);

  if (gone) return null;

  return (
    <div className="splash" role="presentation" onClick={() => setGone(true)}>
      <div className="splash-inner">
        <img className="splash-emblem" src="/brand/emblem.webp" alt="" width={256} height={256} />
        <img className="splash-wordmark" src="/brand/wordmark.webp" alt="An cha 安茶" width={324} height={160} />
        <img
          className="splash-lines"
          src="/brand/lines.webp"
          alt="Healthy Milk Tea. Eat less sugar! You're sweet enough already ♥"
          width={900}
          height={162}
        />
        <span className="splash-bar" aria-hidden />
      </div>
    </div>
  );
}

