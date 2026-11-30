'use client';

import { useEffect, useState } from 'react';

/**
 * Opening screen: the complete original An cha logo, shown on every full page
 * load/reload. Timing lives in CSS (globals.css, .splash*) so it also ends
 * without JS. Tap to skip.
 */
export default function Splash() {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setGone(true), 3000);
    return () => clearTimeout(t);
  }, []);

  if (gone) return null;

  return (
    <div className="splash" role="presentation" onClick={() => setGone(true)}>
      <div className="splash-inner">
        <img
          className="splash-logo"
          src="/brand/logo-original-960.webp"
          srcSet="/brand/logo-original-480.webp 480w, /brand/logo-original-960.webp 960w, /brand/logo-original-1200.webp 1200w"
          sizes="300px"
          alt="An cha 安茶 — Healthy Milk Tea. Eat less sugar! You're sweet enough already ♥"
          width={1200}
          height={1680}
        />
        <span className="splash-bar" aria-hidden />
      </div>
    </div>
  );
}
