import { products } from "@/data/products";
import { HttpError } from "./http";

export const CATALOG = new Map(products.map((product) => [product.id, product]));

export function productIdFrom(value: unknown) {
  if (typeof value !== "string" || !CATALOG.has(value)) {
    throw new HttpError(404, "This product does not exist.");
  }
  return value;
}
