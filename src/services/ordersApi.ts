import type { CartItem, Order, OrderRecord } from "@/data/orders";
import type { PaymentMethod } from "@/utils/checkout";
import { formatOrderDate } from "@/utils/format";
import { request } from "./api";

export type PlaceOrderInput = {
  items: CartItem[];
  deliveryMethod: "standard" | "express";
  address: string;
  paymentMethod: PaymentMethod;
};

export function toOrder(record: OrderRecord): Order {
  return { ...record, date: formatOrderDate(record.createdAt) };
}

export const ordersApi = {
  async place(userId: string, input: PlaceOrderInput) {
    const { order } = await request<{ order: OrderRecord }>("/api/orders", {
      method: "POST",
      body: { userId, ...input },
    });
    return toOrder(order);
  },
};
