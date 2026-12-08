import BackButton from "@/components/BackButton";
import { errorMessage } from "@/services/api";
import { geocodeApi } from "@/services/geocodeApi";
import { getDeviceCoordinates, LocationError, type Coordinates } from "@/services/location";
import colors from "@/theme/colors";
import type { GeocodedAddress } from "@/utils/geocoding";
import Entypo from "@expo/vector-icons/Entypo";
import Feather from "@expo/vector-icons/Feather";
import { router } from "expo-router";
import { memo, useCallback, useEffect, useRef, useState, type Ref } from "react";
import { ActivityIndicator, Alert, AppState, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { PROVIDER_GOOGLE, type Region } from "react-native-maps";

const DEFAULT_REGION: Region = {
  latitude: 30.0444,
  longitude: 31.2357,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};

const FOCUS_ZOOM = 17;

type Lookup = {
  status: "idle" | "loading" | "ready" | "error";
  address: GeocodedAddress | null;
  error: string | null;
};

function coordinateKey({ latitude, longitude }: Coordinates) {
  return `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
}

function regionAround({ latitude, longitude }: Coordinates): Region {
  return { latitude, longitude, latitudeDelta: 0.004, longitudeDelta: 0.004 };
}

function whenAppActive() {
  if (AppState.currentState === "active") return Promise.resolve();
  return new Promise<void>((resolve) => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      subscription.remove();
      resolve();
    });
  });
}

type DeliveryMapProps = {
  ref: Ref<MapView>;
  region: Region;
  bottomInset: number;
  onReady: () => void;
  onRegionChangeComplete: (region: Region) => void;
};

const DeliveryMap = memo(function DeliveryMap({
  ref,
  region,
  bottomInset,
  onReady,
  onRegionChangeComplete,
}: DeliveryMapProps) {
  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFill}
      provider={PROVIDER_GOOGLE}
      initialRegion={region}
      mapPadding={{ top: 0, right: 0, bottom: bottomInset, left: 0 }}
      showsUserLocation
      showsMyLocationButton={false}
      toolbarEnabled={false}
      onMapReady={onReady}
      onRegionChangeComplete={onRegionChangeComplete}
    />
  );
});

function Header() {
  return (
    <View className="absolute left-4 right-4 top-2 flex-row items-center gap-3">
      <View className="h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-surface">
        <BackButton fallback="/checkout" />
      </View>
      <View className="flex-1 rounded-full border border-gray-200 bg-surface px-4 py-2.5">
        <Text className="text-[13px] font-bold text-foreground">Choose delivery location</Text>
      </View>
    </View>
  );
}

export default function SelectAddress() {
  const mapRef = useRef<MapView | null>(null);
  const [startRegion, setStartRegion] = useState<Region | null>(null);
  const [center, setCenter] = useState<Coordinates>(DEFAULT_REGION);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [lookup, setLookup] = useState<Lookup>({ status: "idle", address: null, error: null });
  const started = useRef(false);
  const mapReady = useRef(false);
  const pendingTarget = useRef<Coordinates | null>(null);
  const lookupId = useRef(0);
  const lastLookupKey = useRef("");
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resolveAddress = useCallback((target: Coordinates, force = false) => {
    const key = coordinateKey(target);
    if (!force && key === lastLookupKey.current) return;
    lastLookupKey.current = key;
    if (debounce.current) clearTimeout(debounce.current);
    const id = ++lookupId.current;
    setLookup((prev) => ({ ...prev, status: "loading", error: null }));
    debounce.current = setTimeout(async () => {
      try {
        const address = await geocodeApi.reverse(target.latitude, target.longitude);
        if (id === lookupId.current) setLookup({ status: "ready", address, error: null });
      } catch (lookupError) {
        if (id !== lookupId.current) return;
        lastLookupKey.current = "";
        setLookup({ status: "error", address: null, error: errorMessage(lookupError) });
      }
    }, 500);
  }, []);

  const focusOn = useCallback((target: Coordinates, animated: boolean) => {
    pendingTarget.current = target;
    whenAppActive().then(() => {
      const map = mapRef.current;
      if (!map || !mapReady.current || pendingTarget.current !== target) return;
      pendingTarget.current = null;
      const camera = { center: target, zoom: FOCUS_ZOOM };
      if (animated) map.animateCamera(camera, { duration: 500 });
      else map.setCamera(camera);
    });
  }, []);

  const startAt = useCallback((region: Region, coords: Coordinates | null) => {
    if (started.current) return;
    started.current = true;
    setCenter({ latitude: region.latitude, longitude: region.longitude });
    setStartRegion(region);
    if (coords) pendingTarget.current = coords;
  }, []);

  useEffect(() => {
    let active = true;
    getDeviceCoordinates({ askPermission: true, timeoutMs: 8000 }).then(
      (coords) => {
        if (active) startAt(regionAround(coords), coords);
      },
      (error: unknown) => {
        if (!active || started.current) return;
        setLocationError(errorMessage(error));
        startAt(DEFAULT_REGION, null);
      },
    );
    return () => {
      active = false;
      if (debounce.current) clearTimeout(debounce.current);
      lookupId.current += 1;
    };
  }, [startAt]);

  const handleMapReady = useCallback(() => {
    mapReady.current = true;
    if (pendingTarget.current) focusOn(pendingTarget.current, false);
    if (startRegion) resolveAddress(startRegion);
  }, [focusOn, resolveAddress, startRegion]);

  const handleUseMyLocation = () => {
    setIsLocating(true);
    setLocationError(null);
    getDeviceCoordinates({ askPermission: true })
      .then((coords) => focusOn(coords, true))
      .catch((error: unknown) => {
        const message = errorMessage(error);
        setLocationError(message);
        const needsSettings =
          error instanceof LocationError && (error.reason === "blocked" || error.reason === "disabled");
        Alert.alert(
          "Location unavailable",
          message,
          needsSettings
            ? [
                { text: "Cancel", style: "cancel" },
                { text: "Open settings", onPress: () => Linking.openSettings() },
              ]
            : undefined,
        );
      })
      .finally(() => setIsLocating(false));
  };

  const handleRegionChangeComplete = useCallback(
    async (region: Region) => {
      let next: Coordinates = { latitude: region.latitude, longitude: region.longitude };
      try {
        const camera = await mapRef.current?.getCamera();
        if (camera) next = camera.center;
      } catch {
        next = { latitude: region.latitude, longitude: region.longitude };
      }
      setCenter(next);
      resolveAddress(next);
    },
    [resolveAddress],
  );

  const submit = (street: string, city: string) => {
    router.navigate({
      pathname: "/checkout",
      params: {
        street,
        city,
        lat: center.latitude.toFixed(6),
        lng: center.longitude.toFixed(6),
      },
    });
  };

  const handleConfirm = () => {
    if (lookup.status === "loading" || lookup.status === "idle") {
      Alert.alert("Finding address", "Please wait a moment while Google Maps finds the address for this pin.");
      return;
    }
    if (!lookup.address) {
      Alert.alert(
        "Address not found",
        `${lookup.error ?? "This spot could not be looked up."} Use the pin coordinates instead?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Use coordinates", onPress: () => submit(`Pin ${coordinateKey(center)}`, "") },
        ],
      );
      return;
    }
    const { street, area, city } = lookup.address;
    submit(street, [area, city].filter(Boolean).join(", "));
  };

  if (!startRegion) {
    return (
      <View className="flex-1 bg-surface">
        <View className="flex-1 items-center justify-center gap-3 px-10">
          <View className="mb-2 h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Feather name="navigation" size={28} color={colors.primary} />
          </View>
          <Text className="text-base font-bold text-foreground">Finding your location…</Text>
          <Text className="text-center text-xs text-muted">
            The map will open right where you are so you can fine-tune the pin.
          </Text>
          <ActivityIndicator color={colors.primary} className="mt-2" />
          <Pressable
            accessibilityRole="button"
            onPress={() => startAt(DEFAULT_REGION, null)}
            className="mt-4 rounded-full border border-gray-200 px-5 py-2.5 active:opacity-70"
          >
            <Text className="text-sm font-bold text-primary">Choose on the map instead</Text>
          </Pressable>
        </View>
        <Header />
      </View>
    );
  }

  const subtitle = lookup.address
    ? [lookup.address.area, lookup.address.city, lookup.address.country].filter(Boolean).join(", ")
    : "";

  return (
    <View className="flex-1 bg-surface">
      <DeliveryMap
        ref={mapRef}
        region={startRegion}
        bottomInset={sheetHeight}
        onReady={handleMapReady}
        onRegionChangeComplete={handleRegionChangeComplete}
      />

      <View
        style={[StyleSheet.absoluteFill, { bottom: sheetHeight, pointerEvents: "none" }]}
        className="items-center justify-center"
      >
        <View className="items-center" style={{ marginBottom: 74 }}>
          <View className="rounded-full bg-foreground px-3 py-1.5">
            <Text className="text-[11px] font-bold text-white">
              {lookup.status === "loading" ? "Finding address…" : "Deliver here"}
            </Text>
          </View>
          <Entypo name="location-pin" size={46} color={colors.primary} />
        </View>
      </View>

      <Header />

      <View
        onLayout={(event) => setSheetHeight(Math.round(event.nativeEvent.layout.height))}
        className="absolute bottom-0 left-0 right-0 gap-3 rounded-t-[28px] border-t border-gray-200 bg-surface px-5 pb-6 pt-3"
      >
        <View className="h-1 w-10 self-center rounded-full bg-gray-200" />

        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
            <Feather name="map-pin" size={18} color={colors.primary} />
          </View>
          <View className="flex-1">
            <Text className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Delivery location
            </Text>
            {lookup.status === "loading" || lookup.status === "idle" ? (
              <View className="mt-1 flex-row items-center gap-2">
                <ActivityIndicator size="small" color={colors.primary} />
                <Text className="text-sm text-muted">Finding address…</Text>
              </View>
            ) : lookup.address ? (
              <>
                <Text numberOfLines={1} className="mt-0.5 text-[15px] font-bold text-foreground">
                  {lookup.address.street}
                </Text>
                {subtitle ? (
                  <Text numberOfLines={1} className="text-xs text-muted">
                    {subtitle}
                  </Text>
                ) : null}
              </>
            ) : (
              <Pressable onPress={() => resolveAddress(center, true)} className="active:opacity-70">
                <Text className="mt-0.5 text-[13px] font-semibold text-red-600">{lookup.error}</Text>
                <Text className="mt-0.5 text-xs font-bold text-primary">Tap to retry</Text>
              </Pressable>
            )}
          </View>
        </View>

        <Text className="text-[11px] text-muted">
          {coordinateKey(center).replace(",", ", ")} · Address lookup by Google Maps
        </Text>

        {locationError ? (
          <View className="rounded-xl bg-red-50 px-3 py-2">
            <Text className="text-xs text-red-700">{locationError}</Text>
          </View>
        ) : null}

        <View className="flex-row gap-2.5">
          <Pressable
            accessibilityRole="button"
            onPress={handleUseMyLocation}
            disabled={isLocating}
            className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-primary active:opacity-70"
          >
            {isLocating ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Feather name="crosshair" size={16} color={colors.primary} />
                <Text className="text-sm font-bold text-primary">My location</Text>
              </>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={handleConfirm}
            className="h-12 flex-[1.4] items-center justify-center rounded-2xl bg-primary active:opacity-80"
          >
            <Text className="text-sm font-bold text-white">Confirm location</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
