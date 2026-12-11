/**
 * Deterministic content audit for the authored Explore+ lessons.
 *
 * Every rule here is pure data analysis: no AI, no network, no Angular. The
 * same function backs `npm run content:check` and `lesson-audit.spec.ts`, so the
 * rulebook can never drift between the CLI and the test suite.
 *
 * Rules and their rationale: docs/CONTENT-AUDIT-RULES.md.
 */
import type { Lesson, LessonSentence } from './lesson-types';
import { sentenceTokens } from './lesson-text';
import {
  ARTICLE_FORMS, normToken, stemOf, taughtArticles, taughtSnapshot, taughtTimeline,
} from './lesson-taught';

// The primitives used to live here; they moved to lesson-taught.ts so the
// games can gate their options with the same rules. Re-exported for callers.
export { normToken, sameWord, stemOf } from './lesson-taught';

export type AuditSeverity = 'error' | 'warning';

export type AuditRuleId =
  /** The focus word does not appear in the sentence. */
  | 'sentence-key-missing'
  /** Not exactly three distinct distractor tokens. */
  | 'sentence-distractor-count'
  /** A distractor is the focus word (or differs only by case/accent). */
  | 'sentence-distractor-key'
  /** A distractor already appears in the sentence ("Merci ___ monsieur" + "merci"). */
  | 'sentence-distractor-in-sentence'
  /** A distractor also completes the frame: another authored sentence proves it. */
  | 'sentence-distractor-also-valid'
  /** A distractor is a word the course never taught (a random noun in a verb slot). */
  | 'sentence-distractor-untaught'
  /** A distractor is taught, but only in a later lesson than this one. */
  | 'sentence-distractor-ahead'
  /** An article option (un/une/des/le/la/les…) is taught after this lesson. */
  | 'sentence-distractor-article-ahead'
  /** Only the correct option is capitalised, so the casing gives the answer away. */
  | 'sentence-option-case-leak'
  /** The same sentence is authored twice. */
  | 'sentence-duplicate'
  /** A quick check's answer is not among its own options. */
  | 'check-answer-missing'
  /** A quick check does not have exactly one blank. */
  | 'check-blank-count'
  /** A quick check has fewer than two or more than three distinct options. */
  | 'check-option-count'
  /** A check option is a word the course never teaches. */
  | 'check-option-untaught'
  /** A check option is only taught in a later lesson. */
  | 'check-option-ahead';

export interface AuditIssue {
  rule: AuditRuleId;
  severity: AuditSeverity;
  lessonId: string;
  /** The authored French sentence (omitted for course-level issues). */
  sentence?: string;
  /** Friendly explanation of what is wrong and how to fix it. */
  detail: string;
}



/**
 * The class of a word when it can never be a wrong answer for another word of
 * that class. "Le prénom, s'il vous plaît ?" cannot offer "nom": both fit. A
 * pronoun fits any pronoun slot; a place name fits any place slot.
 */
export function optionClass(raw: string): string | null {
  const word = normToken(raw);
  if (isCapitalised(raw)) return 'name';
  if (PRONOUNS.has(word)) return 'pronoun';
  return null;
}

const PRONOUNS = new Set([
  'je', 'j', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre', 'nos', 'votre', 'vos', 'leur', 'leurs',
  'moi', 'toi', 'lui', 'celui', 'celle', 'ceux', 'celles', 'ce', 'cet', 'cette', 'ces',
]);

/** Words that may legitimately appear again in the sentence: the slot's own grammar. */
const REPEATABLE_WORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', "d'", 'au', 'aux', 'ce', 'cet', 'cette', 'ces',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre', 'nos', 'votre', 'vos', 'leur', 'leurs',
  'je', 'j', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'me', 'm', 'te', 't', 'se', 's',
  'lui', 'y', 'en', 'moi', 'toi', 'que', 'qu', 'qui', 'dont', 'ou',
  'à', 'dans', 'sur', 'sous', 'avec', 'pour', 'par', 'chez', 'entre', 'vers', 'depuis', 'pendant', 'avant',
  'après', 'sans', 'contre', 'et', 'ou', 'mais', 'donc', 'or', 'ni', 'car', 'si', 'quand', 'comme', 'parce',
]);

/** A sentence's token frame: the focus word replaced by "___". */
function frameOf(sentence: LessonSentence): { frame: string; index: number } | null {
  const tokens = sentenceTokens(sentence.fr);
  const key = normToken(sentence.key);
  const index = tokens.findIndex(t => normToken(t) === key);
  if (index < 0) return null;
  return {
    frame: tokens.map((t, i) => (i === index ? '___' : normToken(t))).join(' '),
    index,
  };
}

function isCapitalised(word: string): boolean {
  const first = word.trim().charAt(0);
  return first !== '' && first === first.toLocaleUpperCase() && first !== first.toLocaleLowerCase();
}

/**
 * Audit authored lessons. `lessons` must be in learning order; the duplicate and
 * frame proofs walk the whole course, so the result does not depend on where a
 * lesson sits in the band.
 */
export function auditLessons(lessons: readonly Lesson[]): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const push = (rule: AuditRuleId, severity: AuditSeverity, lessonId: string, sentence: string | undefined, detail: string) =>
    issues.push({ rule, severity, lessonId, ...(sentence ? { sentence } : {}), detail });

  // Every frame the course itself authors, with the words it uses as its key.
  const frameKeys = new Map<string, Set<string>>();
  for (const lesson of lessons) {
    for (const sentence of lesson.sentences) {
      const frame = frameOf(sentence);
      if (!frame) continue;
      if (!frameKeys.has(frame.frame)) frameKeys.set(frame.frame, new Set());
      frameKeys.get(frame.frame)!.add(normToken(sentence.key));
    }
  }

  const seenSentences = new Map<string, string>();
  // The course-wide index answers "does the course ever teach this word?". A
  // distractor is "known" when it appears in any word list or authored
  // sentence, so the complaint stays about options that belong to no lesson at
  // all ("Noir" for a greeting), not about a word met in a later lesson.
  const courseTaught = taughtSnapshot(lessons);
  const isTaught = (raw: string): boolean => courseTaught.has(raw);
  const timeline = taughtTimeline(lessons);
  const lessonOrder = new Map(lessons.map((l, i) => [l.id, i]));
  // Where each article first appears as a lesson Word (never as a sentence token).
  const articleTimeline = new Map<string, string>();
  for (const lesson of lessons) {
    for (const word of lesson.words) {
      const form = normToken(word.fr);
      if (ARTICLE_FORMS.includes(form) && !articleTimeline.has(form)) articleTimeline.set(form, lesson.id);
    }
  }
  for (const lesson of lessons) {
    // The articles this lesson has taught as vocabulary (word rows only: a
    // stray "la" inside a sentence is grammar the learner reads, not a form
    // they are asked to choose).
    const articlesHere = taughtArticles(lessons, lesson.id);
    for (const sentence of lesson.sentences) {
      const where = `${lesson.id}: ${sentence.fr}`;
      const tokens = sentenceTokens(sentence.fr).map(normToken);
      const key = normToken(sentence.key);
      const frame = frameOf(sentence);

      if (!frame) {
        push('sentence-key-missing', 'error', lesson.id, sentence.fr, `The focus word "${sentence.key}" is not in the sentence.`);
        continue;
      }

      const distractors = sentence.wrong.map(normToken);
      if (distractors.length < 2 || distractors.length > 3 || new Set(distractors).size !== distractors.length) {
        push('sentence-distractor-count', 'error', lesson.id, sentence.fr, 'Expected two or three different distractors.');
      }

      // A sentence flagged `blank: false` is a model sentence: Blanks and Mix
      // never build a question from it, so its option list is not played.
      const playable = sentence.blank !== false;

      for (const [i, distractor] of distractors.entries()) {
        const raw = sentence.wrong[i];
        if (distractor === key) {
          push('sentence-distractor-key', 'error', lesson.id, sentence.fr, `"${raw}" is the answer.`);
          continue;
        }
        if (!playable) continue;
        if (tokens.includes(distractor) && !REPEATABLE_WORDS.has(distractor)) {
          push('sentence-distractor-in-sentence', 'error', lesson.id, sentence.fr, `"${raw}" already appears in the sentence.`);
          continue;
        }
        const alternatives = frameKeys.get(frame.frame) ?? new Set<string>();
        if (alternatives.has(distractor) && alternatives.size > 1) {
          const proof = lessons.flatMap(l => l.sentences).find(x => x.fr !== sentence.fr && frameOf(x)?.frame === frame.frame && normToken(x.key) === distractor);
          push('sentence-distractor-also-valid', 'error', lesson.id, sentence.fr,
            `"${raw}" also completes this sentence — the course teaches it with the same frame${proof ? ` in "${proof.fr}"` : ''}.`);
          continue;
        }
        // A word of the answer's own class can never be wrong for it.
        if (optionClass(raw) && optionClass(raw) === optionClass(sentence.key)) continue;
        if (!isTaught(raw)) {
          push('sentence-distractor-untaught', 'warning', lesson.id, sentence.fr, `"${raw}" is not a word this course ever teaches.`);
          continue;
        }
        // Articles carry meaning (masculine/feminine, plural, definite vs
        // indefinite), so an option the lesson has not explained is not a
        // "wrong" option: it is a word the learner has never seen. Judged on
        // word rows only (a stray "la" read inside a sentence is not a form
        // the learner is asked to choose) and reported before the generic
        // ordering rule, so each article is listed once.
        const article = normToken(raw);
        if (ARTICLE_FORMS.includes(article)) {
          if (!articlesHere.has(article)) {
            const first = articleTimeline.get(article);
            push('sentence-distractor-article-ahead', 'warning', lesson.id, sentence.fr,
              `"${raw}" is an article this lesson has not taught${first ? ` (first taught in ${first})` : ''}.`);
          }
          continue;
        }
        // Ordering: a beginner may only be offered forms already taught. An
        // option from a later lesson looks exactly like a wrong answer to
        // someone who has never met the word.
        const ahead = timeline.get(normToken(raw));
        if (ahead && ahead !== lesson.id && (lessonOrder.get(ahead) ?? 0) > (lessonOrder.get(lesson.id) ?? 0)) {
          push('sentence-distractor-ahead', 'warning', lesson.id, sentence.fr,
            `"${raw}" is only taught in ${ahead}, later than this lesson.`);
          continue;
        }

      }

      // A proper noun in a mid-sentence blank must not be the only capitalised
      // option. Sentence-initial blanks are capitalised by the option builder.
      if (playable && frame.index > 0 && isCapitalised(sentence.key)) {
        const capitals = sentence.wrong.filter(isCapitalised).length;
        if (capitals === 0) {
          push('sentence-option-case-leak', 'error', lesson.id, sentence.fr, `Only the answer "${sentence.key}" is capitalised; add capitalised distractors or blank another word.`);
        }
      }

      // Punctuation is part of the sentence: "Tu as un frère." and "Tu as un
      // frère ?" are a statement and a question, not a duplicate.
      const sentenceKey = `sentence:${sentence.fr.toLowerCase().replace(/\s+/g, ' ').trim()}`;
      const first = seenSentences.get(sentenceKey);
      if (first) push('sentence-duplicate', 'error', lesson.id, sentence.fr, `Already authored as ${first}.`);
      else seenSentences.set(sentenceKey, where);
    }
  }

  // The grammar spreads' quick checks are played exactly like sentence options,
  // so they obey the same rules: two or three distinct options, the answer among
  // them, and nothing the learner has not met yet.
  for (const lesson of lessons) {
    for (const section of lesson.teaching?.sections ?? []) {
      for (const check of section.checks ?? []) {
        // One choice completes one blank. A prompt with two blanks leaves the
        // second one open forever, because the check accepts a single answer.
        const blanks = check.prompt.match(/_{3,}/g)?.length ?? 0;
        if (blanks !== 1) {
          push('check-blank-count', 'error', lesson.id, check.prompt,
            `Expected exactly one "___" blank, found ${blanks}.`);
        }
        const answer = normToken(check.answer);
        const options = check.options.map(normToken);
        if (!options.includes(answer)) {
          push('check-answer-missing', 'error', lesson.id, check.prompt, `The answer "${check.answer}" is not one of the options.`);
          continue;
        }
        if (options.length < 2 || options.length > 3 || new Set(options).size !== options.length) {
          push('check-option-count', 'error', lesson.id, check.prompt, 'Expected two or three different options.');
        }
        for (const [i, option] of options.entries()) {
          if (option === answer) continue;
          const raw = check.options[i];
          if (!isTaught(raw)) {
            push('check-option-untaught', 'warning', lesson.id, check.prompt, `"${raw}" is not a word this course ever teaches.`);
            continue;
          }
          const ahead = timeline.get(option);
          if (ahead && ahead !== lesson.id && (lessonOrder.get(ahead) ?? 0) > (lessonOrder.get(lesson.id) ?? 0)) {
            push('check-option-ahead', 'warning', lesson.id, check.prompt, `"${raw}" is only taught in ${ahead}, later than this lesson.`);
          }
        }
      }
    }
  }

  return issues;
}

/** Errors only: what must be fixed before publishing. */
export function auditErrors(issues: readonly AuditIssue[]): AuditIssue[] {
  return issues.filter(i => i.severity === 'error');
}