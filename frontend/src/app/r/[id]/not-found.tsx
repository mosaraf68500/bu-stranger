import Link from 'next/link';

export default function RecapNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="text-6xl">🫥</p>
        <h1 className="mt-6 text-2xl font-extrabold">This recap doesn&apos;t exist</h1>
        <p className="mt-2 text-white/55">The link may be wrong. Why not make your own?</p>
        <Link
          href="/recap"
          className="mt-8 inline-flex h-14 items-center rounded-2xl bg-brand px-7 font-semibold text-ink-950 transition hover:brightness-110"
        >
          Make my Year Recap
        </Link>
      </div>
    </main>
  );
}
