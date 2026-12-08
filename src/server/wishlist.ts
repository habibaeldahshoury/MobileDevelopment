import { CATALOG } from "./catalog";
import { HttpError } from "./http";
import type { Row, Sql } from "./sql";

export function wishlistTables(sql: Sql) {
  return [
    sql`CREATE TABLE IF NOT EXISTS wishlist_items (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, product_id)
    )`,
  ];
}

export function productIdsFrom(value: unknown) {
  if (!Array.isArray(value)) {
    throw new HttpError(400, "Wishlist items must be a list.");
  }
  const ids = new Set<string>();
  for (const id of value) {
    if (typeof id !== "string" || !CATALOG.has(id)) {
      throw new HttpError(422, "Your wishlist contains a product that is no longer available.");
    }
    ids.add(id);
  }
  return [...ids];
}

export async function getWishlist(sql: Sql, userId: string): Promise<string[]> {
  const rows = (await sql`
    SELECT product_id FROM wishlist_items WHERE user_id = ${userId} ORDER BY position
  `) as Row[];
  return rows.map((row) => String(row.product_id));
}

export async function replaceWishlist(sql: Sql, userId: string, productIds: string[]) {
  const rows = JSON.stringify(productIds.map((id, position) => ({ id, position })));
  await sql.transaction([
    sql`DELETE FROM wishlist_items WHERE user_id = ${userId}`,
    sql`INSERT INTO wishlist_items (user_id, product_id, position)
      SELECT ${userId}, w.id, w.position
      FROM jsonb_to_recordset(${rows}::jsonb) AS w(id text, position int)`,
  ]);
  return productIds;
}
