/**
 * Regenerates the sentence → file/line table in lesson-source.ts.
 *
 *   npm run content:source
 *
 * Run it after editing a lesson file. It cannot be a build step: the learner app
 * ships the lessons as plain data, and the content studio is the only consumer of
 * the references. Edits above a sentence shift it; this keeps the studio's
 * "open in your editor" links honest.
 */
import { build } from 'esbuild';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lessonsDir = join(root, 'src/app/maps/explore-plus/lessons');

/**
 * Lesson id → the file it is authored in. Read from the files themselves: a band
 * can be split over more than one file (A1 opens in lessons-a1-basics.ts), so a
 * naming rule would go stale the moment a band gains one.
 */
function lessonFiles() {
  const map = new Map();
  const files = readdirSync(lessonsDir).filter((name) => /^lessons-[a-z0-9-]+\.ts$/.test(name));
  for (const file of files) {
    const source = readFileSync(join(lessonsDir, file), 'utf8');
    for (const [, id] of source.matchAll(/^\s+id: '([^']+)'/gm)) map.set(id, file);
  }
  return map;
}

/**
 * Line numbers (1-based) of the authored sentence lines, per lesson, in order.
 * A lesson starts at `id: '<id>'` and ends at the next lesson's `id:`; its
 * sentences are the `s(` / `model(` lines in between, so word rows are ignored.
 */
function sentencesPerLesson(source) {
  const lines = source.split('\n');
  const out = new Map();
  let id = null;
  lines.forEach((text, i) => {
    const start = text.match(/^\s+id: '([^']+)'/);
    if (start) {
      id = start[1];
      if (!out.has(id)) out.set(id, []);
      return;
    }
    if (id && /^\s+(s|model)\(/.test(text)) out.get(id).push(i + 1);
  });
  return out;
}

const { LESSONS } = await (async () => {
  const result = await build({
    stdin: {
      contents: "export { LESSONS } from './src/app/maps/explore-plus/lessons/lessons';",
      resolveDir: root, loader: 'ts', sourcefile: 'source-map-entry.ts',
    },
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error',
  });
  const url = `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`;
  return import(url);
})();

const lessonFile = lessonFiles();
for (const lesson of LESSONS) {
  if (!lessonFile.has(lesson.id)) throw new Error(`No lessons-*.ts file declares ${lesson.id}`);
}

const files = new Map();
for (const file of new Set(LESSONS.map(l => lessonFile.get(l.id)))) {
  files.set(file, sentencesPerLesson(readFileSync(join(lessonsDir, file), 'utf8')));
}

const entries = [];
for (const lesson of LESSONS) {
  const file = lessonFile.get(lesson.id);
  const lines = files.get(file)?.get(lesson.id);
  if (!lines) throw new Error(`${file}: no sentences found for ${lesson.id}`);
  if (lines.length !== lesson.sentences.length) {
    throw new Error(`${file}: ${lines.length} authored sentence lines but ${lesson.sentences.length} sentences for ${lesson.id}`);
  }
  lesson.sentences.forEach((_, i) => entries.push([`${lesson.id}/s${i + 1}`, file, lines[i]]));
}

const target = join(lessonsDir, 'lesson-source.ts');
const current = readFileSync(target, 'utf8');
const body = entries.map(([uid, file, line]) => `  '${uid}': { file: '${file}', line: ${line} },`).join('\n');
const pattern = /export const SENTENCE_SOURCE: Readonly<Record<string, SourceRef>> = \{[\s\S]*?\n?\};/;
if (!pattern.test(current)) throw new Error('lesson-source.ts: SENTENCE_SOURCE table not found');
const next = current.replace(pattern, `export const SENTENCE_SOURCE: Readonly<Record<string, SourceRef>> = {\n${body}\n};`);
if (next !== current) {
  writeFileSync(target, next);
  process.stdout.write(`lesson-source.ts updated: ${entries.length} sentences.\n`);
} else {
  process.stdout.write(`lesson-source.ts already current: ${entries.length} sentences.\n`);
}