/**
 * Small, dependency-free text helpers shared by the lesson registry, the
 * content audit and the taught-index.
 *
 * They live in their own module so that `lesson-taught.ts` (which needs the
 * tokeniser) can be imported by `lessons.ts` without a module cycle.
 *
 * @module explore-plus/lessons/lesson-text
 */
import { stripNotes } from '../../../../core/phrase-builder/blocks';
import type { LessonSentence } from './lesson-types';

/**
 * The sentence's words, without punctuation ("Bonjour, madame !" → Bonjour,
 * madame). `keepEndMark` leaves the closing "?" / "!" / "…" on the last word
 * instead of dropping it, so a game can show it as part of the sentence.
 */
export function sentenceTokens(fr: string, opts: { keepEndMark?: boolean } = {}): string[] {
  return stripNotes(fr)
    .split(/\s+/)
    .map((t) => t
      .replace(/^[«"“(¿¡]+/, '')
      .replace(opts.keepEndMark ? /[.,;:»"”)]+$/ : /[.,!?;:…»"”)]+$/, ''))
    .filter((t) => Boolean(t) && !/[()\[\]]/.test(t));
}

/**
 * Index of the sentence's focus word in its tokens (-1 if missing). The tokens
 * keep punctuation ("va ?"), so the key is matched without it — otherwise a
 * question whose key is its last word ("Bonjour, Léa. Ça va ?" → "va") found no
 * blank at all and never became a question.
 */
export function keyIndex(sentence: LessonSentence): number {
  const k = sentence.key.toLowerCase().replace(/[.,!?;:…]+$/, '');
  return sentenceTokens(sentence.fr, { keepEndMark: true })
    .findIndex(t => t.toLowerCase().replace(/[.,!?;:…]+$/, '') === k);
}