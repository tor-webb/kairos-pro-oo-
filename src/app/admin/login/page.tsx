import { redirect } from "next/navigation";
import { adminEnabled, isAdmin } from "@/lib/admin-auth";
import { login } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin sign in — KAIROS", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  if (!adminEnabled()) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <h1 className="font-display text-2xl">Admin is disabled</h1>
        <p className="mt-3 text-navy/70">Set the <code>ADMIN_PASSWORD</code> environment variable to enable the control centre.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <h1 className="font-display text-3xl">Admin sign in</h1>
      <form action={login} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">Password
          <input name="password" type="password" required autoComplete="current-password" className="mt-1 block w-full rounded-lg border border-navy/20 bg-white p-3" />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error === "rate" ? "Too many attempts. Try again later." : "Incorrect password."}
          </p>
        )}
        <button className="rounded-full bg-navy px-8 py-3 font-semibold text-warm">Sign in</button>
      </form>
    </div>
  );
}
