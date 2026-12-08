import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/services/api";
import { geocodeApi } from "@/services/geocodeApi";
import { getDeviceCoordinates, hasLocationPermission } from "@/services/location";
import { formatShortAddress } from "@/utils/geocoding";

type Status = "idle" | "locating" | "ready" | "error";

type DeliveryLocationState = {
  status: Status;
  label: string | null;
  error: string | null;
};

const CACHE_MS = 5 * 60 * 1000;
let cached: { label: string; at: number } | null = null;

function initialState(): DeliveryLocationState {
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return { status: "ready", label: cached.label, error: null };
  }
  return { status: "idle", label: null, error: null };
}

export function useDeliveryLocation() {
  const [state, setState] = useState<DeliveryLocationState>(initialState);
  const busy = useRef(false);
  const mounted = useRef(true);

  const locate = useCallback(async (askPermission: boolean) => {
    if (busy.current) return;
    busy.current = true;
    setState((prev) => ({ ...prev, status: "locating", error: null }));
    try {
      const coords = await getDeviceCoordinates({ askPermission, preferCached: true });
      const address = await geocodeApi.reverse(coords.latitude, coords.longitude);
      const label = formatShortAddress(address);
      cached = { label, at: Date.now() };
      if (mounted.current) setState({ status: "ready", label, error: null });
    } catch (locateError) {
      if (mounted.current) {
        setState((prev) => ({ status: "error", label: prev.label, error: errorMessage(locateError) }));
      }
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (!cached || Date.now() - cached.at >= CACHE_MS) {
      hasLocationPermission().then((granted) => {
        if (granted && mounted.current) locate(false);
      });
    }
    return () => {
      mounted.current = false;
    };
  }, [locate]);

  const refresh = useCallback(() => locate(true), [locate]);

  return { ...state, refresh };
}
