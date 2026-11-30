/**
 * PLACEHOLDER MARK. Replace with the brand's original logo file
 * (public/brand/logo.svg) — do not redraw the deer logo.
 */
export default function Logo({ line, light = false }: { line: string; light?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span
        aria-hidden
        className="grid h-11 w-11 place-items-center rounded-full bg-gold text-[22px] leading-none text-cream"
        style={{ fontFamily: 'var(--font-zh)' }}
      >
        安
      </span>
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[26px] font-semibold ${light ? 'text-champagne' : 'text-gold'}`}>
          An cha <span style={{ fontFamily: 'var(--font-zh)' }}>安茶</span>
        </span>
        <span className={`mt-1 text-[11px] tracking-[0.08em] ${light ? 'text-leaf' : 'text-bark/60'}`}>{line}</span>
      </span>
    </span>
  );
}
