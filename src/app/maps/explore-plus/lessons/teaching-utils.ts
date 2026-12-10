/**
 * Shared builders for the authored grammar spreads.
 *
 * The band files (teaching-a1.ts, teaching-a2.ts, …) describe each rule as data;
 * these two helpers keep that data readable in the source.
 *
 * @module explore-plus/lessons/teaching-utils
 */
import type { TeachingCheck, TeachingSection } from './lesson-types';

/** A rule page: a title, a short explanation and optionally a table, examples, a
 *  caveat and the quick checks answered right under it. */
export function rule(
  label: string,
  title: string,
  body: string,
  extra: Omit<TeachingSection, 'label' | 'title' | 'body'> = {},
): TeachingSection {
  return { label, title, body, ...extra };
}

/** A quick check answered right under its rule. */
export function check(
  prompt: string,
  en: string,
  answer: string,
  options: string[],
  why: string,
): TeachingCheck {
  return { prompt, en, answer, options, why };
}