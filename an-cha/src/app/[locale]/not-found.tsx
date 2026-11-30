import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-display text-6xl text-gold">404</p>
      <p className="mt-4">This page does not exist.</p>
      <Link href="/km/menu/" className="btn-primary mt-8">Menu</Link>
    </div>
  );
}
