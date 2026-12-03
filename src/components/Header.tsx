import Link from "next/link";

// Only links with real destinations. Sign In and the language selector are
// added when auth and i18n exist (later milestones).
const LINKS = [
  { href: "/search", label: "Explore" },
  { href: "/#categories", label: "Categories" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/organisations", label: "For Organisations" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-warm/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-display text-xl font-semibold tracking-[0.18em] text-navy">
          KAIROS
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 text-sm sm:gap-4">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hidden rounded px-2 py-1.5 text-navy/80 hover:text-navy sm:block">
              {l.label}
            </Link>
          ))}
          <Link href="/search" className="rounded-full bg-navy px-4 py-2 font-semibold text-warm hover:bg-navy/90">
            Explore Opportunities
          </Link>
        </nav>
      </div>
      <nav aria-label="Primary mobile" className="flex gap-4 overflow-x-auto border-t border-navy/10 px-4 py-2 text-sm sm:hidden">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="whitespace-nowrap text-navy/80">
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
