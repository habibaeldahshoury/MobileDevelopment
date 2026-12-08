import { getDb } from "@/server/db";
import { readJson, route, userIdFrom } from "@/server/http";
import { createOrder, orderInputFrom } from "@/server/orders";
import { ensureUser } from "@/server/users";

export const POST = route(async (request) => {
  const body = await readJson(request);
  const userId = userIdFrom(body.userId);
  const input = orderInputFrom(body);

  const sql = await getDb();
  await ensureUser(sql, userId);
  const order = await createOrder(sql, userId, input);
  return Response.json({ order }, { status: 201 });
});
