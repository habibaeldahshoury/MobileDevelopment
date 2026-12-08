import { cartItemsFrom, replaceCart } from "@/server/cart";
import { getDb } from "@/server/db";
import { readJson, route, userIdFrom } from "@/server/http";
import { ensureUser } from "@/server/users";

export const PUT = route(async (request) => {
  const body = await readJson(request);
  const userId = userIdFrom(body.userId);
  const items = cartItemsFrom(body.items);

  const sql = await getDb();
  await ensureUser(sql, userId);
  return Response.json({ cart: await replaceCart(sql, userId, items) });
});
