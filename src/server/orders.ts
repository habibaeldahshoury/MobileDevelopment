import type { CartItem, OrderRecord } from "@/data/orders";
import { calculateOrderSummary, type PaymentMethod } from "@/utils/checkout";
import { formatPrice } from "@/utils/format";
import { cartItemsFrom, clearCart } from "./cart";
import { CATALOG } from "./catalog";
import { assertValid, HttpError } from "./http";
import { isoDate, isUniqueViolation, type Row, type Sql } from "./sql";

const PAYMENT_METHODS: PaymentMethod[] = ["VISA", "Vodafone Cash", "InstaPay", "Cash on Delivery"];
const DELIVERY_METHODS = ["standard", "express"] as const;

export type OrderInput = {
  items: CartItem[];
  address: string;
  paymentMethod: PaymentMethod;
  deliveryMethod: (typeof DELIVERY_METHODS)[number];
};

export function orderTables(sql: Sql) {
  return [
    sql`CREATE TABLE IF NOT EXISTS orders (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('Delivered', 'Processing', 'Cancelled')),
      items JSONB NOT NULL,
      total TEXT NOT NULL,
      address TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, id)
    )`,
  ];
}

export function toOrderRecord(row: Row): OrderRecord {
  return {
    id: String(row.id),
    createdAt: isoDate(row.created_at),
    status: row.status as OrderRecord["status"],
    items: row.items as OrderRecord["items"],
    total: String(row.total),
    address: String(row.address),
    paymentMethod: String(row.payment_method),
  };
}

export function orderInputFrom(body: Record<string, unknown>): OrderInput {
  const items = cartItemsFrom(body.items);
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const paymentMethod = PAYMENT_METHODS.find((method) => method === body.paymentMethod);
  const deliveryMethod = DELIVERY_METHODS.find((method) => method === body.deliveryMethod);

  const errors: Record<string, string> = {};
  if (items.length === 0) errors.items = "Your cart is empty";
  if (!address) errors.address = "Please select a delivery address";
  else if (address.length > 300) errors.address = "The delivery address is too long";
  if (!paymentMethod) errors.paymentMethod = "Please select a payment method";
  if (!deliveryMethod) errors.deliveryMethod = "Please choose a delivery method";
  assertValid(errors);

  return { items, address, paymentMethod: paymentMethod!, deliveryMethod: deliveryMethod! };
}

export async function createOrder(sql: Sql, userId: string, input: OrderInput): Promise<OrderRecord> {
  const lines = input.items.map((item) => {
    const product = CATALOG.get(item.id)!;
    return { name: product.name, price: product.price, oldPrice: product.oldPrice, quantity: item.quantity };
  });
  const { totalAmount } = calculateOrderSummary(lines, input.deliveryMethod);
  const orderItems = JSON.stringify(lines.map(({ name, quantity }) => ({ name, quantity })));

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const orderId = String(Math.floor(100000 + Math.random() * 900000));
    try {
      const [inserted] = (await sql.transaction([
        sql`INSERT INTO orders (user_id, id, status, items, total, address, payment_method)
          VALUES (${userId}, ${orderId}, 'Processing', ${orderItems}::jsonb, ${formatPrice(totalAmount)}, ${input.address}, ${input.paymentMethod})
          RETURNING *`,
        clearCart(sql, userId),
      ])) as Row[][];
      return toOrderRecord(inserted[0]);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }

  throw new HttpError(409, "Could not create a unique order number. Please try again.");
}
