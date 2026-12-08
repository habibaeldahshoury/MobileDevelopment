import { getDb } from "@/server/db";
import { readJson, route, userIdFrom } from "@/server/http";
import { ensureUser } from "@/server/users";
import { productIdsFrom, replaceWishlist } from "@/server/wishlist";

export const PUT = route(async (request) => {
  const body = await readJson(request);
  const userId = userIdFrom(body.userId);
  const productIds = productIdsFrom(body.productIds);

  const sql = await getDb();
  await ensureUser(sql, userId);
  return Response.json({ wishlist: await replaceWishlist(sql, userId, productIds) });
});
