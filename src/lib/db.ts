import { Pool } from "pg";

declare global {
  var __kairosPool: Pool | undefined;
}

/** Returns a pooled connection, or null when DATABASE_URL is not configured. */
export function getPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!globalThis.__kairosPool) {
    // Hosted Postgres (Supabase etc.) requires TLS; local development does not.
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes("host=/");
    globalThis.__kairosPool = new Pool({
      connectionString: url,
      max: 5,
      ssl: local ? false : { rejectUnauthorized: false },
    });
  }
  return globalThis.__kairosPool;
}
