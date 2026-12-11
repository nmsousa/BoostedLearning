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
 * way a workbook is laid out). The lesson closes with the word list and a "À
 * retenir" page. The reader's outline is a shortcut in the header, not a page.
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
    pages.push({ kind: 'lesson', section });
    for (const check of section.checks ?? []) pages.push({ kind: 'check', check, section });
  }
  if (lesson.words.length > 0) pages.push({ kind: 'words' });
  if (teaching.remember?.length) pages.push({ kind: 'remember' });
  return pages;
}

/**
 * A rule's prose as separate lines, one idea per line. The authored body is a
 * paragraph; a learner on a phone reads it as a wall of text when it covers
 * several expressions. Splitting on sentence ends keeps every idea visible
 * without rewriting the lesson data.
 */
export function ruleLines(body: string): string[] {
  return body
    .split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«“])/u)
    .map(line => line.trim())
    .filter(Boolean);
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
  /** 'rule' for authored rules; 'words' / 'remember' for the closing pages, whose
   *  labels are translated by the reader rather than authored in French. */
  readonly kind: 'rule' | 'words' | 'remember';
}

/** Chapters of a lesson, derived from its pages (so both always agree). */
export function teachingChapters(pages: readonly TeachingPage[]): TeachingChapter[] {
  const chapters: { label: string; title: string; pages: number[]; kind: TeachingChapter['kind'] }[] = [];
  pages.forEach((page, index) => {
    const owner = page.kind === 'lesson' || page.kind === 'check' ? page.section : null;
    const last = chapters[chapters.length - 1];
    if (owner && last && last.kind === 'rule' && last.label === owner.label && last.title === owner.title) {
      // A check is answered under the rule it belongs to.
      last.pages.push(index);
      return;
    }
    if (page.kind === 'words') {
      chapters.push({ label: 'Word list', title: 'Words to learn', pages: [index], kind: 'words' });
    } else if (page.kind === 'remember') {
      chapters.push({ label: 'Recap', title: 'To remember', pages: [index], kind: 'remember' });
    } else {
      chapters.push({ label: owner?.label ?? '', title: owner?.title ?? '', pages: [index], kind: 'rule' });
    }
  });
  return chapters;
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
}
export function tableView(table: TeachingTable): TeachingTableView {
  return {
    head: table.head,
    rows: table.rows.map(row => ({ label: row[0] ?? '', cells: row.slice(1) })),
    tones: table.tones ?? [],
    note: table.note,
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