import {
  buildReverseGeocodeUrl,
  GeocodeError,
  isValidCoordinate,
  parseReverseGeocode,
  type GeocodedAddress,
} from "@/utils/geocoding";
import { HttpError } from "./http";

export function coordinatesFrom(params: URLSearchParams) {
  const latitude = Number(params.get("lat"));
  const longitude = Number(params.get("lng"));
  if (!params.get("lat") || !params.get("lng") || !isValidCoordinate(latitude, longitude)) {
    throw new HttpError(400, "A valid latitude and longitude are required.");
  }
  return { latitude, longitude };
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<GeocodedAddress> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    throw new HttpError(
      503,
      "Google Maps is not configured. Add GOOGLE_MAPS_API_KEY to the .env file and restart the dev server.",
    );
  }

  let payload: unknown;
  try {
    const response = await fetch(buildReverseGeocodeUrl(latitude, longitude, apiKey), {
      signal: AbortSignal.timeout(8000),
    });
    payload = await response.json();
  } catch {
    throw new HttpError(502, "Could not reach Google Maps. Check the internet connection and try again.");
  }

  try {
    return parseReverseGeocode(payload);
  } catch (error) {
    if (error instanceof GeocodeError) {
      if (error.detail) console.warn(`[geocode] ${error.code}: ${error.detail}`);
      throw new HttpError(error.code === "ZERO_RESULTS" ? 404 : 502, error.message);
    }
    throw error;
  }
}
