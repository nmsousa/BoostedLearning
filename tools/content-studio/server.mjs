/**
 * Boostionary Content Studio — local-only server.
 *
 *   npm run content:studio            # http://127.0.0.1:4317
 *   npm run content:studio -- --port 5000
 *
 * Developer tool. Not part of the app, never bundled into `www`, never shipped by
 * OTA. It runs the same check the CLI runs and serves the report; it owns no rule.
 *
 * Binds to 127.0.0.1 only, serves a fixed file list out of ./public (no static
 * directory traversal), and sends no CORS header: nothing outside this machine or
 * another origin can read the report.
 */
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const publicDir = join(here, 'public');
const host = '127.0.0.1';

const args = process.argv.slice(2);
const open = args.includes('--open');
const port = Number(process.env.PORT ?? 4317);

/**
 * Every studio source change bumps this. It is not a content revision: it exists so
 * that opening `/` with a stale cached app.js cannot leave a dead button on screen.
 */
const STUDIO_VERSION = 30;

/**
 * The lesson files the studio can propose insertions into, by band id. Written
 * content is always appended next to the other sentences of its own band.
 */
const BAND_FILES = {
  a1: 'lessons-a1.ts',
  a2: 'lessons-a2.ts',
  b1: 'lessons-b1.ts',
  b2: 'lessons-b2.ts',
};

const ASSETS = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/plan.js': ['plan.js', 'text/javascript; charset=utf-8'],
  '/plan-ui.js': ['plan-ui.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
};

let cache = null;
let running = null;

/** Run the real checker. This is the only place content is read. */
function runCheck() {
  if (running) return running;
  running = new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [join(root, 'scripts', 'content-check.mjs'), '--json'],
      { cwd: root, maxBuffer: 64 * 1024 * 1024 },
      (error, stdout, stderr) => {
        running = null;
        // The checker exits 1 when it finds errors: that is a successful scan.
        if (error && !stdout) return reject(new Error(stderr || error.message));
        try {
          cache = { at: Date.now(), report: JSON.parse(stdout) };
          resolve(cache);
        } catch (parseError) {
          reject(new Error(`Unreadable report: ${parseError.message}`));
        }
      },
    );
  });
  return running;
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

async function serveAsset(path, res) {
  const asset = ASSETS[path];
  if (!asset) return send(res, 404, JSON.stringify({ error: 'Not found' }));
  const [file, type] = asset;
  const target = normalize(join(publicDir, file));
  if (!target.startsWith(publicDir + sep)) return send(res, 403, JSON.stringify({ error: 'Forbidden' }));
  let body = await readFile(target, 'utf8');
  // Every served file carries the version, so a bump reloads the whole client
  // instead of leaving a stale module next to a fresh one.
  body = body.replaceAll('__V__', String(STUDIO_VERSION));
  send(res, 200, body, type);
}

const BODY_LIMIT = 256 * 1024;

/** Read and parse a JSON request body; rejects anything that is not a bounded object. */
function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Body must be an object');
        resolve(body);
      } catch (error) {
        reject(new Error(`Invalid JSON: ${error.message}`));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Render a sentence, or a whole lesson, as the TypeScript the lesson files are
 * written in. The conversion is deliberately literal: it produces an insertion
 * that passes `npm test` unchanged, and a human merges or rewrites it after.
 */
/** Index of the replaced option, so the draft keeps the other three as authored. */
function indexOf(body, item) {
  return item.wrong.indexOf(String(body.replaces ?? ''));
}

async function renderContent(body) {
  const { sentenceLiteral, wordLiteral, lessonLiteral } = await import('./render.mjs');
  if (body.kind === 'auto') {
    // An auto-fix is a rewrite of one authored sentence, addressed by its uid.
    const uid = String(body.uid ?? '');
    const item = cache?.report.items.find((x) => x.uid === uid);
    if (!item) throw new Error(`Unknown sentence ${uid}`);
    if (!BAND_FILES[item.band]) throw new Error(`Band ${item.band} is authored in a file the studio does not know`);
    // Either replace the named option (the other three stay as authored), or repair
    // the sentence itself and keep every option.
    let wrong = item.wrong;
    if (body.replaces != null) {
      const replaced = indexOf(body, item);
      if (replaced < 0) throw new Error(`"${body.replaces}" is not an option of ${uid}`);
      const replacement = String(body.wrong?.[replaced] ?? '').trim();
      if (!replacement) throw new Error('The replacement option is empty');
      wrong = item.wrong.map((word, i) => (i === replaced ? replacement : word));
    }
    return {
      file: `src/app/maps/explore-plus/lessons/${item.source.file ?? BAND_FILES[item.band]}`,
      line: item.source?.line,
      code: sentenceLiteral({ fr: body.fr ?? item.fr, en: item.en, key: item.key, wrong, alt: item.alt }),
    };
  }
  const band = String(body.band ?? '');
  const file = BAND_FILES[band];
  if (!file) throw new Error(`Unknown band ${band}`);
  if (body.kind === 'sentence') return { file: `src/app/maps/explore-plus/lessons/${file}`, code: sentenceLiteral(body) };
  if (body.kind === 'words') return { file: `src/app/maps/explore-plus/lessons/${file}`, code: wordLiteral(body) };
  if (body.kind === 'lesson') {
    const lesson = await lessonExtras(body);
    return { file: `src/app/maps/explore-plus/lessons/${file}`, code: lessonLiteral(body), lesson };
  }
  throw new Error(`Unknown content kind ${body.kind}`);
}

/**
 * What the author still has to write after the form: the lesson files demand 10
 * words and 20 sentences, and the id must not collide with a published lesson.
 */
async function lessonExtras(body) {
  const sentences = (body.sentences ?? []).filter((x) => String(x.fr ?? '').trim());
  const words = (body.words ?? []).filter((x) => String(x.fr ?? '').trim() && String(x.en ?? '').trim());
  const known = new Set((cache?.report.lessons ?? []).map((lesson) => lesson.id));
  if (!body.id) throw new Error('A lesson needs an id (for example a1-24)');
  if (known.has(body.id)) throw new Error(`Lesson ${body.id} already exists: pick the next free id at the end of its band`);
  const last = (cache?.report.lessons ?? []).filter((lesson) => lesson.band === body.band).map((lesson) => lesson.id).pop();
  return {
    /** Where the block goes: the band's file, after the current last lesson. */
    band: body.band,
    after: last ?? null,
    /** Requirements the draft does not meet yet. Paste the block, then keep filling it. */
    missing: [
      ...(words.length < 10 ? [`${10 - words.length} more words (at least 10)`] : []),
      ...(sentences.length < 20 ? [`${20 - sentences.length} more sentences (at least 20)`] : []),
    ],
    counts: { words: words.length, sentences: sentences.length },
  };
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', `http://${host}`).pathname;
  try {
    if (path === '/api/report') {
      // The report is the checker's own JSON, unwrapped: the studio never reshapes it.
      const fresh = req.url?.includes('fresh=1');
      if (fresh || !cache) await runCheck();
      return send(res, 200, JSON.stringify(cache.report));
    }
    if (path === '/api/rescan') {
      await runCheck();
      return send(res, 200, JSON.stringify(cache.report));
    }
    if (path === '/api/draft' && req.method === 'POST') {
      // The studio never writes into the lesson sources: it renders the draft and
      // shows it. Applying it is a reviewed edit, done in the repository.
      if (!cache) await runCheck();
      const draft = await renderContent(await readJson(req));
      return send(res, 200, JSON.stringify(draft));
    }
    if (path === '/api/health') return send(res, 200, JSON.stringify({ ok: true, port }));
    if (path === '/api/revision') {
      // Cheap freshness probe: the client polls this to notice that source moved.
      if (!cache) await runCheck();
      return send(res, 200, JSON.stringify({ revision: cache.report.sourceRevision, at: cache.at }));
    }
    return await serveAsset(path, res);
  } catch (error) {
    process.stderr.write(`[content-studio] ${error.message}\n`);
    return send(res, 500, JSON.stringify({ error: error.message }));
  }
});

server.listen(port, host, async () => {
  const url = `http://${host}:${port}`;
  process.stdout.write(`\nBoostionary Content Studio\n  ${url}\n  ctrl+c to stop\n\n`);
  if (open) {
    // Open the default browser; failing to open it must not stop the server.
    const { spawn } = await import('node:child_process');
    const launcher = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    spawn(launcher[0], launcher[1], { stdio: 'ignore', detached: true, shell: process.platform === 'win32' }).unref();
  }
});