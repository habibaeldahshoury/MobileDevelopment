import test from "node:test";
import assert from "node:assert/strict";
import { validateReview } from "../src/utils/reviews.ts";

test("validateReview requires a 1-5 star rating and a 3-500 character comment", () => {
  assert.deepEqual(validateReview({ rating: 0, comment: "  " }), {
    rating: "Choose a rating from 1 to 5 stars",
    comment: "Write a few words about the product",
  });
  assert.equal(validateReview({ rating: 4, comment: "ok" }).comment, "Review must be at least 3 characters");
  assert.equal(validateReview({ rating: 5, comment: "a".repeat(501) }).comment, "Review must be 500 characters or less");
  assert.equal(validateReview({ rating: 4.5, comment: "Nice fabric" }).rating, "Choose a rating from 1 to 5 stars");
  assert.deepEqual(validateReview({ rating: 5, comment: "  Great fit and very soft!  " }), {});
});
