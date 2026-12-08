import type { CartItem } from "@/data/orders";
import { request } from "./api";

export const cartApi = {
  save(userId: string, items: CartItem[]) {
    return request<{ cart: CartItem[] }>("/api/cart", { method: "PUT", body: { userId, items } });
  },
};
