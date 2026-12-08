import { neon } from "@neondatabase/serverless";
import { cartTables } from "./cart";
import { HttpError } from "./http";
import { orderTables } from "./orders";
import { reviewTables } from "./reviews";
import type { Sql } from "./sql";
import { userTables } from "./users";
import { wishlistTables } from "./wishlist";

let client: Sql | null = null;
let schemaReady: Promise<void> | null = null;

function connect() {
  if (client) return client;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new HttpError(
      503,
      "The cloud database is not configured. Add DATABASE_URL to the .env file and restart the dev server.",
    );
  }
  client = neon(url);
  return client;
}

async function migrate(sql: Sql) {
  await sql.transaction([
    ...userTables(sql),
    ...cartTables(sql),
    ...wishlistTables(sql),
    ...orderTables(sql),
    ...reviewTables(sql),
  ]);
}

export async function getDb() {
  const sql = connect();
  if (!schemaReady) {
    schemaReady = migrate(sql).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
  return sql;
}
