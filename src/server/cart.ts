import type { CartItem } from "@/data/orders";
import { CATALOG } from "./catalog";
import { HttpError } from "./http";
import type { Row, Sql } from "./sql";

export function cartTables(sql: Sql) {
  return [
    sql`CREATE TABLE IF NOT EXISTS cart_items (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99),
      position INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, product_id)
    )`,
  ];
}

export function cartItemsFrom(value: unknown): CartItem[] {
  if (!Array.isArray(value)) {
    throw new HttpError(400, "Cart items must be a list.");
  }
  if (value.length > 100) {
    throw new HttpError(422, "Your cart has too many items.");
  }

  const items = new Map<string, number>();
  for (const entry of value) {
    const { id, quantity } = (entry ?? {}) as { id?: unknown; quantity?: unknown };
    if (typeof id !== "string" || !CATALOG.has(id)) {
      throw new HttpError(422, "Your cart contains a product that is no longer available.");
    }
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new HttpError(422, "Each cart quantity must be a whole number between 1 and 99.");
    }
    items.set(id, Math.min(99, (items.get(id) ?? 0) + quantity));
  }

  return [...items].map(([id, quantity]) => ({ id, quantity }));
}

export async function getCart(sql: Sql, userId: string): Promise<CartItem[]> {
  const rows = (await sql`
    SELECT product_id, quantity FROM cart_items WHERE user_id = ${userId} ORDER BY position
  `) as Row[];
  return rows.map((row) => ({ id: String(row.product_id), quantity: Number(row.quantity) }));
}

export function clearCart(sql: Sql, userId: string) {
  return sql`DELETE FROM cart_items WHERE user_id = ${userId}`;
}

export async function replaceCart(sql: Sql, userId: string, items: CartItem[]) {
  const rows = JSON.stringify(items.map((item, position) => ({ ...item, position })));
  await sql.transaction([
    clearCart(sql, userId),
    sql`INSERT INTO cart_items (user_id, product_id, quantity, position)
      SELECT ${userId}, c.id, c.quantity, c.position
      FROM jsonb_to_recordset(${rows}::jsonb) AS c(id text, quantity int, position int)`,
  ]);
  return items;
}
