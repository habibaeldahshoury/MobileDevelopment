import { getCart } from "@/server/cart";
import { getDb } from "@/server/db";
import { route, userIdFrom } from "@/server/http";
import { listOrders } from "@/server/orderHistory";
import { getProfile } from "@/server/profile";
import { ensureUser } from "@/server/users";
import { getWishlist } from "@/server/wishlist";

export const GET = route(async (request) => {
  const userId = userIdFrom(new URL(request.url).searchParams.get("userId"));
  const sql = await getDb();
  await ensureUser(sql, userId);

  const [profile, cart, wishlist, orders] = await Promise.all([
    getProfile(sql, userId),
    getCart(sql, userId),
    getWishlist(sql, userId),
    listOrders(sql, userId),
  ]);

  return Response.json({ profile, cart, wishlist, orders });
});
