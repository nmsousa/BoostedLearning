/**
 * Writes the lesson review pack: everything an outside reviewer (a person or an
 * AI model with no access to this repository) needs to judge the lessons.
 *
 *   npm run content:pack
 *
 * Writes, from the same sources the app ships:
 *   docs/review/README.md               how to review + the output format
 *   docs/review/lessons.md              every lesson in a readable form
 *   docs/review/lessons.json            the same, structured, one object per sentence
 *   docs/review/lessons-<band>.md       one file per band, for smaller prompts
 *   docs/review/review-pack.zip         all of it, ready to attach
 *
 * The content is the authoring data itself (sentence.fr, key, wrong), so a
 * reviewer reads exactly what a learner is shown: unformatted French, real
 * options, real translations. Nothing is summarised away.
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs', 'review');

const bundle = await build({
  stdin: {
    contents: "export { LESSONS, BANDS } from './src/app/maps/explore-plus/lessons/lessons';",
    resolveDir: root, loader: 'ts', sourcefile: 'pack-entry.ts',
  },
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error',
});
const url = `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`;
const { LESSONS, BANDS } = await import(url);

const esc = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ').trim();

/** The sentence with its focus word replaced by a visible gap. */
function gapped(fr, key) {
  const at = fr.indexOf(key);
  return at < 0 ? fr : `${fr.slice(0, at)}__${fr.slice(at + key.length)}`;
}

let revision = 'unknown';
try {
  revision = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
} catch { /* not a git checkout */ }

/** Level number of a lesson in authored order (= its deck slot). */
const levelOf = (lesson) => LESSONS.indexOf(lesson) + 1;

const lessons = LESSONS.map((lesson) => ({
  id: lesson.id,
  level: levelOf(lesson),
  band: lesson.band.toUpperCase(),
  kind: lesson.kind,
  title: lesson.title,
  goal: lesson.goal,
  grammar: lesson.grammar,
  ...(lesson.grammarExplanation ? { grammarExplanation: lesson.grammarExplanation } : {}),
  ...(lesson.grammarExamples?.length ? { grammarExamples: lesson.grammarExamples } : {}),
  ...(lesson.learningObjectives?.length ? { learningObjectives: lesson.learningObjectives } : {}),
  ...(lesson.prerequisites?.length ? { prerequisites: lesson.prerequisites } : {}),
  words: lesson.words.map((word) => ({
    fr: word.fr,
    en: word.en,
    ...(word.note ? { note: word.note } : {}),
    ...(word.acceptedFr?.length ? { acceptedFr: word.acceptedFr } : {}),
    ...(word.acceptedTranslations?.length ? { acceptedEn: word.acceptedTranslations } : {}),
  })),
  sentences: lesson.sentences.map((sentence, i) => ({
    id: `${lesson.id}/s${i + 1}`,
    fr: sentence.fr,
    gapped: gapped(sentence.fr, sentence.key),
    en: sentence.en,
    // A model sentence has no single answer: it is never asked as a gap choice.
    ...(sentence.blank === false ? { model: true } : { answer: sentence.key, options: [...sentence.wrong] }),
    ...(sentence.alt?.length ? { accepts: [...sentence.alt] } : {}),
  })),
}));

const totals = {
  lessons: lessons.length,
  words: lessons.reduce((n, l) => n + l.words.length, 0),
  sentences: lessons.reduce((n, l) => n + l.sentences.length, 0),
  modelSentences: lessons.reduce((n, l) => n + l.sentences.filter((s) => s.model).length, 0),
};

const summary = `Source revision \`${revision}\` · ${totals.lessons} lessons · ${totals.words} words · ${totals.sentences} sentences.`;

const REVIEW_HEADER = '# Explore+ lessons — review copy';
const readmeSource = readFileSync(join(root, 'src/app/maps/explore-plus/lessons/REVIEW-README.md'), 'utf8');

/** Header shared by every markdown file of the pack. */
function pageHeader(extra = '') {
  return [
    REVIEW_HEADER,
    '',
    summary,
    '',
    exclusive(extra),
    '',
    '---',
    '',
    'Read `README.md` first: it explains what counts as a defect and the reply format.',
    '',
  ].filter((line, i, all) => line !== '' || all[i - 1] !== '').join('\n');
}
const exclusive = (text) => text ?? '';

function wordsTable(words) {
  const rows = words.map((w) => `| ${esc(w.fr)} | ${esc(w.en)} | ${esc(w.note ?? '')} |`);
  return ['| French | English | Note |', '|---|---|---|', ...rows].join('\n');
}

function sentenceTable(sentences) {
  const rows = sentences.map((s) => {
    const answer = s.model ? '_(model)_' : esc(s.answer);
    const options = s.model ? '—' : esc(s.options.join(', '));
    return `| \`${s.id}\` | ${esc(s.gapped)} | ${esc(s.en)} | ${answer} | ${options} | ${esc((s.accepts ?? []).join(' / '))} |`;
  });
  return ['| ID | French | English | Answer | Options | Accepts |', '|---|---|---|---|---|---|', ...rows].join('\n');
}

function lessonMd(lesson) {
  const out = [];
  out.push(`### ${lesson.band} · Lesson ${lesson.level} — ${esc(lesson.title)}`);
  out.push('');
  out.push(`**Goal:** ${esc(lesson.goal)}`);
  out.push('');
  out.push(`**Grammar:** ${esc(lesson.grammar)}`);
  if (lesson.grammarExplanation) {
    out.push('');
    out.push(`**Explanation:** ${esc(lesson.grammarExplanation)}`);
  }
  if (lesson.grammarExamples?.length) {
    out.push('');
    out.push(`**Examples:** ${lesson.grammarExamples.map(esc).join(' · ')}`);
  }
  if (lesson.learningObjectives?.length) {
    out.push('');
    out.push(`**Objectives:** ${lesson.learningObjectives.map(esc).join(' · ')}`);
  }
  out.push('');
  out.push(wordsTable(lesson.words));
  out.push('');
  out.push(sentenceTable(lesson.sentences));
  out.push('');
  return out.join('\n');
}

mkdirSync(outDir, { recursive: true });

const written = [];
const write = (name, content) => {
  writeFileSync(join(outDir, name), content.endsWith('\n') ? content : `${content}\n`);
  written.push(name);
};

write('README.md', readmeSource.replace(REVIEW_HEADER, `${REVIEW_HEADER}\n\n${summary}`));
write('lessons.json', JSON.stringify({ sourceRevision: revision, totals, lessons }, null, 2));

// Every lesson in one file, with the full sentence ID on each row.
let all = pageHeader();
for (const band of BANDS) {
  const inBand = lessons.filter((l) => l.band === band.cefr.toUpperCase());
  if (!inBand.length) continue;
  all += `## ${band.cefr}\n\n`;
  for (const lesson of inBand) all += lessonMd(lesson);
}
write('lessons.md', all);

// One file per band, with short row numbers: small enough to paste on its own.
for (const band of BANDS) {
  const inBand = lessons.filter((l) => l.band === band.cefr.toUpperCase());
  if (!inBand.length) continue;
  let md = pageHeader('Every `sN` below means sentence N of **that** lesson.') + `## ${band.cefr}\n\n`;
  for (const lesson of inBand) {
    md += lessonMd(lesson).replace(/(\| \`[a-z0-9-]+\/)s(\d+)\`/g, '| `s$2`');
  }
  write(`lessons-${band.id}.md`, md);
}

// Zip what was written. PowerShell's Compress-Archive needs no dependency.
const zip = join(outDir, 'review-pack.zip');
const q = (p) => `'${p.replace(/'/g, "''")}'`;
execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path (Join-Path ${q(outDir)} '*.md'), (Join-Path ${q(outDir)} '*.json') -DestinationPath ${q(zip)} -Force`], { stdio: 'pipe' });

process.stdout.write(`Review pack written to docs/review/\n  ${written.join(', ')}, review-pack.zip\n  ${totals.lessons} lessons · ${totals.words} words · ${totals.sentences} sentences · rev ${revision}\n`);