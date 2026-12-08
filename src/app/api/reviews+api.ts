import { productIdFrom } from "@/server/catalog";
import { getDb } from "@/server/db";
import { readJson, route, userIdFrom } from "@/server/http";
import { addReview, listReviews, reviewInputFrom } from "@/server/reviews";
import { ensureUser } from "@/server/users";

export const GET = route(async (request) => {
  const productId = productIdFrom(new URL(request.url).searchParams.get("productId"));
  const sql = await getDb();
  return Response.json({ reviews: await listReviews(sql, productId) });
});

export const POST = route(async (request) => {
  const body = await readJson(request);
  const userId = userIdFrom(body.userId);
  const productId = productIdFrom(body.productId);
  const input = reviewInputFrom(body);

  const sql = await getDb();
  await ensureUser(sql, userId);
  return Response.json({ review: await addReview(sql, userId, productId, input) }, { status: 201 });
});
