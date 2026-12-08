import { DEFAULT_PROFILE } from "@/data/orders";
import { seedOrders } from "./orderHistory";
import type { Row, Sql } from "./sql";

export function userTables(sql: Sql) {
  return [
    sql`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
  ];
}

export async function ensureUser(sql: Sql, userId: string) {
  const created = (await sql`
    INSERT INTO users (id, name, email)
    VALUES (${userId}, ${DEFAULT_PROFILE.name}, ${DEFAULT_PROFILE.email})
    ON CONFLICT (id) DO NOTHING
    RETURNING id
  `) as Row[];
  if (created.length > 0) await seedOrders(sql, userId);
}
