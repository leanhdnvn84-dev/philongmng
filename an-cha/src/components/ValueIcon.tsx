const paths = [
  'M5 19C5 10 11 5 20 5c0 9-5 15-14 14M5 19l8-8',
  'M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 12c0-4 3-6 7-6 0 4-3 6-7 6z',
  'M9 3h6M10 3v3l-2 3v11h8V9l-2-3V3M8 13h8',
  'M6 4h12l3 5-9 11L3 9zM3 9h18M9 4l3 16M15 4l-3 16',
  'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
];

export default function ValueIcon({ i }: { i: number }) {
  return (
    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-gold/60 text-[#8F6C25]">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={paths[i % paths.length]} />
      </svg>
    </span>
  );
}
