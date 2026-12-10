/**
 * What the course has taught by a given point — the "taught index".
 *
 * Two questions need the same answer:
 *  - the content audit ("is this option a word the course ever teaches?"), and
 *  - the games ("may this option be shown in THIS lesson?").
 *
 * Beginner exercises must only offer forms the learner has already met. A
 * lesson that teaches `un`/`une` cannot offer `le` or `des` as wrong answers,
 * because a beginner cannot tell an unfamiliar article from a wrong one. So an
 * option is legal only when it is taught at or before the lesson showing it.
 *
 * @module explore-plus/lessons/lesson-taught
 */
import type { Lesson, LessonSentence } from './lesson-types';
import { sentenceTokens } from './lesson-text';

/** Lower-case, straight apostrophes, no surrounding punctuation. */
export function normToken(raw: string): string {
  return raw
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/^[\s\u00ab"\u201c(\u00bf\u00a1]+/, '')
    .replace(/[\s.,!?;:\u2026\u00bb"\u201d)\]]+$/, '')
    .trim();
}

/** A word without the elided pronoun or the article in front of it. */
function bare(word: string): string {
  return word
    .replace(/^(qu|l|d|j|m|t|s|n|c)['\u2019]/, '')
    .replace(/^(un|une|du|des|le|la|les)\s+/, '');
}

/**
 * Small closed word families the stem cannot prove. A form is either in its
 * family or not, and a distractor inside the answer's family is a different
 * form of the same word: offering "mes" for "mon" is offering the word again.
 */
const PARADIGMS: readonly ReadonlySet<string>[] = [
  new Set(['mon', 'ma', 'mes', 'mien', 'mienne', 'miens', 'miennes']),
  new Set(['ton', 'ta', 'tes', 'tien', 'tienne', 'tiens', 'tiennes']),
  new Set(['son', 'sa', 'ses', 'sien', 'sienne', 'siens', 'siennes']),
  new Set(['notre', 'nos', 'nôtre', 'nôtres']),
  new Set(['votre', 'vos', 'vôtre', 'vôtres']),
  new Set(['leur', 'leurs']),
  new Set(['je', 'me', 'moi']),
  new Set(['tu', 'te', 'toi']),
  new Set(['il', 'elle', 'ils', 'elles', 'lui']),
  new Set(['nous', 'on']),
  new Set(['vous']),
  new Set(['ce', 'cet', 'cette', 'ces', 'cela', 'ceci', 'ça']),
  new Set(['tout', 'toute', 'tous', 'toutes']),
  new Set(['beau', 'bel', 'belle', 'beaux', 'belles']),
  new Set(['vieux', 'vieil', 'vieille', 'vieilles']),
  new Set(['nouveau', 'nouvel', 'nouvelle', 'nouveaux', 'nouvelles']),
  new Set(['bon', 'bonne', 'bons', 'bonnes']),
  new Set(['meilleur', 'meilleure', 'meilleurs', 'meilleures']),
  new Set(['grand', 'grande', 'grands', 'grandes']),
  new Set(['petit', 'petite', 'petits', 'petites']),
];

/**
 * The stem two forms of one word share, or '' when the form is too short to
 * tell them apart. French endings are short, so the shared letters are all
 * before them: "sait"/"savons" is savoir, "brille"/"brillent" is briller.
 * Elided forms lose their pronoun first ("n'est", "m'aider"). One-letter
 * words never match: a lone "a" is the verb, not the preposition.
 */
export function stemOf(word: string): string {
  const text = normToken(word)
    .replace(/^(qu|l|d|j|m|t|s|n|c)['\u2019]/, '')
    .replace(/^(un|une|du|des|le|la|les)\s+/, '');
  return text.length >= 6 ? text.slice(0, 4) : '';
}

/**
 * Two forms of the same word, proven by the dictionary rather than the stem:
 * "mes"/"mien" share no four letters, but they are both possessives. Elided
 * and bare forms are the same word ("n'est"/"est", "l'hôtel"/"hôtel"). An
 * irregular verb form ("sait", "vu", "pris") keeps the verb's stem when the
 * course teaches the infinitive.
 */
export function sameWord(a: string, b: string): boolean {
  const x = bare(normToken(a));
  const y = bare(normToken(b));
  if (!x || !y) return false;
  if (x === y) return true;
  const family = PARADIGMS.find((group) => group.has(x) || group.has(y));
  if (family) return family.has(x) && family.has(y);
  const stem = stemOf(x);
  return Boolean(stem) && stem === stemOf(y);
}

/**
 * A teacher's minimum: closed-class words every sentence needs. They are not
 * lesson vocabulary but no beginner can read a sentence without them, so they
 * never count as "untaught".
 */
export const FUNCTION_WORDS: readonly string[] = [
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', "d'", 'au', 'aux', 'ce', 'cet', 'cette', 'ces',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre', 'nos', 'votre', 'vos', 'leur', 'leurs',
  'je', 'j', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'me', 'm', 'te', 't', 'se', 's',
  'lui', 'y', 'en', 'moi', 'toi', 'que', 'qu', 'qui', 'dont', 'ou', 'ça', 'cela', 'ceci',
  'à', 'dans', 'sur', 'sous', 'avec', 'pour', 'par', 'chez', 'entre', 'vers', 'depuis', 'pendant', 'avant',
  'après', 'sans', 'contre', 'et', 'ou', 'mais', 'donc', 'or', 'ni', 'car', 'si', 'quand', 'comme', 'parce',
  'suis', 'es', 'est', 'sommes', 'êtes', 'sont', 'ai', 'as', 'a', 'avons', 'avez', 'ont',
  'étais', 'était', 'étions', 'étiez', 'étaient', 'serai', 'sera', 'serons', 'seront',
  'va', 'vais', 'vas', 'allons', 'allez', 'vont', 'ne', 'n', 'pas', 'plus', 'très', 'trop', 'bien',
];

/**
 * The articles and determiners the course teaches as vocabulary. They are the
 * one closed set where "taught later" is a real beginner problem: the first
 * lesson's option list must not contain an article whose meaning (masculine,
 * feminine, plural, definite, indefinite) has not been explained yet.
 */
export const ARTICLE_FORMS: readonly string[] = ['un', 'une', 'des', 'le', 'la', 'les', 'du', 'de la'];

/** Every word form a lesson teaches, plus bare noun forms ("une chaise" → "chaise"). */
export function taughtForms(lesson: Lesson): string[] {
  const out: string[] = [];
  for (const word of lesson.words) {
    out.push(word.fr, ...(word.variants ?? []), ...(word.acceptedFr ?? []).map(a => a.fr));
    const bareForm = word.fr.replace(/^(un|une|du|des|le|la|les|de la|de l[\u2019'])\s+/i, '');
    if (bareForm !== word.fr) out.push(bareForm);
  }
  return out.map(normToken).filter(Boolean);
}

export interface TaughtSnapshot {
  /** Lesson ID the snapshot ends at, or null for the whole course. */
  readonly upTo: string | null;
  /** Every normalised form taught so far. */
  readonly words: ReadonlySet<string>;
  /** Stems of the taught words ("marchons" for "marcher"). */
  readonly stems: ReadonlySet<string>;
  /** True when `raw` is a form taught so far. */
  has(raw: string): boolean;
}

function makeSnapshot(upTo: string | null): TaughtSnapshot {
  const words = new Set<string>();
  const stems = new Set<string>();
  const snapshot: TaughtSnapshot = {
    upTo,
    words,
    stems,
    has(raw: string): boolean {
      const word = normToken(raw);
      if (!word) return false;
      if (words.has(word) || words.has(bare(word))) return true;
      const stem = stemOf(word);
      if (stem && stems.has(stem)) return true;
      for (const learned of words) if (sameWord(learned, word)) return true;
      return false;
    },
  };
  return snapshot;
}

/**
 * Add one form to an index (and its bare form + stems). The snapshot exposes
 * its sets as read-only to callers; the builder owns them.
 */
function remember(snapshot: TaughtSnapshot, form: string): void {
  const words = snapshot.words as Set<string>;
  const stems = snapshot.stems as Set<string>;
  const word = normToken(form);
  if (!word) return;
  words.add(word);
  words.add(bare(word));
  const stem = stemOf(word);
  if (stem) stems.add(stem);
  const bareStem = stemOf(bare(word));
  if (bareStem) stems.add(bareStem);
}

/**
 * The words taught at or before `upToLessonId` (or the whole course).
 *
 * A word counts as taught when it appears in a lesson's word list OR in one of
 * its authored sentences: a beginner meets the form in the sentence they read,
 * long before they are asked to produce it.
 */
export function taughtSnapshot(lessons: readonly Lesson[], upToLessonId?: string): TaughtSnapshot {
  const snapshot = makeSnapshot(upToLessonId ?? null);
  for (const word of FUNCTION_WORDS) remember(snapshot, word);
  const stopAt = upToLessonId ? lessons.findIndex(l => l.id === upToLessonId) : -1;
  const last = stopAt < 0 ? lessons.length : stopAt + 1;
  for (const lesson of lessons.slice(0, last)) {
    for (const form of taughtForms(lesson)) remember(snapshot, form);
    for (const sentence of lesson.sentences) {
      for (const token of sentenceTokens(sentence.fr)) remember(snapshot, token);
    }
  }
  return snapshot;
}

/**
 * The lesson that first teaches `raw` as course material (word rows and
 * sentences only, never the function-word list), or undefined if it never does.
 */
export function firstTaughtLesson(lessons: readonly Lesson[], raw: string): string | undefined {
  // Deliberately NOT taughtSnapshot([]): that seeds the function words, and a
  // function word would report as "first taught in the first lesson".
  const material = makeSnapshot(null);
  for (const lesson of lessons) {
    for (const form of taughtForms(lesson)) remember(material, form);
    for (const sentence of lesson.sentences) {
      for (const token of sentenceTokens(sentence.fr)) remember(material, token);
    }
    if (material.has(raw)) return lesson.id;
  }
  return undefined;
}

/**
 * One pass over the course: every taught form mapped to the first lesson that
 * teaches it. The audit asks "where is this first taught?" for every option, so
 * the O(1) lookup matters more than the memory.
 */
export function taughtTimeline(lessons: readonly Lesson[]): Map<string, string> {
  const first = new Map<string, string>();
  for (const lesson of lessons) {
    const forms = taughtForms(lesson);
    const tokens = lesson.sentences.flatMap(s => sentenceTokens(s.fr));
    for (const form of [...forms, ...tokens]) {
      const word = normToken(form);
      if (!word) continue;
      if (!first.has(word)) first.set(word, lesson.id);
      const withoutArticle = bare(word);
      if (withoutArticle && !first.has(withoutArticle)) first.set(withoutArticle, lesson.id);
    }
  }
  return first;
}

/**
 * The article words the course has taught as vocabulary by `upToLessonId`.
 * Exercises may not offer an article outside this set.
 */
export function taughtArticles(lessons: readonly Lesson[], upToLessonId?: string): Set<string> {
  const stopAt = upToLessonId ? lessons.findIndex(l => l.id === upToLessonId) : -1;
  const last = stopAt < 0 ? lessons.length : stopAt + 1;
  const out = new Set<string>();
  for (const lesson of lessons.slice(0, last)) {
    for (const word of lesson.words) {
      const form = normToken(word.fr);
      if (ARTICLE_FORMS.includes(form)) out.add(form);
    }
  }
  return out;
}

/**
 * Runtime safety net: replace any option the learner has not met yet with a
 * form from the same lesson. Content is audited, so this should be a no-op; it
 * exists so an older bundle or an unaudited draft can never drill a beginner on
 * a word they have not seen.
 */
export function gateDistractors(
  sentence: LessonSentence,
  taught: TaughtSnapshot,
  pool: readonly string[],
  /** How many options the sentence will be shown with, the answer included. */
  maxChoices = 4,
): string[] {
  const used = new Set([normToken(sentence.key)]);
  const out: string[] = [];
  const spare = pool.filter(p => Boolean(normToken(p)) && taught.has(p));
  const replace = (from: string): string | undefined => {
    // Another form of the SAME word first: "aimes" becomes "aime", which is a
    // real choice the learner can reason about, not a random noun.
    const lemma = spare.find(p => !used.has(normToken(p)) && sameWord(p, from));
    if (lemma) return lemma;
    // An article is different: an untaught one carries an unexplained meaning
    // (masculine/feminine/plural), so it must be dropped, not swapped blindly.
    return undefined;
  };
  for (const distractor of sentence.wrong) {
    const n = normToken(distractor);
    if (!n || used.has(n)) continue;
    if (taught.has(distractor)) { out.push(distractor); used.add(n); continue; }
    const swap = ARTICLE_FORMS.includes(n) ? undefined : replace(distractor);
    if (swap) { out.push(swap); used.add(normToken(swap)); continue; }
    if (ARTICLE_FORMS.includes(n)) continue; // drop: never an untaught article
    // Content words may legitimately be unfamiliar (a wrong noun is still a
    // wrong answer); keep the authored intent rather than inventing a slot.
    out.push(distractor);
    used.add(n);
  }
  // A1 shows three options: the answer plus two wrong ones. Two authored
  // distractors are the normal case there, one is a floor the gate keeps.
  return out.slice(0, Math.max(1, maxChoices - 1));
}