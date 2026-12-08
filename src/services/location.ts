import * as Location from "expo-location";

export type Coordinates = { latitude: number; longitude: number };

export type LocationFailure = "denied" | "blocked" | "disabled" | "unavailable";

export class LocationError extends Error {
  reason: LocationFailure;

  constructor(reason: LocationFailure, message: string) {
    super(message);
    this.name = "LocationError";
    this.reason = reason;
  }
}

function toCoordinates(coords: Location.LocationObjectCoords): Coordinates {
  return { latitude: coords.latitude, longitude: coords.longitude };
}

export async function hasLocationPermission() {
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    return permission.granted;
  } catch {
    return false;
  }
}

async function ensurePermission(askPermission: boolean) {
  let permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted && askPermission && permission.canAskAgain) {
    permission = await Location.requestForegroundPermissionsAsync();
  }
  if (permission.granted) return;
  throw permission.canAskAgain
    ? new LocationError("denied", "Location permission was not granted. Allow it to use your current location.")
    : new LocationError("blocked", "Location access is blocked for this app. Enable it in your device settings.");
}

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new LocationError("unavailable", "Getting your location took too long.")),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function getDeviceCoordinates({
  askPermission = true,
  preferCached = false,
  timeoutMs = 12000,
}: { askPermission?: boolean; preferCached?: boolean; timeoutMs?: number } = {}): Promise<Coordinates> {
  try {
    await ensurePermission(askPermission);

    if (!(await Location.hasServicesEnabledAsync())) {
      throw new LocationError("disabled", "Location services are turned off. Turn on GPS and try again.");
    }

    if (preferCached) {
      const cached = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000, requiredAccuracy: 1000 });
      if (cached) return toCoordinates(cached.coords);
    }

    try {
      const current = await withTimeout(
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
          mayShowUserSettingsDialog: false,
        }),
        timeoutMs,
      );
      return toCoordinates(current.coords);
    } catch {
      const fallback = await Location.getLastKnownPositionAsync();
      if (fallback) return toCoordinates(fallback.coords);
      throw new LocationError("unavailable", "Could not get your current location. Move to an open area and try again.");
    }
  } catch (error) {
    if (error instanceof LocationError) throw error;
    throw new LocationError("unavailable", "Could not get your current location. Please try again.");
  }
}
