/**
 * App Update Service
 *
 * Thin wrapper around @capgo/capacitor-updater for over-the-air (OTA) updates.
 *
 * Native automatic updates are disabled in capacitor.config.ts (`autoUpdate:
 * false`): the plugin's foreground check restarted a large bundle download on
 * every resume, and backgrounding mid-download left partial ZIPs in the cache.
 * Instead, this service checks ONCE after a cold start, downloads the bundle
 * quietly and installs it on the NEXT cold start (Settings can still force a
 * check and install immediately). The one thing the app MUST do is call
 * `notifyAppReady()` after it has booted successfully — otherwise the plugin
 * assumes the update is broken and rolls back to the previous bundle. This
 * service does that and surfaces a few lifecycle logs.
 *
 * On the web (and anywhere the native plugin isn't available) every call is a
 * safe no-op, so this is harmless in the browser build and in tests.
 *
 * @module app/services
 */

import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { BUILD_INFO } from '../../build-info';

/** Outcome of a manual "check for updates" so the UI can message the user. */
export type ManualUpdateResult =
  | { status: 'updated'; version: string }     // downloaded + applied (reloading)
  | { status: 'uptodate'; version?: string }   // already on the latest bundle
  | { status: 'unsupported' }                   // web/no native plugin
  | { status: 'error'; error: string };

/** Result of a passive update check. `ok:false` means the CHECK itself failed
 *  (network/plugin error) — distinct from a successful check that found no
 *  newer bundle (`ok:true, available:false`). The old code collapsed both into
 *  "available:false", so a failed check was reported to the user as "you're on
 *  the latest version". */
export interface UpdateStatus {
  ok: boolean;
  available: boolean;
  version?: string;
  url?: string;
  checksum?: string;
  error?: string;
}

/** The OTA endpoint the native plugin is pointed at (capacitor.config.ts). Used
 *  as a direct fallback when the plugin's getLatest() returns nothing, so a
 *  plugin quirk can't mask a genuinely-available update. */
const OTA_URL = 'https://boostionary-feedback.nmsousa.workers.dev/ota';

@Injectable({
  providedIn: 'root',
})
export class AppUpdateService {
  private started = false;

  /**
   * Call once, as early as possible after the app boots. Tells the updater the
   * current bundle launched successfully (preventing rollback) and wires up
   * basic logging for update events.
   */
  async init(): Promise<void> {
    if (this.started) return;
    this.started = true;

    try {
      // Confirm the running bundle is healthy so the plugin keeps it (otherwise
      // the plugin assumes the bundle is broken and rolls back to the previous
      // one). Stale-bundle recovery is handled natively by `resetWhenUpdate`
      // (the APK's versionName now tracks package.json), so we don't force a
      // reset from JS here — that would undo a legitimately newer OTA bundle.
      await CapacitorUpdater.notifyAppReady();

      // Optional visibility into the OTA lifecycle.
      CapacitorUpdater.addListener('updateAvailable', info => {
        console.log('OTA: update available', info.bundle?.version);
      });
      CapacitorUpdater.addListener('downloadComplete', info => {
        console.log('OTA: new bundle downloaded', info.bundle?.version);
      });
      CapacitorUpdater.addListener('updateFailed', info => {
        console.warn('OTA: update failed', info.bundle?.version);
      });
    } catch (err) {
      // Web/no-plugin environments land here; nothing to do.
      console.debug('OTA updater not active:', err);
    }

    // Transparent update: check once per app start, download in the background
    // and apply on the next start. Never per foreground transition — that is
    // what caused the cache to grow on every alt-tab.
    this.startLaunchUpdate();
  }

  /**
   * Run the launch check without blocking startup. Errors are swallowed: an
   * offline launch must stay fully usable and try again next time.
   */
  private startLaunchUpdate(): void {
    if (!Capacitor.isNativePlatform()) return;
    void this.runLaunchUpdate().catch(err => {
      console.debug('OTA: launch update skipped', err);
    });
  }

  private async runLaunchUpdate(): Promise<void> {
    // The launch that just installed an update skips its own server check, so a
    // bad manifest can never trigger another download on the same boot.
    if (this.consumeJustApplied()) {
      const pending = this.readPending();
      // If the running build is still older, the applied bundle rolled back:
      // remember the failure so it is not downloaded in a loop.
      if (pending && this.isNewer(pending.version, BUILD_INFO.version)) {
        this.rememberFailure(pending.version);
      }
      this.clearPending();
      await this.removeStaleBundles();
      return;
    }

    // A bundle downloaded on a previous launch is installed before anything else.
    if (await this.applyPendingBundle()) return;

    // Drop copies left by older builds (each web bundle is ~190 MB on disk).
    await this.removeStaleBundles();

    const status = await this.getUpdateStatus();
    if (!status.ok || !status.available || !status.url || !status.version) return;
    // A bundle that already failed to boot must not be downloaded in a loop.
    if (this.failedVersion() === status.version) return;

    const bundle = await CapacitorUpdater.download({
      version: status.version,
      url: status.url,
      checksum: status.checksum,
    });
    this.writePending({ id: bundle.id, version: status.version });
    console.log('OTA: downloaded', status.version, '- installs on next launch');
  }

  /**
   * Install a quietly downloaded bundle at the start of a later launch. Returns
   * true when the bundle was applied (the JS context then reloads).
   */
  private async applyPendingBundle(): Promise<boolean> {
    const pending = this.readPending();
    if (!pending) return false;

    if (!this.isNewer(pending.version, BUILD_INFO.version)) {
      this.clearPending();
      return false;
    }

    try {
      const { bundles } = await CapacitorUpdater.list();
      const bundle = bundles.find(b => b.id === pending.id);
      if (!bundle || bundle.version !== pending.version) {
        // The plugin no longer has the bundle (rolled back or never downloaded).
        this.clearPending();
        return false;
      }
      if (bundle.status === 'downloading') {
        // It is still unpacking; leave it pending and skip the server check so
        // the next launch can apply it instead of starting another download.
        return true;
      }
      // download() reports the finished bundle as 'pending'; it becomes
      // 'success' only after set()/notifyAppReady(). Both are ready to apply.
      if (bundle.status !== 'pending' && bundle.status !== 'success') {
        if (bundle.status === 'error') this.rememberFailure(pending.version);
        this.clearPending();
        return false;
      }
      // set() normally never resolves: it destroys this JS context and reloads.
      // Record the version first so Home can confirm the silent update once.
      try { localStorage.setItem(AppUpdateService.JUST_UPDATED_KEY, pending.version); } catch { /* ignore */ }
      try { localStorage.setItem(AppUpdateService.JUST_APPLIED_KEY, '1'); } catch { /* ignore */ }
      await CapacitorUpdater.set({ id: pending.id });
      this.clearPending();
      return true;
    } catch (err) {
      this.rememberFailure(pending.version);
      this.clearPending();
      try { localStorage.removeItem(AppUpdateService.JUST_UPDATED_KEY); } catch { /* ignore */ }
      try { localStorage.removeItem(AppUpdateService.JUST_APPLIED_KEY); } catch { /* ignore */ }
      console.debug('OTA: pending update could not be applied', err);
      return false;
    }
  }

  /**
   * Remove downloaded bundles that are neither running nor queued to run.
   *
   * A failed apply used to leave one ~190 MB bundle behind per launch, and the
   * plugin's own cleanup only removes the immediately previous bundle. Deleting
   * every non-current copy reclaims that space without touching learner data or
   * the active bundle.
   */
  private async removeStaleBundles(): Promise<void> {
    try {
      const [{ bundles }, current, next] = await Promise.all([
        CapacitorUpdater.list(),
        CapacitorUpdater.current(),
        CapacitorUpdater.getNextBundle(),
      ]);
      const keep = new Set<string>(['builtin']);
      if (current?.bundle?.id) keep.add(current.bundle.id);
      if (next?.id) keep.add(next.id);

      for (const bundle of bundles) {
        if (!bundle?.id || keep.has(bundle.id)) continue;
        if (bundle.status === 'downloading' || bundle.status === 'deleting') continue;
        try {
          await CapacitorUpdater.delete({ id: bundle.id });
          console.log('OTA: removed stale bundle', bundle.version);
        } catch (err) {
          console.debug('OTA: stale bundle not removed', bundle.id, err);
        }
      }
    } catch (err) {
      console.debug('OTA: bundle cleanup skipped', err);
    }
  }

  private static readonly PENDING_KEY = 'boosted-ota-pending-bundle';
  private static readonly FAILED_KEY = 'boosted-ota-failed-version';
  private static readonly JUST_APPLIED_KEY = 'boosted-ota-just-applied';

  private consumeJustApplied(): boolean {
    try {
      if (localStorage.getItem(AppUpdateService.JUST_APPLIED_KEY) !== '1') return false;
      localStorage.removeItem(AppUpdateService.JUST_APPLIED_KEY);
      return true;
    } catch {
      return false;
    }
  }

  private readPending(): { id: string; version: string } | null {
    try {
      const raw = localStorage.getItem(AppUpdateService.PENDING_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { id?: unknown; version?: unknown };
      if (typeof parsed?.id !== 'string' || typeof parsed?.version !== 'string') return null;
      return { id: parsed.id, version: parsed.version };
    } catch {
      return null;
    }
  }

  private writePending(pending: { id: string; version: string }): void {
    try {
      localStorage.setItem(AppUpdateService.PENDING_KEY, JSON.stringify(pending));
    } catch { /* storage unavailable: retry next launch */ }
  }

  private clearPending(): void {
    try { localStorage.removeItem(AppUpdateService.PENDING_KEY); } catch { /* ignore */ }
  }

  private failedVersion(): string | null {
    try { return localStorage.getItem(AppUpdateService.FAILED_KEY); } catch { return null; }
  }

  private rememberFailure(version: string): void {
    try { localStorage.setItem(AppUpdateService.FAILED_KEY, version); } catch { /* ignore */ }
  }

  /**
   * Passively check whether a NEWER bundle than the one running is available,
   * WITHOUT downloading anything. Used to show a "new version" badge when the
   * Settings page opens. Compares the server manifest version against
   * BUILD_INFO.version (the version actually baked into the running web bundle)
   * — this is reliable, unlike the native plugin's `current()` which reports
   * 'builtin' and caused false "update available / download failed" loops.
   */
  async getUpdateStatus(): Promise<UpdateStatus> {
    if (!Capacitor.isNativePlatform()) return { ok: true, available: false };

    // Primary: ask the Capgo plugin. If it throws or returns nothing usable we
    // DON'T silently claim "up to date" — we fall back to the OTA endpoint, and
    // if that also fails we report the error so the UI can show it.
    let pluginError: string | undefined;
    try {
      const latest = await CapacitorUpdater.getLatest();
      const latestV = latest?.version;
      if (latestV && latest.url) {
        return {
          ok: true,
          available: this.isNewer(latestV, BUILD_INFO.version),
          version: latestV,
          url: latest.url,
          checksum: latest.checksum,
        };
      }
      // Plugin returned nothing actionable — fall through to the direct check.
    } catch (err) {
      pluginError = err instanceof Error ? err.message : String(err);
    }

    // Fallback: query the OTA worker directly with the running version. This is
    // the same endpoint the plugin uses; doing it ourselves avoids a plugin
    // state/cache quirk masking a genuinely-available update.
    try {
      const res = await fetch(`${OTA_URL}?current=${encodeURIComponent(BUILD_INFO.version)}`, {
        headers: { accept: 'application/json' },
      });
      if (!res.ok) {
        return { ok: false, available: false, error: pluginError ?? `OTA check HTTP ${res.status}` };
      }
      const data = await res.json() as { version?: string; url?: string; checksum?: string };
      if (!data?.version || !data.url) {
        // A valid response with no newer bundle = genuinely up to date.
        return { ok: true, available: false, version: data?.version };
      }
      return {
        ok: true,
        available: this.isNewer(data.version, BUILD_INFO.version),
        version: data.version,
        url: data.url,
        checksum: data.checksum,
      };
    } catch (err) {
      const fetchError = err instanceof Error ? err.message : String(err);
      return { ok: false, available: false, error: pluginError ?? fetchError };
    }
  }

  /**
   * Download the given bundle, set it as next, and reload into it immediately.
   * Called when the user taps the "new version available" badge. Guards against
   * re-downloading the version already running (BUILD_INFO.version).
   */
  async downloadAndApply(version: string, url: string, checksum?: string): Promise<ManualUpdateResult> {
    if (!Capacitor.isNativePlatform()) return { status: 'unsupported' };
    if (!this.isNewer(version, BUILD_INFO.version)) {
      return { status: 'uptodate', version };
    }
    try {
      const bundle = await CapacitorUpdater.download({ version, url, checksum });
      await CapacitorUpdater.set({ id: bundle.id });
      // reload() restarts the webview (lands on Home), wiping any toast we show
      // now. Persist the applied version so the NEXT boot can confirm it.
      try { localStorage.setItem(AppUpdateService.JUST_UPDATED_KEY, version); } catch { /* ignore */ }
      await CapacitorUpdater.reload();
      return { status: 'updated', version };
    } catch (err) {
      return { status: 'error', error: err instanceof Error ? err.message : String(err) };
    }
  }

  private static readonly JUST_UPDATED_KEY = 'boosted-just-updated-version';

  /**
   * If the app just reloaded into a freshly-applied OTA bundle, return that
   * version (once) so the UI can show a "Updated to x.y.z" confirmation. Clears
   * the flag so it only shows on the first boot after the update.
   */
  consumeJustUpdatedVersion(): string | null {
    try {
      const v = localStorage.getItem(AppUpdateService.JUST_UPDATED_KEY);
      if (v) {
        localStorage.removeItem(AppUpdateService.JUST_UPDATED_KEY);
        // Only confirm if the running bundle is actually that version now.
        if (v === BUILD_INFO.version) return v;
      }
    } catch { /* ignore */ }
    return null;
  }

  /**
   * Manually check + apply in one go (the Settings button). Checks passively
   * first (no download if we're already on the latest), then downloads only
   * when there's genuinely a newer version.
   */
  async checkForUpdateNow(): Promise<ManualUpdateResult> {
    if (!Capacitor.isNativePlatform()) return { status: 'unsupported' };
    const s = await this.getUpdateStatus();
    // The CHECK failed (network/plugin) — report it as an error, don't pretend
    // we're on the latest version (the old behaviour that hid this bug).
    if (!s.ok) {
      return { status: 'error', error: s.error ?? 'Update check failed' };
    }
    // Checked fine, but nothing newer than what's running.
    if (!s.available || !s.url || !s.version) {
      return { status: 'uptodate', version: s.version };
    }
    return this.downloadAndApply(s.version, s.url, s.checksum);
  }

  /** True when semver `a` is strictly greater than `b` (major.minor.patch). */
  private isNewer(a: string, b: string): boolean {
    const p = (v: string) => {
      const m = /(\d+)\.(\d+)\.(\d+)/.exec(v ?? '');
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
    };
    const pa = p(a), pb = p(b);
    for (let i = 0; i < 3; i++) {
      if (pa[i] > pb[i]) return true;
      if (pa[i] < pb[i]) return false;
    }
    return false;
  }
}
