# Boostionary — AI Coding Instructions

## Project essentials
- Product: Boostionary, a local-first language-learning app (French and Dutch).
- Stack: Angular 22, Ionic 9, TypeScript 6, Capacitor 8.
- Persistence: Dexie / IndexedDB. Spaced repetition: `ts-fsrs`.
- Tests: Vitest + fast-check.
- Android app ID: `com.boostedlearning.app`; Capacitor web output: `www`.
- Follow existing architecture and coding patterns. Do not introduce dependencies without a clear need.

## Token-efficient workflow
1. Read this file first.
2. Understand the task and identify the smallest relevant area of the codebase.
3. Search for relevant symbols, imports, callers and tests before opening files.
4. Read only the files needed to understand and implement the change. Avoid dumping the repository, entire folders or large files.
5. Reuse existing services, models, utilities and UI patterns. Do not reinvent existing functionality.
6. Do not re-read documentation or files already understood in the current task unless necessary.
7. Do not provide lengthy progress narration. Report concise findings, decisions, changed files and test results.
8. If the task is unclear, ask one focused question rather than exploring unrelated areas.

## Architecture and important locations
- `src/app/`: Angular/Ionic application, pages, components and application services.
- `src/core/`: framework-independent domain logic. Keep this layer free of Angular/Ionic dependencies.
- `src/persistence/`: Dexie / IndexedDB persistence.
- `src/services/`: platform-level services.
- `src/app/maps/tree/`: Tree curriculum and progression.
- `src/app/maps/explore-plus/lessons/`: authored CEFR lessons and lesson helpers.
- `src/app/shared/`: shared application functionality, including the What's New modal.
- `src/app/services/changelog.ts`: in-app version history and What's New notes.
- `src/build-info.ts`: generated build metadata; never edit manually.
- `scripts/`: build metadata, curriculum exports, audio and OTA publishing tools.
- `docs/`: project documentation and algorithm specifications.
- `worker/`: Cloudflare Worker used by the OTA update endpoint.

## Critical curriculum rules
- Tree and Explore+ are separate curriculum systems. Do not mix their data models or progression logic.
- Tree curriculum source: `src/app/maps/tree/tree-curriculum.ts`. Its generated readable export is `docs/EXPLORE-CONTENT.md`; do not edit the export manually.
- Explore+ lesson sources: `src/app/maps/explore-plus/lessons/`. Its generated export is `docs/EXPLORE-PLUS-LESSONS.md`; do not edit the export manually.
- Explore+ lesson contracts and helpers are in `lesson-types.ts` and `lessons.ts`.
- Preserve published lesson IDs and ordering. Each CEFR band owns 40 fixed level slots. Never insert, remove or reorder lessons in the middle of a band: saved progress depends on position.
- Add new lessons at the end of their band.
- Preserve the lesson schema and validation rules. Run the relevant tests after curriculum changes.
- Read `docs/LEVEL-ALGORITHM.md` before changing level progression, rounds, scoring, stars, unlocking or word selection.
- Do not assume generated content, lesson content and runtime-generated phrases are interchangeable.
- Learner-facing prose must not include parenthetical authoring notes such as `(tu)`, `(formal)` or `(masculine)`. Put person, register and gender in metadata badges; keep translations natural.
- Answer options must never reveal the correct answer: never let capitalisation, spacing or formatting single out one option. An option keeps the word's own form, so proper nouns and words that are always capitalised ("Paris", "Marie") keep their capital. A capital that exists only because the word opens the sentence belongs to the slot, not to the answer: when the blank is sentence-initial, give EVERY option that capital via `optionLabel` (`src/app/shared/option-case.ts`) instead of leaving the correct option as the only capitalised one. Add a regression test for each new option builder, including authored Explore+ sentences whose key word comes first.

## Engineering rules
- Preserve existing user progress and backward compatibility, especially IndexedDB schemas, migrations, stored IDs, level positions and progress keys.
- Before changing persistence, inspect existing entities, database versions, migrations and all relevant readers/writers.
- Prefer small, focused changes. Avoid unrelated refactors, broad formatting changes and speculative abstractions.
- Ionic content padding variables that Ionic feeds into `calc()` (`--padding-top`, `--padding-bottom`) must carry a unit, e.g. `0px`, never a bare `0`. A unitless zero makes the `calc()` invalid, silently drops the padding, and slides fullscreen content up under the translucent header (text showing through the progress bar). Use `--padding-start`/`--padding-end` for horizontal padding.
- Follow existing Angular, Ionic, RxJS and TypeScript conventions.
- Keep business logic testable; prefer pure functions in `src/core/` where appropriate.
- Add or update tests for changed behaviour, including edge cases and regressions.
- Never silently change learning content, accepted answers, scoring, progression or CEFR difficulty.
- Protect offline-first behaviour. Do not add a runtime network dependency without explicit justification.
- Do not expose secrets. Never read, print, commit or transmit `.env` values, API keys, tokens or credentials.

## Build and test commands
- Development: `npm start`
- Production web build: `npm run build`
- Full tests: `npm test`
- Core tests: `npm run test:core`
- Lint: `npm run lint`
- Android web build/sync: `ionic build` then `npx cap sync android`

Run the narrowest relevant tests first, then the broader checks appropriate to the change. Report commands that were not run.

## Release procedure — follow this whenever asked to prepare/release a version

The normal release is an **OTA web update** published as a GitHub Release. The existing publishing script is `scripts/publish-ota.ps1`. Do not invent a second publishing workflow or manually assemble the OTA ZIP/manifest.

### Understand the release mechanism
- OTA updates include the Angular/Ionic web layer: application code, styles, web assets, curriculum and bundled audio.
- Native changes (adding/removing a Capacitor plugin, changing native Android configuration, or changing native code / Capacitor setup) require a new Android APK; an OTA release alone is insufficient. Read `docs/OTA-UPDATES.md` and the Android build instructions in `README.md` when this applies.
- `scripts/publish-ota.ps1 -Version X.Y.Z` builds the web app, packages `www` with the Capgo CLI, generates `scripts/ota-out/updates.json`, and creates GitHub Release tag `vX.Y.Z` with the ZIP and manifest attached.
- The script does **not** bump `package.json`, update the in-app changelog, commit or push source changes. Those are separate preparation steps.
- GitHub CLI (`gh`) must be installed, authenticated and have write access to `nmsousa/BoostedLearning`.

### When preparing a release
1. Inspect `git status` and the actual diff since the previous release. Never assume which changes are included. Preserve unrelated/uncommitted user changes.
2. Determine the next version from `package.json` and the latest published OTA release/manifest. Use semantic versioning; normally increment the patch for a routine fix, minor for a backward-compatible feature set, major only for a breaking change. Never reuse an existing release tag.
3. Summarise the user-visible changes from the actual diff. Write concise, non-technical, user-facing notes. Do not list internal refactors unless they affect users. Group related changes; do not invent features or claim unverified fixes.
4. Update `package.json` `version`.
5. Prepend the matching entry to `src/app/services/changelog.ts` (newest first). Keep older entries intact. The entry must have:
   - `version` exactly matching `package.json`;
   - `date` as an ISO-8601 UTC timestamp (for example `2026-12-01T16:30:00Z`), captured immediately before the release build/publish. This is the recorded release/build time shown in What's New; it is not the exact GitHub `published_at` value, which is only known after publication;
   - `notes` matching the user-facing GitHub Release notes.
6. The What's New UI is already wired: `src/app/shared/changelog-modal.component.ts` formats `entry.date` using the device locale and displays both date and time. Do not modify the modal just to add a release entry. A missing/invalid date is hidden. `scripts/gen-build-info.mjs` independently records the build timestamp in `src/build-info.ts`; this is the build time, while the changelog timestamp is the recorded release/build time intended for users.
7. Build metadata is separate: `scripts/gen-build-info.mjs` runs automatically through the `prebuild` hook and generates `src/build-info.ts` with the build timestamp. Settings/About displays this build timestamp. Never edit `src/build-info.ts` manually. The same script syncs Android `versionName` and `versionCode` from `package.json`; do not edit `android/app/build.gradle` by hand.
8. Keep the in-app changelog notes and GitHub Release notes passed to `-Notes` consistent. Use the same wording or a concise equivalent.
9. Run relevant tests and `npm run build`. Investigate real failures; do not dismiss failing tests as harmless. Existing warnings are not automatically failures.
10. Review the final diff, including the version and changelog. Check that no secrets, generated build output or unrelated changes are included.
11. Commit and push source changes before publishing, if the user has authorised those actions. The release script itself does not commit or push.
12. Publish from the repository root in Windows PowerShell:
    - Optional package-only check: `./scripts/publish-ota.ps1 -Version X.Y.Z -NoPublish`
    - Actual OTA release: `./scripts/publish-ota.ps1 -Version X.Y.Z -Notes "..." `
13. Verify the release by checking `https://github.com/nmsousa/BoostedLearning/releases/latest/download/updates.json`; its `version` must equal the intended version. Confirm the GitHub Release contains both `bundle-X.Y.Z.zip` and `updates.json`.
14. Report the version, release URL, timestamp recorded in the changelog, tests/build results and whether this was OTA-only or also requires a new APK.

### Release safety
- A request to **prepare** a release means prepare version/changelog/notes and validate locally; it does not by itself authorise committing, pushing or publishing.
- Only commit, push, tag, create a GitHub Release, or distribute an APK when the user explicitly asks for that action.
- Never publish if tests/build fail, the version is not higher than the latest published version, or the release contents are unclear. Explain the blocker.
- Do not use `git add -A` blindly. Stage only intended files after checking `git status` and the diff.
- Do not delete or overwrite a published GitHub Release to reuse its version.

## Safety and delivery
- Do not commit, push, create releases, publish OTA updates, deploy or modify remote resources unless explicitly requested.
- Do not change application version or changelog unless the task requires a release.
- Do not overwrite or discard existing user changes. Inspect `git status` before editing and preserve unrelated modifications.
- Do not modify generated files when an authoritative source file exists.
- Before finishing, inspect the diff for unintended changes and report files changed, behaviour changed, tests run and remaining risks.

## Documentation priority
When documentation and implementation appear inconsistent, inspect the actual implementation and tests. Do not assume documentation is current. Update documentation only when the task changes documented behaviour.
