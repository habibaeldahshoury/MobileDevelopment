import { useCallback, useEffect, useRef, useState } from "react";
import { useProducts } from "@/context/products";
import type { Review } from "@/data/reviews";
import { ApiError, errorMessage } from "@/services/api";
import { reviewsApi } from "@/services/reviewsApi";

type Status = "loading" | "ready" | "error";

export function useReviews(productId: string | undefined) {
  const { userId } = useProducts();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [status, setStatus] = useState<Status>(productId ? "loading" : "ready");
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const fetchReviews = useCallback(() => {
    if (!productId) return Promise.resolve();
    const current = ++requestId.current;
    return reviewsApi.list(productId).then(
      (list) => {
        if (current !== requestId.current) return;
        setReviews(list);
        setError(null);
        setStatus("ready");
      },
      (loadError) => {
        if (current !== requestId.current) return;
        setError(errorMessage(loadError));
        setStatus("error");
      },
    );
  }, [productId]);

  useEffect(() => {
    fetchReviews();
    return () => {
      requestId.current += 1;
    };
  }, [fetchReviews]);

  const reload = useCallback(() => {
    setStatus("loading");
    setError(null);
    return fetchReviews();
  }, [fetchReviews]);

  const addReview = useCallback(
    async (input: { rating: number; comment: string }) => {
      if (!productId) throw new ApiError(404, "This product does not exist.");
      if (!userId) throw new ApiError(0, "Still connecting to the server. Please try again in a moment.");
      const review = await reviewsApi.add(userId, productId, input);
      setReviews((prev) => [...prev, review]);
      return review;
    },
    [productId, userId],
  );

  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  return { reviews, status, error, reload, addReview, average };
}
