import LogoFull from './LogoFull';

/** Header logo: the complete original artwork, unaltered (no cut-out pieces). */
export default function Logo(_props: { line?: string; light?: boolean; showLine?: boolean; size?: 'md' | 'lg' }) {
  return <LogoFull className="h-[76px] w-auto md:h-[104px]" />;
}
