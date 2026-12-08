import { request } from "./api";

export const wishlistApi = {
  save(userId: string, productIds: string[]) {
    return request<{ wishlist: string[] }>("/api/wishlist", { method: "PUT", body: { userId, productIds } });
  },
};
