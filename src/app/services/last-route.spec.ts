import { describe, it, expect } from 'vitest';
import {
  LAST_ROUTE_KEY,
  isRestorableRoute,
  readRememberedRoute,
  rememberRoute,
  routeToRestoreOnLaunch,
  type KeyValueStore,
} from './last-route';

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = value; },
    removeItem: (key) => { delete data[key]; },
  };
}

describe('isRestorableRoute', () => {
  it('accepts exercise and tool screens', () => {
    expect(isRestorableRoute('/flashcards/study/42')).toBe(true);
    expect(isRestorableRoute('/tier/a1?x=1')).toBe(true);
  });

  it('rejects home, root, empty and non-path values', () => {
    expect(isRestorableRoute('/')).toBe(false);
    expect(isRestorableRoute('/home')).toBe(false);
    expect(isRestorableRoute('/home?tab=1')).toBe(false);
    expect(isRestorableRoute('')).toBe(false);
    expect(isRestorableRoute(null)).toBe(false);
    expect(isRestorableRoute('https://example.com')).toBe(false);
  });
});

describe('rememberRoute', () => {
  it('stores an exercise URL', () => {
    const store = memoryStore();
    rememberRoute(store, '/flashcards/write/7');
    expect(store.data[LAST_ROUTE_KEY]).toBe('/flashcards/write/7');
  });

  it('clears the stored URL when the learner goes home', () => {
    const store = memoryStore({ [LAST_ROUTE_KEY]: '/flashcards/write/7' });
    rememberRoute(store, '/home');
    expect(store.data[LAST_ROUTE_KEY]).toBeUndefined();
  });

  it('keeps the stored URL on transitional routes it does not handle', () => {
    const store = memoryStore({ [LAST_ROUTE_KEY]: '/flashcards/write/7' });
    rememberRoute(store, 'not-a-path');
    expect(store.data[LAST_ROUTE_KEY]).toBe('/flashcards/write/7');
  });
});

describe('routeToRestoreOnLaunch', () => {
  it('reopens the saved screen when the system recreated the activity', () => {
    expect(routeToRestoreOnLaunch('/flashcards/write/7', true)).toBe('/flashcards/write/7');
  });

  it('stays home when the learner closed and reopened the app', () => {
    expect(routeToRestoreOnLaunch('/flashcards/write/7', false)).toBeNull();
  });

  it('ignores home and missing values even after a background restart', () => {
    expect(routeToRestoreOnLaunch('/home', true)).toBeNull();
    expect(routeToRestoreOnLaunch('/', true)).toBeNull();
    expect(routeToRestoreOnLaunch(null, true)).toBeNull();
  });
});

describe('readRememberedRoute', () => {
  it('returns the stored exercise URL', () => {
    expect(readRememberedRoute(memoryStore({ [LAST_ROUTE_KEY]: '/flashcards/quiz/3' }))).toBe('/flashcards/quiz/3');
  });

  it('returns null when nothing or a non-restorable value is stored', () => {
    expect(readRememberedRoute(memoryStore())).toBeNull();
    expect(readRememberedRoute(memoryStore({ [LAST_ROUTE_KEY]: '/home' }))).toBeNull();
  });
});
