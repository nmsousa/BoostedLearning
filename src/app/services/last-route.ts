/**
 * Remembers the last in-app screen (e.g. an exercise) so that when Android
 * recreates the app after killing it in the background, the learner returns
 * to the same screen instead of the home page.
 *
 * A fresh launch — the learner closed the app — must NOT reopen that screen:
 * see `routeToRestoreOnLaunch`. Only the route string is stored; progress
 * itself lives in IndexedDB.
 *
 * @module app/services
 */

/** localStorage key holding the last restorable URL. */
export const LAST_ROUTE_KEY = 'boostionary.lastRoute';

/** True for a real screen the learner could return to (not the home page). */
export function isRestorableRoute(url: string | null | undefined): url is string {
  if (!url || !url.startsWith('/')) return false;
  const path = url.split(/[?#]/)[0];
  return path !== '/' && path !== '/home';
}

/** True when the URL is the home page (or the root that redirects to it). */
export function isHomeRoute(url: string): boolean {
  const path = url.split(/[?#]/)[0];
  return path === '/' || path === '/home';
}

/** Minimal storage surface so the helpers can be tested without a DOM. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Stores a restorable URL; clears the stored one when the learner is on home. */
export function rememberRoute(store: KeyValueStore, url: string): void {
  if (isRestorableRoute(url)) store.setItem(LAST_ROUTE_KEY, url);
  else if (isHomeRoute(url)) store.removeItem(LAST_ROUTE_KEY);
}

/** Returns the stored URL when it is still a restorable route. */
export function readRememberedRoute(store: KeyValueStore): string | null {
  const saved = store.getItem(LAST_ROUTE_KEY);
  return isRestorableRoute(saved) ? saved : null;
}

/**
 * Route to reopen on this launch, or null to start at home.
 *
 * Only a launch that continued a task the system saved (the app was killed
 * in the background) restores the screen; a fresh launch after the learner
 * closed the app starts at home and clears the saved route.
 */
export function routeToRestoreOnLaunch(saved: string | null, activityRecreated: boolean): string | null {
  return activityRecreated && isRestorableRoute(saved) ? saved : null;
}
