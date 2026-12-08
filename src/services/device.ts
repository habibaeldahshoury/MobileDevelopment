import * as Application from "expo-application";
import { Platform } from "react-native";

let userId: Promise<string> | null = null;

async function resolveUserId() {
  try {
    if (Platform.OS === "android") {
      const androidId = Application.getAndroidId();
      if (androidId) return `android-${androidId}`;
    }
    if (Platform.OS === "ios") {
      const vendorId = await Application.getIosIdForVendorAsync();
      if (vendorId) return `ios-${vendorId}`;
    }
  } catch {
    return `${Platform.OS}-guest`;
  }
  return `${Platform.OS}-guest`;
}

export function getDeviceUserId() {
  if (!userId) {
    userId = resolveUserId();
  }
  return userId;
}
