/**
 * The lesson's authored grammar content, as pure functions.
 *
 * The teaching schema lives on the lesson (`teaching`); the flow needs a flat,
 * ordered list of pages and a way to check an answer without any UI state.
 *
 * A lesson reads as one continuous flow, with no separate index page in front:
 * one page per rule (body, worked examples, table, warning), then that rule's
 * quick checks on the following single-check pages, so a learner answers one
 * thing at a time and the answer is confirmed right under the question (the
 * way a workbook is laid out).
 *
 * The closing "À toi" section is a REVIEW, not another rule: its checks follow
 * the last rule directly, so the reader never sees a page that says practice
 * starts now after the checks already started. The lesson closes with the word
 * list and a "À retenir" page. The outline is a header shortcut, not a page.
 *
 * @module explore-plus/lessons/lesson-teaching
 */
import type { Lesson, TeachingCheck, TeachingSection, TeachingTable } from './lesson-types';
import { optionLabel } from '../../../shared/option-case';

/** One page of the lesson. */
export type TeachingPage =
  | { readonly kind: 'lesson'; readonly section: TeachingSection }
  | { readonly kind: 'check'; readonly check: TeachingCheck; readonly section: TeachingSection }
  | { readonly kind: 'words' }
  | { readonly kind: 'remember' };

/**
 * The pages a lesson is read through. Without authored `teaching` content the
 * lesson has a single page (its words), which is what Learn has always shown.
 */
export function teachingPages(lesson: Lesson): TeachingPage[] {
  const teaching = lesson.teaching;
  if (!teaching || teaching.sections.length === 0) return [{ kind: 'words' }];
  const pages: TeachingPage[] = [];
  for (const section of teaching.sections) {
    // A review section has no rule page: its checks are the practice that
    // closes the lesson, so they follow the last rule in one run.
    if (!isPracticeSection(section)) pages.push({ kind: 'lesson', section });
    for (const check of section.checks ?? []) pages.push({ kind: 'check', check, section });
  }
  if (lesson.words.length > 0) pages.push({ kind: 'words' });
  if (teaching.remember?.length) pages.push({ kind: 'remember' });
  return pages;
}

/**
 * A rule's prose as separate lines, one idea per line. The authored body is a
 * paragraph; a learner on a phone reads it as a wall of text when it covers
 * several expressions. Splitting on sentence ends, on an authored newline and
 * on a semicolon keeps every idea visible without rewriting the lesson data:
 * a ";" between two ideas reads like code, so it always starts a new line.
 */
export function ruleLines(body: string): string[] {
  return body
    .split(/\n+|\s*;\s*|(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«“])/u)
    .map(line => line.trim())
    .filter(Boolean);
}

/** A piece of a rule line: the authored `**word**` markers make it bold. */
export interface RuleSpan {
  readonly text: string;
  readonly strong: boolean;
}

/**
 * One rule line split into plain and bold pieces. The words marked `**…**` in
 * the body are the ones the reader should notice in that sentence ("**Tu**
 * goes to one person you know well"), so a rule can point at its key word
 * without a second sentence explaining it.
 */
export function ruleSpans(line: string): RuleSpan[] {
  return line
    .split(/(\*\*[^*]+\*\*)/)
    .filter(part => part !== '')
    .map(part => (part.startsWith('**') && part.endsWith('**'))
      ? { text: part.slice(2, -2), strong: true }
      : { text: part, strong: false });
}

/**
 * The lesson as chapters: one chapter per rule (its pages, in reading order),
 * then the word list and the "À retenir" page. This is what the reader's
 * outline lists, so a learner can jump back to a rule without losing the flow.
 */
export interface TeachingChapter {
  /** Heading shown in the table of contents ("Règle 1", "À toi"). */
  readonly label: string;
  readonly title: string;
  /** Pages of this chapter, in reading order. */
  readonly pages: readonly number[];
  /** 'rule' for authored rules, 'review' for the closing "À toi" practice;
   *  'words' / 'remember' for the closing pages, whose labels are translated by
   *  the reader rather than authored in French. */
  readonly kind: 'rule' | 'review' | 'words' | 'remember';
}

/**
 * True for the closing practice section ("À toi"). It reviews every rule, so it
 * reads as checks only — no rule page that would look like practice starts
 * there for the first time.
 */
export function isPracticeSection(section: TeachingSection): boolean {
  return section.label.trim() === 'À toi';
}

/** Chapters of a lesson, derived from its pages (so both always agree). */
export function teachingChapters(pages: readonly TeachingPage[]): TeachingChapter[] {
  const chapters: { label: string; title: string; pages: number[]; kind: TeachingChapter['kind'] }[] = [];
  pages.forEach((page, index) => {
    const owner = page.kind === 'lesson' || page.kind === 'check' ? page.section : null;
    const last = chapters[chapters.length - 1];
    if (owner && last && (last.kind === 'rule' || last.kind === 'review')
      && last.label === owner.label && last.title === owner.title) {
      // A check is answered under the rule (or the review) it belongs to.
      last.pages.push(index);
      return;
    }
    if (page.kind === 'words') {
      chapters.push({ label: 'Word list', title: 'Words to learn', pages: [index], kind: 'words' });
    } else if (page.kind === 'remember') {
      chapters.push({ label: 'Recap', title: 'To remember', pages: [index], kind: 'remember' });
    } else {
      chapters.push({
        label: owner?.label ?? '', title: owner?.title ?? '', pages: [index],
        kind: owner && isPracticeSection(owner) ? 'review' : 'rule',
      });
    }
  });
  return chapters;
}

/**
 * The tabs of the reader's chapter strip.
 *
 * The strip must not read as a row of equal-looking sections a learner has to
 * decode before they can move: the user said the numbered rule tabs
 * (1, 2, 3…) mean nothing to them. So the strip has exactly three jobs:
 *  1. "Start" — back to the first page (the beginning);
 *  2. "Exercises" — the first quick check (continuous, sequential: every
 *     rule's checks follow its rule, so one tab reaches them all);
 *  3. "Word list" and "To remember" — the two closing pages.
 *
 * Rules are walked through in order with Previous/Next as before; a rule
 * tab only ever restated "Rule n", which teaches nothing. The reader adds
 * its chapter kind for the icon and decides what "active" means (the tab
 * whose pages hold the current page).
 */
export interface TeachingTab {
  /** Tab key: 'start', 'exercises', 'words' or 'remember'. */
  readonly key: TeachingTabKey;
  /** Page the tab opens. */
  readonly index: number;
  /** Which job the tab does (so the reader can pick its icon and label). */
  readonly kind: TeachingTabKey;
  /** True once every page the tab's job covers has been seen. */
  readonly done: boolean;
}

export type TeachingTabKey = 'start' | 'exercises' | 'words' | 'remember';

/**
 * The pages a tab opens and covers, by job. `exercises` covers every check
 * page (the rules' quick checks and the closing review, in one sequential
 * run), so "done" for the tab means all of them have been answered-seen.
 */
function tabPages(key: TeachingTabKey, pages: readonly TeachingPage[]): number[] {
  switch (key) {
    case 'start': {
      const first = pages.findIndex(p => p.kind === 'lesson' || p.kind === 'words');
      return first >= 0 ? [first] : [];
    }
    case 'exercises':
      return pages.map((p, i) => (p.kind === 'check' ? i : -1)).filter(i => i >= 0);
    case 'words':
      return pages.map((p, i) => (p.kind === 'words' ? i : -1)).filter(i => i >= 0);
    case 'remember':
      return pages.map((p, i) => (p.kind === 'remember' ? i : -1)).filter(i => i >= 0);
  }
}

/**
 * The chapter strip, in reading order (see TeachingTab). `visited` is the set
 * of pages seen so far. Lessons without authored teaching (a single word-list
 * page) get no strip at all.
 */
export function teachingTabs(pages: readonly TeachingPage[], visited: ReadonlySet<number>): TeachingTab[] {
  if (pages.length <= 1) return [];
  const keys: TeachingTabKey[] = [];
  const start = tabPages('start', pages);
  if (start.length) keys.push('start');
  if (tabPages('exercises', pages).length) keys.push('exercises');
  if (tabPages('words', pages).length) keys.push('words');
  if (tabPages('remember', pages).length) keys.push('remember');
  return keys.map(key => {
    const covered = tabPages(key, pages);
    return {
      key,
      kind: key,
      index: covered[0] ?? 0,
      done: key === 'start' ? false : covered.every(page => visited.has(page)),
    };
  });
}

/** True when the lesson opens with a rule (so Learn shows "Learn" then "Practise"). */
export function hasTeaching(lesson: Lesson | undefined): boolean {
  return (lesson?.teaching?.sections.length ?? 0) > 0;
}

/**
 * A table ready to render: the tone of each data column and the row label of
 * every row. Separated from the raw schema so the cell colouring is testable.
 */
export interface TeachingTableRow {
  readonly label: string;
  readonly cells: readonly string[];
}
export interface TeachingTableView {
  readonly head: readonly string[];
  readonly rows: readonly TeachingTableRow[];
  readonly tones: readonly ('masc' | 'fem' | 'plur')[];
  readonly note?: string;
  /** False when the row-label column carries nothing: every label is the same
   *  ("un / une" on every row) or empty. The table then shows its data columns
   *  only, which is all the reader needs. */
  readonly showLabels: boolean;
}
/** A column headed "English" in any authored spelling: its content is the
 *  meaning of the French beside it, which every cell already gives on a tap. */
const ENGLISH_HEAD = /^(english|anglais|inglés|inglês)$/i;

/** A table whose rows are a person and that person's verb form. */
const PERSON_HEAD = /^(person|subject|pronoun)$/i;

/**
 * "je" + "je vais manger" → "vais manger": the pronoun is printed once. A
 * joined label ("il / elle") also lends its first pronoun, since the form has
 * to choose one: "il va manger" → "va manger".
 */
function withoutLabel(label: string, cell: string): string {
  const whole = label.trim();
  const parts = [whole, whole.split('/')[0].trim()].filter(Boolean);
  for (const prefix of [whole, ...parts].filter(p => p)) {
    if (cell.startsWith(`${prefix} `)) return cell.slice(prefix.length + 1);
  }
  return cell;
}

export function tableView(table: TeachingTable): TeachingTableView {
  // The English column is dropped: it repeated what the dotted words say on a
  // tap ("suis" → am) and widened every table. The first column is kept as the
  // English side of a table that is keyed by it ("Answer | French").
  const english = table.head.findIndex((head, i) => i > 0 && ENGLISH_HEAD.test(head.trim()));
  const head = english > 0 ? table.head.filter((_, i) => i !== english) : table.head;
  const raw = english > 0 ? table.rows.map(row => row.filter((_, i) => i !== english)) : table.rows;
  const tones = (table.tones ?? []).filter((_, i) => english < 0 || i !== english - 1);
  const labels = raw.map(row => (row[0] ?? '').trim());
  const distinct = new Set(labels.map(label => label.toLocaleLowerCase('fr')));
  // A conjugation table repeats the pronoun in each form ("je" + "je vais"):
  // print the pronoun once, as the row label.
  const onePerson = PERSON_HEAD.test((head[0] ?? '').trim());
  return {
    head,
    rows: raw.map(row => ({
      label: row[0] ?? '',
      cells: row.slice(1).map(cell => (onePerson ? withoutLabel(row[0] ?? '', cell) : cell)),
    })),
    tones,
    note: table.note,
    showLabels: labels.some(Boolean) && distinct.size > 1,
  };
}

/**
 * True when `answer` is the correct option of `check`. Compared without case so
 * a sentence-initial capital never decides the answer, and trimmed so a stray
 * space is not a mistake either.
 */
export function isCheckCorrect(check: TeachingCheck, answer: string): boolean {
  return answer.trim().toLocaleLowerCase('fr') === check.answer.trim().toLocaleLowerCase('fr');
}

/**
 * The options of a check, as displayed. When the blank opens the sentence every
 * option takes the sentence's capital (option-case.ts), so the answer can never
 * be the only capitalised option.
 */
export function checkOptions(check: TeachingCheck): string[] {
  const opensSentence = check.prompt.trimStart().startsWith('___');
  return check.options.map(option => optionLabel(option, opensSentence));
}

/**
 * Drop a leading "(tu)"-style authoring note. Learner-facing teaching prose is
 * written without them; this guards the summary field older lessons carry.
 */
export function cleanProse(text: string | undefined): string {
  return (text ?? '').replace(/\s*\([^)]*(?:formel|formal|informel|informal|famili|familier|masc|fém|fem|plur|sing|tu|vous)[^)]*\)/gi, '').trim();
}