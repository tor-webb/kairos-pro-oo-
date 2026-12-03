import type { NextRequest } from "next/server";

// Best-effort in-memory limiter (per server instance). Replace with a shared
// store (e.g. Redis/Upstash) before relying on it at scale.
const hits = new Map<string, number[]>();

export function rateLimited(req: NextRequest, key: string, max = 5, windowMs = 10 * 60_000): boolean {
  return rateLimitedIp(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown", key, max, windowMs);
}

export function rateLimitedIp(ip: string, key: string, max = 5, windowMs = 10 * 60_000): boolean {
  const k = `${key}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(k, recent);
    return true;
  }
  recent.push(now);
  hits.set(k, recent);
  if (hits.size > 5000) for (const [kk, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(kk);
  return false;
}
