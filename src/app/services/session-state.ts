/**
 * Launch-state gate for the "return to the last screen" behaviour.
 *
 * The learner should come back to the exercise after a short trip to another
 * app (screenshot, share sheet, an incoming message), but a full close and
 * reopen must start at home. Both look identical in JavaScript — the web view
 * boots from scratch either way — so the Android side reports which one it
 * was: the activity is recreated from its saved state only when the system
 * killed the app in the background.
 *
 * @module app/services
 */

import { Capacitor, registerPlugin } from '@capacitor/core';

interface SessionStatePlugin {
  /** True when this launch resumed a task the system had saved. */
  wasRecreated(): Promise<{ recreated: boolean }>;
}

const SessionState = registerPlugin<SessionStatePlugin>('SessionState');

/**
 * True when this launch is a background restart (restore the last screen) and
 * false for a fresh launch after the learner closed the app (go home).
 *
 * APKs built before the plugin existed fall back to the old always-restore
 * behaviour, so an OTA update alone never makes the app lose the screen it
 * used to bring back.
 */
export async function wasActivityRecreated(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  if (!Capacitor.isPluginAvailable('SessionState')) return true;
  try {
    const result = await SessionState.wasRecreated();
    return result?.recreated === true;
  } catch {
    return true;
  }
}
