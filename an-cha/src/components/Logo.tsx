/**
 * Brand lockup built from the ORIGINAL logo file (emblem + wordmark cut out of
 * the brand's artwork, never redrawn), stacked as in the original: emblem on
 * top, "An cha / 安茶" below. Source assets live in public/brand/.
 */
export default function Logo({
  line,
  light = false,
  showLine = true,
  size = 'md',
}: {
  line: string;
  light?: boolean;
  showLine?: boolean;
  size?: 'md' | 'lg';
}) {
  const big = size === 'lg';
  return (
    <span className="flex items-center gap-4">
      <span className="flex flex-col items-center">
        <img src="/brand/emblem.webp" alt="" width={256} height={256} className={big ? 'h-16 w-16' : 'h-10 w-10 md:h-12 md:w-12'} />
        <img src="/brand/wordmark.webp" alt="An cha 安茶" width={324} height={160} className={`${big ? 'mt-1.5 h-12' : 'mt-1 h-7 md:h-9'} w-auto`} />
      </span>
      {showLine ? (
        <span className={`hidden whitespace-nowrap border-l pl-4 text-[12px] uppercase tracking-[0.14em] lg:block ${light ? 'border-cream/25 text-leaf' : 'border-gold/40 text-[#7A5B1E]'}`}>
          {line}
        </span>
      ) : null}
    </span>
  );
}
