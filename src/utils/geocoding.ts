export type GeocodedAddress = {
  formattedAddress: string;
  street: string;
  area: string;
  city: string;
  country: string;
  placeId: string;
};

type AddressComponent = { long_name: string; short_name: string; types: string[] };

type GeocodeResult = {
  formatted_address: string;
  place_id: string;
  types: string[];
  address_components: AddressComponent[];
};

const STATUS_MESSAGES: Record<string, string> = {
  ZERO_RESULTS: "No address was found for this spot. Move the pin closer to a street.",
  OVER_QUERY_LIMIT: "The Google Maps request limit was reached. Please try again in a minute.",
  OVER_DAILY_LIMIT: "The Google Maps API key has no active billing or exceeded its daily limit.",
  REQUEST_DENIED: "Google Maps rejected the request. Check that the Geocoding API is enabled for the API key.",
  INVALID_REQUEST: "The location sent to Google Maps was invalid.",
  UNKNOWN_ERROR: "Google Maps had a temporary problem. Please try again.",
};

const STREET_LEVEL_TYPES = ["street_address", "premise", "subpremise", "route", "point_of_interest", "establishment"];

export class GeocodeError extends Error {
  code: string;
  detail?: string;

  constructor(code: string, message: string, detail?: string) {
    super(message);
    this.name = "GeocodeError";
    this.code = code;
    this.detail = detail;
  }
}

export function isValidCoordinate(latitude: number, longitude: number) {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
}

export function buildReverseGeocodeUrl(latitude: number, longitude: number, apiKey: string) {
  const params = new URLSearchParams({
    latlng: `${latitude.toFixed(6)},${longitude.toFixed(6)}`,
    language: "en",
    key: apiKey,
  });
  return `https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`;
}

function isResult(value: unknown): value is GeocodeResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<GeocodeResult>;
  return (
    typeof result.formatted_address === "string" &&
    Array.isArray(result.types) &&
    Array.isArray(result.address_components)
  );
}

function component(result: GeocodeResult, ...types: string[]) {
  for (const type of types) {
    const match = result.address_components.find((part) => part.types.includes(type));
    if (match) return match.long_name;
  }
  return "";
}

export function parseReverseGeocode(payload: unknown): GeocodedAddress {
  if (!payload || typeof payload !== "object") {
    throw new GeocodeError("INVALID_RESPONSE", "Google Maps sent an unexpected response.");
  }

  const { status, results, error_message } = payload as {
    status?: unknown;
    results?: unknown;
    error_message?: unknown;
  };
  const detail = typeof error_message === "string" ? error_message : undefined;

  if (status !== "OK") {
    const code = typeof status === "string" ? status : "INVALID_RESPONSE";
    throw new GeocodeError(code, STATUS_MESSAGES[code] ?? "Google Maps could not look up this location.", detail);
  }

  const candidates = (Array.isArray(results) ? results : [])
    .filter(isResult)
    .filter((result) => !result.types.includes("plus_code"));

  if (candidates.length === 0) {
    throw new GeocodeError("ZERO_RESULTS", STATUS_MESSAGES.ZERO_RESULTS, detail);
  }

  const best =
    candidates.find((result) => result.types.some((type) => STREET_LEVEL_TYPES.includes(type))) ??
    candidates[0];

  const streetNumber = component(best, "street_number");
  const route = component(best, "route");
  const area = component(best, "sublocality_level_1", "sublocality", "neighborhood", "administrative_area_level_3");
  const city = component(best, "locality", "administrative_area_level_2", "administrative_area_level_1");
  const country = component(best, "country");
  const namedPlace = component(best, "premise", "point_of_interest", "establishment");
  const street =
    [streetNumber, route].filter(Boolean).join(" ") ||
    namedPlace ||
    area ||
    best.formatted_address.split(",")[0].trim();

  return {
    formattedAddress: best.formatted_address,
    street,
    area: area === street ? "" : area,
    city,
    country,
    placeId: best.place_id ?? "",
  };
}

export function formatShortAddress(address: GeocodedAddress) {
  const parts = [address.area, address.city].filter(Boolean);
  const unique = parts.filter((part, index) => parts.indexOf(part) === index);
  if (unique.length > 0) return unique.join(", ");
  return address.street || address.formattedAddress;
}
