/**
 * gen-audio-slow.mjs — generate the SLOW Google clip for every bundled French
 * audio entry. The app plays this clip on a word's 4th hearing (no playback
 * multiplier): src/assets/audio/fr/slow/<file>, flagged `slow: true` in
 * manifest.json.
 *
 * Usage:
 *   node scripts/gen-audio-slow.mjs             # generate missing slow clips
 *   node scripts/gen-audio-slow.mjs --dry-run   # list what would be generated
 *
 * Needs GOOGLE_TTS_API_KEY in .env (same as gen-audio.mjs). Each entry keeps
 * the voice it was generated with, so slow and normal clips sound the same.
 */
import './load-env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..');
const OUT_DIR = path.join(ROOT, 'src/assets/audio/fr');
const SLOW_DIR = path.join(OUT_DIR, 'slow');
const MANIFEST = path.join(OUT_DIR, 'manifest.json');

const LANG = 'fr-FR';
/** Google speakingRate for the slow clip. Change here and re-run with the
 *  clips removed to regenerate. */
const SLOW_RATE = 0.7;
const DEFAULT_VOICE = 'fr-FR-Neural2-A';
const CONCURRENCY = 4;
const DUMMY_KEY = 'ABCDEF';

const DRY_RUN = process.argv.includes('--dry-run');
const API_KEY = process.env.GOOGLE_TTS_API_KEY || '';

async function synthesize(text, voice) {
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: LANG, name: voice },
      audioConfig: { audioEncoding: 'MP3', speakingRate: SLOW_RATE },
    }),
  });
  if (!res.ok) throw new Error(`TTS ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
  const json = await res.json();
  if (!json.audioContent) throw new Error('TTS: no audioContent');
  return Buffer.from(json.audioContent, 'base64');
}

function main() {
  if (!DRY_RUN) {
    if (!API_KEY) throw new Error('GOOGLE_TTS_API_KEY not set');
    if (API_KEY === DUMMY_KEY) throw new Error('GOOGLE_TTS_API_KEY is the dummy placeholder');
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const todo = Object.entries(manifest).filter(([, e]) => e && e.file && !fs.existsSync(path.join(SLOW_DIR, e.file)));
  console.log(`${Object.keys(manifest).length} entries, ${todo.length} slow clips to generate (rate ${SLOW_RATE}).`);
  if (DRY_RUN) return;

  fs.mkdirSync(SLOW_DIR, { recursive: true });
  let done = 0;
  let failed = 0;
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      const [key, entry] = todo[next++];
      try {
        const bytes = await synthesize(key, entry.voice || DEFAULT_VOICE);
        fs.writeFileSync(path.join(SLOW_DIR, entry.file), bytes);
        done++;
      } catch (err) {
        failed++;
        console.warn(`FAILED "${key}": ${err.message}`);
      }
      if ((done + failed) % 100 === 0) console.log(`  ${done + failed}/${todo.length}`);
    }
  };
  return Promise.all(Array.from({ length: CONCURRENCY }, worker)).then(() => {
    // Flag every entry whose slow clip now exists.
    let flagged = 0;
    for (const [, entry] of Object.entries(manifest)) {
      if (entry && entry.file && fs.existsSync(path.join(SLOW_DIR, entry.file))) {
        entry.slow = true;
        flagged++;
      } else if (entry) {
        delete entry.slow;
      }
    }
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`Done: ${done} generated, ${failed} failed, ${flagged} entries flagged slow.`);
    if (failed) process.exitCode = 1;
  });
}

main();
