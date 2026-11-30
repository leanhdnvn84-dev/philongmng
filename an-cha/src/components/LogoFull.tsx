/** The complete original logo (cleaned of JPEG noise, not redrawn), with both long text lines. */
export default function LogoFull({
  className = '',
  sizes = '300px',
  lazy = false,
}: {
  className?: string;
  sizes?: string;
  lazy?: boolean;
}) {
  return (
    <img
      src="/brand/logo-original-960.webp"
      srcSet="/brand/logo-original-480.webp 480w, /brand/logo-original-960.webp 960w, /brand/logo-original-1200.webp 1200w"
      sizes={sizes}
      alt="An cha 安茶 — Healthy Milk Tea. Eat less sugar! You're sweet enough already ♥"
      width={1200}
      height={1680}
      decoding="async"
      loading={lazy ? 'lazy' : undefined}
      className={`bg-white ${className}`}
    />
  );
}
