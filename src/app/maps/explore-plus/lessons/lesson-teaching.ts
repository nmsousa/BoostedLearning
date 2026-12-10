/**
 * The lesson's authored grammar content, as pure functions.
 *
 * The teaching schema lives on the lesson (`teaching`); the flow needs a flat,
 * ordered list of pages and a way to check an answer without any UI state.
 *
 * A lesson opens with a Table of contents, then one page per rule. A rule's
 * three quick checks are spread over the following single-check pages, so a
 * learner answers one thing at a time and the answer is confirmed right under
 * the question (the way a workbook is laid out). The lesson closes with the
 * word list and a "À retenir" page.
 *
 * @module explore-plus/lessons/lesson-teaching
 */
import type { Lesson, TeachingCheck, TeachingSection, TeachingTable } from './lesson-types';
import { optionLabel } from '../../../shared/option-case';

/** One page of the lesson. */
export type TeachingPage =
  | { readonly kind: 'contents' }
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
  const pages: TeachingPage[] = [{ kind: 'contents' }];
  for (const section of teaching.sections) {
    pages.push({ kind: 'lesson', section });
    for (const check of section.checks ?? []) pages.push({ kind: 'check', check, section });
  }
  if (lesson.words.length > 0) pages.push({ kind: 'words' });
  if (teaching.remember?.length) pages.push({ kind: 'remember' });
  return pages;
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