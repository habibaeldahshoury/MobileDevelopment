import type { Review } from "@/data/reviews";
import { request } from "./api";

export const reviewsApi = {
  async list(productId: string) {
    const { reviews } = await request<{ reviews: Review[] }>(
      `/api/reviews?productId=${encodeURIComponent(productId)}`,
    );
    return reviews;
  },

  async add(userId: string, productId: string, input: { rating: number; comment: string }) {
    const { review } = await request<{ review: Review }>("/api/reviews", {
      method: "POST",
      body: { userId, productId, ...input },
    });
    return review;
  },
};
