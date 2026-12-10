/**
 * Content check for the authored Explore+ lessons.
 *
 *   npm run content:check            # readable report, exit 1 on errors
 *   npm run content:check -- --json  # machine-readable, for the studio/dashboard
 *   npm run content:check -- --json --out reports/content-check.json
 *   npm run content:check -- --all   # list every finding, not just the first 20 per rule
 *   npm run content:check -- --strict  # warnings also fail the check
 *
 * The rules live in src/app/maps/explore-plus/lessons/lesson-audit.ts and are
 * documented in docs/CONTENT-AUDIT-RULES.md. The test suite runs the same
 * function, so this script and `npm test` can never disagree.
 *
 * It compiles the TypeScript sources with esbuild (already in node_modules via
 * the Angular toolchain), so it reads exactly the content the app ships.
 *
 * The report also lists `items`: every authored sentence with its options,
 * the activities that offer them and a source reference. `tools/content-studio`
 * renders that report; it does not re-implement any rule.
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const json = flag('--json');
const strict = flag('--strict');
const all = flag('--all');
const outPath = value('--out');

const bundle = await build({
  stdin: {
    contents: [
      "export { LESSONS } from './src/app/maps/explore-plus/lessons/lessons';",
      "export { auditLessons, auditErrors } from './src/app/maps/explore-plus/lessons/lesson-audit';",
    ].join('\n'),
    resolveDir: root,
    loader: 'ts',
    sourcefile: 'content-check-entry.ts',
  },
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error',
});

const url = `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`;
const { LESSONS, auditLessons, auditErrors } = await import(url);

/**
 * Deck level (1-based slot) of a lesson. Lesson N in authored order is level N of
 * the "lesson-<lang>" deck; bands own fixed slots, so this never shifts.
 */
function levelOf(lesson) {
  return LESSONS.indexOf(lesson) + 1;
}

const issues = auditLessons(LESSONS);
const errors = auditErrors(issues);
const warnings = issues.filter(i => i.severity === 'warning');
const sentences = LESSONS.reduce((n, l) => n + l.sentences.length, 0);
const words = LESSONS.reduce((n, l) => n + l.words.length, 0);

/** One authored sentence, as the studio shows it. */
function itemOf(lesson, index, sentence) {
  const key = sentence.key;
  return {
    uid: `${lesson.id}/s${index + 1}`,
    lessonId: lesson.id,
    band: lesson.band,
    level: levelOf(lesson),
    lessonTitle: lesson.title,
    index: index + 1,
    fr: sentence.fr,
    en: sentence.en,
    key,
    wrong: [...sentence.wrong],
    alt: [...(sentence.alt ?? [])],
    // A model sentence has no determinate answer: no multiple-choice mode uses it.
    model: sentence.blank === false,
    activities: sentence.blank === false
      ? ['Write', 'Builder', 'Audio builder', 'Match']
      : ['Blanks', 'Mix', 'Write', 'Builder', 'Audio builder', 'Match'],
    source: { file: sentence.__file, line: sentence.__line },
  };
}

const items = [];
for (const lesson of LESSONS) {
  lesson.sentences.forEach((sentence, i) => items.push(itemOf(lesson, i, sentence)));
}

/**
 * Which options the course never taught, by sentence uid. Taken from the audit, not
 * re-derived: a consumer that guessed would eventually disagree with the rules.
 */
const untaughtByUid = {};

const issueList = issues.map((issue, i) => {
  const matching = items.filter(x => x.lessonId === issue.lessonId && x.fr === issue.sentence);
  if (issue.rule === 'sentence-distractor-untaught') {
    const word = /"([^"]+)"/.exec(issue.detail)?.[1];
    for (const item of matching) if (word) (untaughtByUid[item.uid] ??= []).push(word);
  }
  return {
    id: `i${i + 1}`,
    ...issue,
    uids: matching.map(x => x.uid),
  };
});

let revision = '';
try {
  revision = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
} catch {
  revision = 'unknown';
}

const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  sourceRevision: revision,
  totals: { lessons: LESSONS.length, sentences, words, errors: errors.length, warnings: warnings.length },
  issues: issueList,
  // Every sentence with its options and the modes that use it.
  items: items.map(x => ({ ...x, untaught: untaughtByUid[x.uid] ?? [] })),
  // Lesson word lists, so a fix can offer a replacement from the same lesson.
  lessons: LESSONS.map(lesson => ({
    id: lesson.id,
    level: levelOf(lesson),
    band: lesson.band,
    title: lesson.title,
    words: lesson.words.map(w => ({ fr: w.fr, en: w.en })),
    // The grammar spread, counted here so the studio never has to guess its shape.
    teaching: lesson.teaching
      ? {
        pages: lesson.teaching.sections.length,
        checks: lesson.teaching.sections.reduce((n, section) => n + (section.checks?.length ?? 0), 0),
      }
      : null,
  })),
};

if (outPath) {
  const target = join(root, outPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(report, null, 2) + '\n');
  process.stderr.write(`Report written: ${outPath}\n`);
}

if (json) {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exit(errors.length ? 1 : 0);
}

const RULE_TITLES = {
  'sentence-key-missing': 'The focus word is missing from the sentence',
  'sentence-distractor-count': 'Wrong option count',
  'sentence-distractor-key': 'An option is the answer',
  'sentence-distractor-in-sentence': 'An option already appears in the sentence',
  'sentence-distractor-also-valid': 'An option also completes the sentence',
  'sentence-distractor-untaught': 'An option is a word never taught',
  'sentence-option-case-leak': 'Capitalisation gives the answer away',
  'sentence-duplicate': 'The same sentence is authored twice',
};

const CAP = 20;

function section(title, list, mark) {
  if (!list.length) return;
  const byRule = new Map();
  for (const issue of list) {
    if (!byRule.has(issue.rule)) byRule.set(issue.rule, []);
    byRule.get(issue.rule).push(issue);
  }
  const out = [`${mark} ${title} (${list.length})`];
  for (const [rule, group] of [...byRule].sort((a, b) => b[1].length - a[1].length)) {
    out.push(`  ${RULE_TITLES[rule] ?? rule} — ${group.length}`);
    const shown = all ? group : group.slice(0, CAP);
    for (const issue of shown) {
      out.push(`    ${issue.lessonId.padEnd(6)} ${issue.sentence}`);
      out.push(`           ${issue.detail}`);
    }
    if (shown.length < group.length) {
      out.push(`    … and ${group.length - shown.length} more (run with --all to list every finding)`);
    }
  }
  process.stdout.write(out.join('\n') + '\n\n');
}

process.stdout.write(`Boostionary content check\n${LESSONS.length} lessons · ${sentences} sentences · ${words} words · rev ${revision}\n\n`);
section('Errors — must be fixed', errors, '✖');
section('Warnings — review', warnings, '⚠');

const failed = errors.length > 0 || (strict && warnings.length > 0);
process.stdout.write(failed
  ? `Content check failed: ${errors.length} error${errors.length === 1 ? '' : 's'}, ${warnings.length} warning${warnings.length === 1 ? '' : 's'}.${strict && warnings.length ? ' (--strict)' : ''}\n`
  : `Content check passed: 0 errors, ${warnings.length} warning${warnings.length === 1 ? '' : 's'}.${warnings.length ? ' Warnings do not fail the check; add --strict to make them fatal.' : ''}\n`);
process.exit(failed ? 1 : 0);