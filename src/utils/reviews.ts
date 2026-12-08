export const REVIEW_MIN_LENGTH = 3;
export const REVIEW_MAX_LENGTH = 500;

export function validateReview(input: { rating: number; comment: string }) {
  const errors: Record<string, string> = {};
  const comment = input.comment.trim();

  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    errors.rating = "Choose a rating from 1 to 5 stars";
  }

  if (!comment) {
    errors.comment = "Write a few words about the product";
  } else if (comment.length < REVIEW_MIN_LENGTH) {
    errors.comment = `Review must be at least ${REVIEW_MIN_LENGTH} characters`;
  } else if (comment.length > REVIEW_MAX_LENGTH) {
    errors.comment = `Review must be ${REVIEW_MAX_LENGTH} characters or less`;
  }

  return errors;
}
