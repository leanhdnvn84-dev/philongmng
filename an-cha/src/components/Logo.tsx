/**
 * Header logo: the top of the original artwork (emblem + "An cha" + 安茶),
 * cropped whole from the brand file, never redrawn. The logo's two long lines
 * become a real-text slogan beside it so they stay readable.
 */
export default function Logo({ slogan }: { slogan: string }) {
  return (
    <span className="flex items-center gap-3 md:gap-4">
      <img
        src="/brand/logo-mark-253.webp"
        srcSet="/brand/logo-mark-127.webp 127w, /brand/logo-mark-253.webp 253w, /brand/logo-mark-380.webp 380w"
        sizes="(min-width: 768px) 62px, 48px"
        alt="An cha 安茶"
        width={380}
        height={540}
        className="h-[68px] w-auto bg-white md:h-[88px]"
      />
      <span className="flex flex-col border-l border-gold/40 pl-3 md:pl-4">
        <span className="whitespace-nowrap font-display text-[13px] font-semibold uppercase tracking-[0.16em] text-[#8F6C25] md:text-[17px]">
          Healthy Milk Tea
        </span>
        <span className="mt-0.5 hidden max-w-[26ch] text-[12px] leading-snug text-bark/75 sm:block md:text-[13px]">
          {slogan}
        </span>
      </span>
    </span>
  );
}
