/**
 * Brand lockup built from the ORIGINAL logo file (emblem + wordmark cut out of
 * the brand's artwork, never redrawn). Source assets live in public/brand/.
 */
export default function Logo({ line, light = false, showLine = true }: { line: string; light?: boolean; showLine?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <img src="/brand/emblem.webp" alt="" width={256} height={256} className="h-11 w-11 md:h-12 md:w-12" />
      <img src="/brand/wordmark.webp" alt="An cha 安茶" width={324} height={160} className="h-10 w-auto md:h-11" />
      {showLine ? (
        <span className={`hidden whitespace-nowrap border-l pl-3 text-[12px] uppercase tracking-[0.14em] lg:block ${light ? 'border-cream/25 text-leaf' : 'border-gold/40 text-[#7A5B1E]'}`}>
          {line}
        </span>
      ) : null}
    </span>
  );
}
