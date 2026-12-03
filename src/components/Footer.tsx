import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 bg-navy text-warm">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-xl tracking-[0.18em]">KAIROS</p>
          <p className="mt-1 text-sm text-warm/70">Discover. Connect. Advance.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/search" className="hover:underline">Explore Opportunities</Link>
          <Link href="/#categories" className="hover:underline">Categories</Link>
          <Link href="/#how-it-works" className="hover:underline">How It Works</Link>
          <Link href="/#trust" className="hover:underline">Trust</Link>
          <Link href="/organisations" className="hover:underline">For Organisations</Link>
        </nav>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8 text-xs text-warm/60">
        KAIROS helps people discover opportunities. It does not guarantee admission, employment or funding.
      </p>
    </footer>
  );
}
