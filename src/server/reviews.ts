import { reviews as SEED_REVIEWS, type Review } from "@/data/reviews";
import { validateReview } from "@/utils/reviews";
import { assertValid, HttpError } from "./http";
import { isoDate, type Row, type Sql } from "./sql";

export type ReviewInput = { rating: number; comment: string };

export function reviewTables(sql: Sql) {
  const seedReviews = JSON.stringify(SEED_REVIEWS.map((review, position) => ({ ...review, position })));
  return [
    sql`CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      author TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    sql`CREATE INDEX IF NOT EXISTS reviews_product_idx ON reviews (product_id, created_at)`,
    sql`INSERT INTO reviews (id, product_id, author, rating, comment, created_at)
      SELECT r.id, r."productId", r."user", r.rating, r.comment,
        timestamptz '2026-10-01T00:00:00Z' + make_interval(mins => r.position)
      FROM jsonb_to_recordset(${seedReviews}::jsonb)
        AS r(id text, "productId" text, "user" text, rating int, comment text, position int)
      ON CONFLICT (id) DO NOTHING`,
  ];
}

function toReview(row: Row): Review {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    user: String(row.author),
    rating: Number(row.rating),
    comment: String(row.comment),
    createdAt: isoDate(row.created_at),
  };
}

export function reviewInputFrom(body: Record<string, unknown>): ReviewInput {
  const rating = typeof body.rating === "number" ? body.rating : Number.NaN;
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  assertValid(validateReview({ rating, comment }));
  return { rating, comment };
}

export async function listReviews(sql: Sql, productId: string): Promise<Review[]> {
  const rows = (await sql`
    SELECT id, product_id, author, rating, comment, created_at
    FROM reviews
    WHERE product_id = ${productId}
    ORDER BY created_at
  `) as Row[];
  return rows.map(toReview);
}

export async function addReview(sql: Sql, userId: string, productId: string, input: ReviewInput) {
  const [row] = (await sql`
    INSERT INTO reviews (id, product_id, user_id, author, rating, comment)
    SELECT ${crypto.randomUUID()}, ${productId}, u.id, u.name, ${input.rating}, ${input.comment}
    FROM users u
    WHERE u.id = ${userId}
    RETURNING id, product_id, author, rating, comment, created_at
  `) as Row[];

  if (!row) {
    throw new HttpError(404, "Your account could not be found.");
  }
  return toReview(row);
}
