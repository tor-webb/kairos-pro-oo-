import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { logout } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Control centre — KAIROS", robots: { index: false, follow: false } };

const NAV = [
  ["/admin", "Overview"],
  ["/admin/opportunities", "Opportunities"],
  ["/admin/sources", "Sources"],
  ["/admin/reports", "Reports"],
  ["/admin/submissions", "Submissions"],
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav aria-label="Admin" className="mb-8 flex flex-wrap items-center gap-2 border-b border-navy/10 pb-4 text-sm">
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-full border border-navy/20 px-4 py-1.5 hover:border-teal">{label}</Link>
        ))}
        <form action={logout} className="ml-auto"><button className="text-navy/70 underline">Sign out</button></form>
      </nav>
      {children}
    </div>
  );
}
