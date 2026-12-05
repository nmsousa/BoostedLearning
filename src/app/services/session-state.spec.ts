import { describe, it, expect, vi, beforeEach } from 'vitest';

const core = vi.hoisted(() => {
  const wasRecreated = vi.fn();
  return {
    wasRecreated,
    mod: {
      Capacitor: { isNativePlatform: vi.fn(), isPluginAvailable: vi.fn() },
      registerPlugin: vi.fn(() => ({ wasRecreated })),
    },
  };
});

vi.mock('@capacitor/core', () => core.mod);

import { Capacitor } from '@capacitor/core';
import { wasActivityRecreated } from './session-state';

const platform = vi.mocked(Capacitor);

describe('wasActivityRecreated', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    platform.isNativePlatform.mockReturnValue(true);
    platform.isPluginAvailable.mockReturnValue(true);
  });

  it('is false on the web, where the restore never runs', async () => {
    platform.isNativePlatform.mockReturnValue(false);
    await expect(wasActivityRecreated()).resolves.toBe(false);
    expect(platform.isPluginAvailable).not.toHaveBeenCalled();
  });

  it('reports a background restart from the native plugin', async () => {
    core.wasRecreated.mockResolvedValue({ recreated: true });
    await expect(wasActivityRecreated()).resolves.toBe(true);
  });

  it('reports a fresh launch from the native plugin', async () => {
    core.wasRecreated.mockResolvedValue({ recreated: false });
    await expect(wasActivityRecreated()).resolves.toBe(false);
  });

  it('keeps the old always-restore behaviour on an APK without the plugin', async () => {
    platform.isPluginAvailable.mockReturnValue(false);
    await expect(wasActivityRecreated()).resolves.toBe(true);
    expect(core.wasRecreated).not.toHaveBeenCalled();
  });

  it('falls back to restoring when the plugin call fails', async () => {
    core.wasRecreated.mockRejectedValue(new Error('bridge unavailable'));
    await expect(wasActivityRecreated()).resolves.toBe(true);
  });
});
