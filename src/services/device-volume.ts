/**
 * Device media volume (Android only). Returns null on the web or when the native
 * plugin is unavailable, so callers simply skip the check.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

export interface DeviceVolume {
  /** 0 (silent) to 1 (maximum) for the media stream. */
  level: number;
  muted: boolean;
}

interface DeviceVolumePlugin {
  getMusicVolume(): Promise<DeviceVolume>;
}

const DeviceVolumeNative = registerPlugin<DeviceVolumePlugin>('DeviceVolume');

export async function readDeviceVolume(): Promise<DeviceVolume | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return await DeviceVolumeNative.getMusicVolume();
  } catch {
    return null;
  }
}
