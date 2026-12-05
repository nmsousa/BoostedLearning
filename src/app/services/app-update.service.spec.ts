import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BUILD_INFO } from '../../build-info';

const mocks = vi.hoisted(() => ({
  native: true,
  notifyAppReady: vi.fn(),
  addListener: vi.fn(),
  getLatest: vi.fn(),
  download: vi.fn(),
  list: vi.fn(),
  set: vi.fn(),
  current: vi.fn(),
  getNextBundle: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => mocks.native },
}));

vi.mock('@capgo/capacitor-updater', () => ({
  CapacitorUpdater: {
    notifyAppReady: mocks.notifyAppReady,
    addListener: mocks.addListener,
    getLatest: mocks.getLatest,
    download: mocks.download,
    list: mocks.list,
    set: mocks.set,
    current: mocks.current,
    getNextBundle: mocks.getNextBundle,
    delete: mocks.delete,
  },
}));

import { AppUpdateService } from './app-update.service';

const PENDING_KEY = 'boosted-ota-pending-bundle';
const FAILED_KEY = 'boosted-ota-failed-version';
const NEWER = '999.0.0';

describe('AppUpdateService launch updates', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocks.notifyAppReady.mockResolvedValue(undefined);
    mocks.download.mockResolvedValue({ id: 'bundle-new' });
    mocks.list.mockResolvedValue({ bundles: [] });
    mocks.set.mockResolvedValue(undefined);
    mocks.current.mockResolvedValue({
      bundle: { id: 'builtin', version: BUILD_INFO.version, status: 'success' },
      native: BUILD_INFO.version,
    });
    mocks.getNextBundle.mockResolvedValue(null);
    mocks.delete.mockResolvedValue(undefined);
    mocks.getLatest.mockResolvedValue({
      version: NEWER,
      url: 'https://example.test/bundle.zip',
      checksum: 'abc',
    });
  });

  it('downloads a newer bundle once and queues it for the next launch', async () => {
    const service = new AppUpdateService();
    await service.init();

    await vi.waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(1));
    expect(mocks.download).toHaveBeenCalledWith({
      version: NEWER,
      url: 'https://example.test/bundle.zip',
      checksum: 'abc',
    });
    expect(JSON.parse(localStorage.getItem(PENDING_KEY) ?? '{}')).toEqual({
      id: 'bundle-new',
      version: NEWER,
    });
    expect(mocks.set).not.toHaveBeenCalled();
  });

  it('does not download when the running build is already current', async () => {
    mocks.getLatest.mockResolvedValue({
      version: BUILD_INFO.version,
      url: 'https://example.test/bundle.zip',
      checksum: 'abc',
    });
    const service = new AppUpdateService();
    await service.init();

    await vi.waitFor(() => expect(mocks.getLatest).toHaveBeenCalled());
    await new Promise(r => setTimeout(r, 0));
    expect(mocks.download).not.toHaveBeenCalled();
  });

  it('installs a previously downloaded bundle at startup', async () => {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ id: 'bundle-new', version: NEWER }));
    // download() reports a finished bundle as 'pending', not 'success'.
    mocks.list.mockResolvedValue({
      bundles: [{ id: 'bundle-new', version: NEWER, status: 'pending' }],
    });
    const service = new AppUpdateService();
    await service.init();

    await vi.waitFor(() => expect(mocks.set).toHaveBeenCalledWith({ id: 'bundle-new' }));
    expect(localStorage.getItem(PENDING_KEY)).toBeNull();
    // The boot that applies an update must not immediately check/download again.
    expect(mocks.getLatest).not.toHaveBeenCalled();
  });

  it('deletes downloaded bundles that are not running or queued', async () => {
    mocks.getLatest.mockResolvedValue({
      version: BUILD_INFO.version,
      url: 'https://example.test/bundle.zip',
      checksum: 'abc',
    });
    mocks.list.mockResolvedValue({
      bundles: [
        { id: 'bundle-old', version: '0.0.1', status: 'pending' },
        { id: 'bundle-active', version: BUILD_INFO.version, status: 'success' },
      ],
    });
    mocks.current.mockResolvedValue({
      bundle: { id: 'bundle-active', version: BUILD_INFO.version, status: 'success' },
      native: BUILD_INFO.version,
    });
    const service = new AppUpdateService();
    await service.init();

    await vi.waitFor(() => expect(mocks.delete).toHaveBeenCalledWith({ id: 'bundle-old' }));
    expect(mocks.delete).not.toHaveBeenCalledWith({ id: 'bundle-active' });
  });

  it('keeps the queued bundle during cleanup', async () => {
    mocks.getNextBundle.mockResolvedValue({ id: 'bundle-next', version: NEWER, status: 'pending' });
    mocks.list.mockResolvedValue({
      bundles: [
        { id: 'bundle-old', version: '0.0.1', status: 'pending' },
        { id: 'bundle-next', version: NEWER, status: 'pending' },
      ],
    });
    const service = new AppUpdateService();
    await service.init();

    await vi.waitFor(() => expect(mocks.delete).toHaveBeenCalledWith({ id: 'bundle-old' }));
    expect(mocks.delete).not.toHaveBeenCalledWith({ id: 'bundle-next' });
  });

  it('records a rollback when the applied bundle did not become current', async () => {
    localStorage.setItem('boosted-ota-just-applied', '1');
    localStorage.setItem(PENDING_KEY, JSON.stringify({ id: 'bundle-new', version: NEWER }));
    const service = new AppUpdateService();
    await service.init();

    await new Promise(r => setTimeout(r, 0));
    expect(mocks.getLatest).not.toHaveBeenCalled();
    expect(localStorage.getItem(PENDING_KEY)).toBeNull();
    expect(localStorage.getItem(FAILED_KEY)).toBe(NEWER);
  });

  it('does not retry a version that already failed to boot', async () => {
    localStorage.setItem(FAILED_KEY, NEWER);
    const service = new AppUpdateService();
    await service.init();

    await vi.waitFor(() => expect(mocks.getLatest).toHaveBeenCalled());
    await new Promise(r => setTimeout(r, 0));
    expect(mocks.download).not.toHaveBeenCalled();
  });
});
