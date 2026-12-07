/**
 * Boostionary feedback Worker
 * ----------------------------------------------------------------------------
 * Receives a "report a problem" payload from the app and opens a GitHub issue
 * on the configured repository. The GitHub token lives ONLY here (as a Worker
 * secret), never in the app.
 *
 * Endpoint: POST /  (JSON body, see `FeedbackPayload`)
 * Response: 200 { ok: true, issue: <url> } | 4xx/5xx { ok: false, error }
 *
 * Secrets / vars (set with `wrangler secret put` or in wrangler.toml [vars]):
 *   GITHUB_TOKEN  (secret)  fine-grained PAT with "Issues: write" on the repo
 *   GITHUB_REPO   (var)     e.g. "nmsousa/BoostedLearning"
 *   ALLOWED_ORIGIN(var)     optional CORS origin allow-list (comma-separated);
 *                           defaults to "*" (fine for a mobile WebView)
 */

export interface Env {
  GITHUB_TOKEN: string;
  GITHUB_REPO: string;
  ALLOWED_ORIGIN?: string;
  /** Where the OTA manifest lives. Defaults to this repo's latest release. */
  OTA_MANIFEST_URL?: string;
}

interface Diagnostics {
  appVersion?: string;
  buildDate?: string;
  platform?: string;
  osVersion?: string;
  androidSdk?: number;
  model?: string;
  manufacturer?: string;
  webViewVersion?: string;
  screen?: string;
  dpr?: number;
  baseLanguage?: string;
  learningLanguage?: string;
  theme?: string;
  colorTheme?: string;
}

interface FeedbackPayload {
  reasons?: string[];
  word?: string | null;
  correctAnswer?: string | null;
  modeName?: string | null;
  learningLanguage?: string | null;
  note?: string | null;
  /** Free-text name/nick the tester set in Settings, so issues show who sent it. */
  testerName?: string | null;
  /** Kind of report: 'bug' (default) or 'suggestion'. */
  kind?: string | null;
  diagnostics?: Diagnostics;
  /** Set when kind === 'error' (automatic exception report). */
  error?: ErrorInfo;
}

/** Sanitize a tester name into a short, label-safe token. */
function cleanTester(name: unknown): string {
  return String(name ?? '')
    .trim()
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 40);
}

// --- Simple in-memory rate limit (per isolate). Not bulletproof, but enough
// to blunt accidental loops / casual abuse. For stronger limits add a KV or
// Durable Object, or Cloudflare Turnstile in front. ---
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 5; // max reports per IP per window
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter(t => now - t < RATE_WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > RATE_MAX;
}

function cors(env: Env): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN?.split(',')[0]?.trim() || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function json(body: unknown, status: number, env: Env): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors(env) },
  });
}

function clamp(s: unknown, max: number): string {
  return String(s ?? '').slice(0, max);
}

function buildIssue(p: FeedbackPayload): { title: string; body: string; labels: string[] } {
  const word = clamp(p.word, 120);
  const mode = clamp(p.modeName, 40);
  const reasons = Array.isArray(p.reasons) ? p.reasons.map(r => clamp(r, 40)) : [];
  const d = p.diagnostics ?? {};
  const tester = cleanTester(p.testerName);
  const kind = clamp(p.kind, 20).toLowerCase() === 'suggestion' ? 'suggestion' : 'bug';
  const kindLabel = kind === 'suggestion' ? 'Suggestion' : 'Bug';

  // Title: "[tester] Suggestion/Bug: <context>" so the list shows WHO + WHAT.
  const context = word || (mode ? `(${mode})` : '(no word)');
  const who = tester ? `[${tester}] ` : '';
  const title = `${who}${kindLabel}: ${context}${reasons.length ? ` — ${reasons[0]}` : ''}`;

  const note = clamp(p.note, 1000);
  const body = [
    `**Reporter:** ${tester || '(anonymous tester)'}`,
    `**Type:** ${kindLabel}`,
    `**Word:** ${word || '-'}`,
    `**Expected answer:** ${clamp(p.correctAnswer, 200) || '-'}`,
    `**Mode:** ${clamp(p.modeName, 40) || '-'}`,
    `**Reasons:** ${reasons.join(', ') || '-'}`,
    `**Note:** ${note || '-'}`,
    '',
    '<details><summary>Diagnostics</summary>',
    '',
    '```',
    `App:       ${clamp(d.appVersion, 40)} (${clamp(d.buildDate, 40)})`,
    `Platform:  ${clamp(d.platform, 20)} ${clamp(d.osVersion, 20)}${d.androidSdk ? ' / SDK ' + d.androidSdk : ''}`,
    `Device:    ${clamp(d.manufacturer, 40)} ${clamp(d.model, 60)}`,
    `WebView:   ${clamp(d.webViewVersion, 40)}`,
    `Screen:    ${clamp(d.screen, 20)} @${d.dpr ?? 1}x`,
    `Languages: learning ${clamp(d.learningLanguage, 10)}, base ${clamp(d.baseLanguage, 10)}`,
    `Theme:     ${clamp(d.theme, 20)} / ${clamp(d.colorTheme, 20)}`,
    '```',
    '</details>',
  ].join('\n');

  // Labels: 'feedback' + the kind; plus a per-tester label to filter by who.
  const labels = ['feedback', kind];
  if (tester) labels.push(`tester:${tester}`);

  return { title, body, labels };
}

// ===========================================================================
// OTA update endpoint (Capgo capacitor-updater, self-hosted "auto-update")
// ---------------------------------------------------------------------------
// The Capgo plugin POSTs an AppInfos body to its `updateUrl` on each launch and
// expects the SERVER to decide whether an update is due and, if so, return
// { version, url, checksum }. A static file can't do that (GitHub even rejects
// the POST with 422), so this endpoint:
//   1. reads the device's current bundle version from the POST body,
//   2. fetches the published manifest (GitHub latest-release updates.json),
//   3. returns the bundle only when the manifest version is strictly newer,
//      else returns a { message } so the plugin stays on the current bundle.
// Docs: https://capgo.app/docs/plugins/updater/self-hosted/auto-update/
// ===========================================================================

/** The POST body Capgo sends (only the fields we use are typed). */
interface CapgoAppInfos {
  platform?: string;
  /** The bundle currently running: a semver, or "builtin" for the APK's own. */
  version_name?: string;
  /** The native app version (from build.gradle) — fallback for "builtin". */
  version_build?: string;
}

/** Published manifest shape (what publish-ota.ps1 writes to the release). */
interface OtaManifest {
  version: string;
  url: string;
  checksum: string;
}

/** Parse a semver "a.b.c" into [a,b,c]; non-numeric parts become 0. */
function parseSemver(v: string): [number, number, number] {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(v ?? '');
  if (!m) return [0, 0, 0];
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** True when `a` is strictly greater than `b` (semver, major.minor.patch). */
function semverGreater(a: string, b: string): boolean {
  const pa = parseSemver(a), pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return true;
    if (pa[i] < pb[i]) return false;
  }
  return false;
}

async function handleOta(request: Request, env: Env): Promise<Response> {
  const manifestUrl =
    env.OTA_MANIFEST_URL ||
    `https://github.com/${env.GITHUB_REPO}/releases/latest/download/updates.json`;

  // The current running version. On POST it's in the body; allow GET (with an
  // optional ?current=x.y.z) for easy browser debugging.
  let current = 'builtin';
  if (request.method === 'POST') {
    try {
      const info = (await request.json()) as CapgoAppInfos;
      current = info.version_name || info.version_build || 'builtin';
    } catch {
      /* tolerate an empty/invalid body — treat as builtin */
    }
  } else {
    current = new URL(request.url).searchParams.get('current') || 'builtin';
  }

  // Fetch the published manifest (static GET works fine on GitHub releases).
  let manifest: OtaManifest;
  try {
    const res = await fetch(manifestUrl, {
      headers: { 'User-Agent': 'boostionary-ota-worker' },
      // Follow GitHub's redirect to the asset.
      redirect: 'follow',
    });
    if (!res.ok) {
      return json({ message: `manifest fetch failed (${res.status})` }, 200, env);
    }
    // Read as text and strip a leading UTF-8 BOM before parsing: PowerShell's
    // Set-Content -Encoding UTF8 writes a BOM, which res.json() chokes on.
    const raw = (await res.text()).replace(/^\uFEFF/, '');
    manifest = JSON.parse(raw) as OtaManifest;
  } catch (e) {
    return json({ message: `manifest unavailable: ${String(e)}` }, 200, env);
  }

  // "builtin" (or anything we can't parse) is treated as oldest, so a device on
  // the APK's bundled version always gets the first OTA.
  const isNewer =
    current === 'builtin' ? semverGreater(manifest.version, '0.0.0')
                          : semverGreater(manifest.version, current);

  if (!isNewer) {
    // No update: the plugin keeps the current bundle. A `message` key (per the
    // Capgo spec) means "don't set a version".
    return json({ message: 'up-to-date', version: manifest.version }, 200, env);
  }

  // Update available: returning `url` triggers the download.
  return json(
    { version: manifest.version, url: manifest.url, checksum: manifest.checksum },
    200,
    env,
  );
}

// ===========================================================================
// Automatic error reports (kind: 'error')
// ---------------------------------------------------------------------------
// The app reports uncaught JS errors with a stable fingerprint. The first
// report with a fingerprint opens an issue; later ones add a comment to that
// open issue (with the device/version) instead of opening a duplicate.
// ===========================================================================

/**
 * Automatic exception report. The app's `ErrorPayload` nests the stack trace
 * under `error` and sends the exception's own fields flat, so both shapes are
 * accepted; older apps may send no fingerprint at all.
 */
interface ErrorInfo {
  name?: string;
  message?: string;
  stack?: string;
  source?: string;
  route?: string;
  fingerprint?: string;
  /** The app's envelope: the exception lives here. */
  error?: ErrorInfo;
  testerName?: string | null;
  diagnostics?: Diagnostics;
}

async function handleError(payload: FeedbackPayload, env: Env): Promise<Response> {
  const raw = payload.error ?? {};
  const err: ErrorInfo = raw.error ?? raw;
  const fingerprint = clamp(raw.fingerprint ?? err.fingerprint, 64).replace(/[^a-z0-9]/gi, '').toLowerCase();
  const message = clamp(err.message, 300);
  if (!message) return json({ ok: false, error: 'Invalid error report' }, 422, env);

  const d = payload.diagnostics ?? raw.diagnostics ?? {};
  const tester = cleanTester(payload.testerName ?? raw.testerName);
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'boostionary-feedback-worker',
    'Content-Type': 'application/json',
  };
  const gh = `https://api.github.com/repos/${env.GITHUB_REPO}`;

  // Look for an open issue already carrying this fingerprint (none without one).
  const q = encodeURIComponent(`repo:${env.GITHUB_REPO} is:issue is:open label:auto-error "fp:${fingerprint}" in:body`);
  // Without a fingerprint there is nothing to group by: always open a new issue.
  const search = fingerprint
    ? await fetch(`https://api.github.com/search/issues?q=${q}&per_page=1`, { headers })
    : null;
  const found = search?.ok
    ? ((await search.json()) as { items?: { number: number; html_url: string }[] }).items?.[0]
    : undefined;

  const device = `${clamp(d.manufacturer, 40)} ${clamp(d.model, 60)}`.trim() || 'unknown device';
  const where = `${clamp(d.appVersion, 40)} on ${clamp(d.platform, 20)} ${clamp(d.osVersion, 20)} (${device})`;

  if (found) {
    const comment = [`Seen again: ${where}`, `Reporter: ${tester || 'anonymous'}`, `Route: ${clamp(err.route, 120) || '-'}`].join('\n\n');
    const res = await fetch(`${gh}/issues/${found.number}/comments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ body: comment }),
    });
    if (!res.ok) return json({ ok: false, error: `GitHub error ${res.status}` }, 502, env);
    return json({ ok: true, issue: found.html_url, duplicate: true }, 200, env);
  }

  const body = [
    `**Source:** ${clamp(err.source, 20) || '-'}`,
    `**Route:** ${clamp(err.route, 120) || '-'}`,
    `**Reporter:** ${tester || '(anonymous tester)'}`,
    `**Device:** ${where}`,
    '',
    '```',
    `${clamp(err.name, 60)}: ${message}`,
    clamp(err.stack, 2000),
    '```',
    ...(fingerprint ? ['', `<!-- fp:${fingerprint} -->`, `fp:${fingerprint}`] : []),
  ].join('\n');

  const res = await fetch(`${gh}/issues`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: `[auto] ${clamp(err.name, 40) || 'Error'}: ${message.slice(0, 120)}`,
      body,
      labels: ['auto-error'],
    }),
  });
  if (!res.ok) return json({ ok: false, error: `GitHub error ${res.status}` }, 502, env);
  const issue = (await res.json()) as { html_url?: string };
  return json({ ok: true, issue: issue.html_url }, 200, env);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors(env) });
    }

    // Route by path: /ota = OTA update check, everything else = feedback.
    const path = new URL(request.url).pathname.replace(/\/+$/, '');
    if (path === '/ota') {
      if (request.method !== 'POST' && request.method !== 'GET') {
        return json({ message: 'method not allowed' }, 405, env);
      }
      return handleOta(request, env);
    }

    if (request.method !== 'POST') {
      return json({ ok: false, error: 'Method not allowed' }, 405, env);
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (rateLimited(ip)) {
      return json({ ok: false, error: 'Too many reports, try again later.' }, 429, env);
    }

    let payload: FeedbackPayload;
    try {
      payload = (await request.json()) as FeedbackPayload;
    } catch {
      return json({ ok: false, error: 'Invalid JSON' }, 400, env);
    }

    if (payload.kind === 'error') return handleError(payload, env);

    // Minimal validation: must have at least one reason, a note, or a word.
    const hasReason = Array.isArray(payload.reasons) && payload.reasons.length > 0;
    const hasNote = typeof payload.note === 'string' && payload.note.trim().length > 0;
    if (!hasReason && !hasNote && !payload.word) {
      return json({ ok: false, error: 'Empty report' }, 422, env);
    }

    const { title, body, labels } = buildIssue(payload);

    const ghRes = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'boostionary-feedback-worker',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title, body, labels }),
    });

    if (!ghRes.ok) {
      const detail = await ghRes.text();
      return json({ ok: false, error: `GitHub error ${ghRes.status}`, detail }, 502, env);
    }

    const issue = (await ghRes.json()) as { html_url?: string };
    return json({ ok: true, issue: issue.html_url }, 200, env);
  },
};
