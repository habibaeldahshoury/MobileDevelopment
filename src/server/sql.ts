import type { neon } from "@neondatabase/serverless";

export type Sql = ReturnType<typeof neon>;
export type Row = Record<string, unknown>;

export function isoDate(value: unknown) {
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

export function isUniqueViolation(error: unknown) {
  return Boolean(error && typeof error === "object" && (error as { code?: unknown }).code === "23505");
}
