# Over-the-air (OTA) updates

This app uses [`@capgo/capacitor-updater`](https://github.com/Cap-go/capacitor-updater)
in **self-hosted** mode to deliver web-layer updates to testers without
distributing a new APK. Bundles are hosted on this repository's GitHub Releases;
a Cloudflare Worker provides the update-check endpoint.

## How it works

Updates are **silent but launch-only**. Capgo's native foreground check is
disabled because it restarted a large bundle download on every resume, and
backgrounding mid-download left partial ZIPs in the app cache. Instead,
`AppUpdateService` checks once per cold start, downloads the new bundle in the
background and installs it on the next launch. Settings can force a check and
install immediately (useful for admins/testers). The check POSTs to the
configured `updateUrl`; the Worker compares the installed bundle version with
the latest release manifest and returns the bundle details only when a newer
version is available.

1. `capacitor.config.ts` points `CapacitorUpdater.updateUrl` at
   `https://boostionary-feedback.nmsousa.workers.dev/ota`.
2. On a cold start (or when Settings checks), the app POSTs its current
   bundle version to `/ota`. `worker/src/index.ts` fetches the latest
   release's `updates.json` and compares versions using semver.
3. If an update is available, the app downloads `bundle-<version>.zip` and
   verifies its checksum. Capgo reports a finished download as `pending`, so
   that status is treated as ready to install. The launch flow installs it on
   the next launch; Settings installs it immediately.
4. `AppUpdateService.init()` calls `notifyAppReady()` so a healthy launch is
   not rolled back.
5. At launch, copies that are neither running nor queued are deleted. An
   extracted web bundle is roughly 190 MB, so abandoned copies must not be
   allowed to accumulate.

Installs made before the `pending` status was recognised have a one-time
native repair: `MainActivity` points Capacitor back at the built-in web assets
and deletes `files/versions` on the first cold start. Learner progress lives in
IndexedDB/localStorage and is not touched.

The `updateUrl` is baked into the native app. Changing it, or initially adding
the Worker, requires a new APK. After that, web-layer changes can ship over OTA.

**OTA scope:** Angular/Ionic code, styles, web assets, curriculum and bundled
audio. Native changes (adding/removing a Capacitor plugin, changing native
configuration or native code, or changing the Capacitor native setup) require
a new Android APK.

## The release workflow

The authoritative step-by-step release checklist is in the repository-root
[`AGENTS.md`](../AGENTS.md), under **Release procedure**. Follow it for every
release. This avoids having multiple, conflicting release procedures.

The publishing script is `scripts/publish-ota.ps1`. Run it from the repository
root in Windows PowerShell:

```powershell
# Optional: build and package without publishing
./scripts/publish-ota.ps1 -Version X.Y.Z -NoPublish

# Build, package and publish the GitHub Release
./scripts/publish-ota.ps1 -Version X.Y.Z -Notes "User-facing release notes"
```

The script builds the web app, packages `www` in Capgo's required ZIP format,
generates `scripts/ota-out/updates.json` with the bundle URL and checksum, and
creates GitHub Release `vX.Y.Z` with both assets attached. It requires the
GitHub CLI (`gh`) to be installed and authenticated with write access to
`nmsousa/BoostedLearning`.

### Version, changelog and timestamps

A release requires coordinated updates to:

- `package.json`: the new semantic version.
- `src/app/services/changelog.ts`: a new entry at the top of `CHANGELOG`,
  with the same version, user-facing notes and an ISO-8601 UTC `date`.
- GitHub Release notes: keep these consistent with the in-app changelog notes.

The What's New screen is data-driven. It reads `CHANGELOG` and formats the
entry's `date` as a localised date and time in
`src/app/shared/changelog-modal.component.ts`. Adding a new release entry to
the changelog is sufficient; do not create a separate What's New page entry.

Separately, `scripts/gen-build-info.mjs` runs automatically before builds and
generates `src/build-info.ts` with the app version and build timestamp. The
Settings/About screen displays this build timestamp. Do not edit the generated
file manually. The same script synchronises Android `versionName` and
`versionCode` from `package.json`.

The changelog date is the recorded release/build timestamp captured immediately
before the release build/publish. It is intentionally close to publication,
but is not the exact GitHub `published_at` timestamp (which only exists after
the release is published). The build-info timestamp is generated automatically
when the bundle is built. They describe different moments and should not be
confused.

## Verify a published OTA release

Check the latest manifest:

```powershell
curl.exe -sL "https://github.com/nmsousa/BoostedLearning/releases/latest/download/updates.json"
```

Confirm its `version` matches the intended release and that the GitHub Release
contains both `bundle-X.Y.Z.zip` and `updates.json`. Testers with the app
installed receive the update on a subsequent launch, and it is applied on the
following app start.
