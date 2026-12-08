import type { GeocodedAddress } from "@/utils/geocoding";
import { request } from "./api";

export const geocodeApi = {
  async reverse(latitude: number, longitude: number) {
    const { address } = await request<{ address: GeocodedAddress }>(
      `/api/geocode?lat=${latitude.toFixed(6)}&lng=${longitude.toFixed(6)}`,
      { timeoutMs: 12000 },
    );
    return address;
  },
};
