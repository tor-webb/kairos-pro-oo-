import { Pool } from "pg";

declare global {
  var __kairosPool: Pool | undefined;
}

/** Returns a pooled connection, or null when DATABASE_URL is not configured. */
export function getPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!globalThis.__kairosPool) {
    globalThis.__kairosPool = new Pool({ connectionString: url, max: 5 });
  }
  return globalThis.__kairosPool;
}
