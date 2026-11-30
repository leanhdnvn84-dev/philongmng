/** The complete original logo, untouched (white background included), with both long text lines. */
export default function LogoFull({ className = '' }: { className?: string }) {
  return (
    <img
      src="/brand/logo-original.webp"
      alt="An cha 安茶 — Healthy Milk Tea. Eat less sugar! You're sweet enough already ♥"
      width={640}
      height={895}
      className={`h-auto bg-white ${className}`}
    />
  );
}
