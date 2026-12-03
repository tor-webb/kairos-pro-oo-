import type { Pool, PoolClient } from "pg";

/** Records an administrative action. Call inside the same transaction as the change. */
export async function audit(
  db: Pool | PoolClient,
  action: string,
  entity: string,
  entityId: string | null,
  diff?: unknown,
) {
  await db.query("insert into audit_log (actor_id, action, entity, entity_id, diff) values (null,$1,$2,$3,$4)", [
    action,
    entity,
    entityId,
    diff ? JSON.stringify(diff) : null,
  ]);
}
