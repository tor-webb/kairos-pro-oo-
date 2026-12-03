import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "crypto";

/**
 * Interim admin gate until Supabase Auth + role-based access lands.
 * - Disabled entirely unless ADMIN_PASSWORD is set (secure by default).
 * - Signed, httpOnly, expiring session cookie.
 * - Every admin page AND every server action calls requireAdmin() server-side.
 */
const COOKIE = "kairos_admin";
const TTL_MS = 8 * 60 * 60 * 1000;

export const adminEnabled = () => !!process.env.ADMIN_PASSWORD;
const secret = () => process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || "";

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("hex");

export function passwordMatches(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = createHmac("sha256", "k").update(input).digest();
  const b = createHmac("sha256", "k").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function startSession() {
  const exp = String(Date.now() + TTL_MS);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: TTL_MS / 1000,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function isAdmin(): Promise<boolean> {
  if (!adminEnabled()) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, mac] = v.split(".");
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  const good = Buffer.from(sign(exp));
  const got = Buffer.from(mac);
  return good.length === got.length && timingSafeEqual(good, got);
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
