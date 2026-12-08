import test from "node:test";
import assert from "node:assert/strict";
import {
  buildReverseGeocodeUrl,
  formatShortAddress,
  GeocodeError,
  isValidCoordinate,
  parseReverseGeocode,
} from "../src/utils/geocoding.ts";

const googleResponse = {
  status: "OK",
  plus_code: { compound_code: "2GVP+2X Cairo, Egypt", global_code: "7GXH2GVP+2X" },
  results: [
    {
      formatted_address: "2GVP+2X Cairo, Egypt",
      place_id: "plus",
      types: ["plus_code"],
      address_components: [{ long_name: "Cairo", short_name: "Cairo", types: ["locality", "political"] }],
    },
    {
      formatted_address: "12 Tahrir Street, Dokki, Giza, Egypt",
      place_id: "street-place-id",
      types: ["street_address"],
      address_components: [
        { long_name: "12", short_name: "12", types: ["street_number"] },
        { long_name: "Tahrir Street", short_name: "Tahrir St", types: ["route"] },
        { long_name: "Dokki", short_name: "Dokki", types: ["political", "sublocality", "sublocality_level_1"] },
        { long_name: "Giza", short_name: "Giza", types: ["locality", "political"] },
        { long_name: "Egypt", short_name: "EG", types: ["country", "political"] },
      ],
    },
  ],
};

test("parseReverseGeocode picks the street-level Google result and extracts address parts", () => {
  const address = parseReverseGeocode(googleResponse);

  assert.deepEqual(address, {
    formattedAddress: "12 Tahrir Street, Dokki, Giza, Egypt",
    street: "12 Tahrir Street",
    area: "Dokki",
    city: "Giza",
    country: "Egypt",
    placeId: "street-place-id",
  });
  assert.equal(formatShortAddress(address), "Dokki, Giza");
  assert.equal(
    buildReverseGeocodeUrl(30.0444, 31.2357, "KEY"),
    "https://maps.googleapis.com/maps/api/geocode/json?latlng=30.044400%2C31.235700&language=en&key=KEY",
  );
});

test("parseReverseGeocode turns Google error statuses into clear messages", () => {
  assert.throws(
    () => parseReverseGeocode({ status: "REQUEST_DENIED", error_message: "API key not valid", results: [] }),
    (error: unknown) =>
      error instanceof GeocodeError &&
      error.code === "REQUEST_DENIED" &&
      error.detail === "API key not valid" &&
      error.message.includes("Geocoding API is enabled"),
  );
  assert.throws(
    () => parseReverseGeocode({ status: "ZERO_RESULTS", results: [] }),
    (error: unknown) => error instanceof GeocodeError && error.message.startsWith("No address was found"),
  );
  assert.throws(
    () => parseReverseGeocode("not json"),
    (error: unknown) => error instanceof GeocodeError && error.code === "INVALID_RESPONSE",
  );
  assert.equal(isValidCoordinate(91, 31), false);
  assert.equal(isValidCoordinate(30.0444, 31.2357), true);
});
