import { coordinatesFrom, reverseGeocode } from "@/server/geocode";
import { route } from "@/server/http";

export const GET = route(async (request) => {
  const { latitude, longitude } = coordinatesFrom(new URL(request.url).searchParams);
  return Response.json({ address: await reverseGeocode(latitude, longitude) });
});
