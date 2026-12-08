import type { CartItem, Order, OrderRecord, UserProfile } from "@/data/orders";
import { request } from "./api";
import { toOrder } from "./ordersApi";

export type AppState = {
  profile: UserProfile;
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
};

export const stateApi = {
  async load(userId: string): Promise<AppState> {
    const state = await request<Omit<AppState, "orders"> & { orders: OrderRecord[] }>(
      `/api/state?userId=${encodeURIComponent(userId)}`,
    );
    return { ...state, orders: state.orders.map(toOrder) };
  },
};
