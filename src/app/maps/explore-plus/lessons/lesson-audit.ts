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
import { keyIndex, sentenceTokens } from './lessons';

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
  /** Only the correct option is capitalised, so the casing gives the answer away. */
  | 'sentence-option-case-leak'
  /** The same sentence is authored twice. */
  | 'sentence-duplicate';

export interface AuditIssue {
  rule: AuditRuleId;
  severity: AuditSeverity;
  lessonId: string;
  /** The authored French sentence (omitted for course-level issues). */
  sentence?: string;
  /** Friendly explanation of what is wrong and how to fix it. */
  detail: string;
}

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
 * before them: "sait"/"savons" is savoir, "brille"/"brillent" is briller,
 * "aidait"/"aider" is aider, "mes"/"mien" is the possessives. Elided forms
 * lose their pronoun first ("n'est", "m'aider"). One-letter words never match:
 * a lone "a" is the verb, not the preposition.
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

/** Every word form a lesson teaches, plus bare noun forms ("une chaise" → "chaise"). */
function taughtForms(lesson: Lesson): string[] {
  const out: string[] = [];
  for (const word of lesson.words) {
    out.push(word.fr, ...(word.variants ?? []), ...(word.acceptedFr ?? []).map(a => a.fr));
    const bare = word.fr.replace(/^(un|une|du|des|le|la|les|de la|de l[\u2019'])\s+/i, '');
    if (bare !== word.fr) out.push(bare);
  }
  return out.map(normToken).filter(Boolean);
}

const FUNCTION_WORDS = new Set([
  // Articles & determiners, including the elided and possessive forms.
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', "d'", 'au', 'aux', 'ce', 'cet', 'cette', 'ces',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre', 'nos', 'votre', 'vos', 'leur', 'leurs',
  // Pronouns.
  'je', 'j', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'me', 'm', 'te', 't', 'se', 's',
  'lui', 'y', 'en', 'moi', 'toi', 'que', 'qu', 'qui', 'dont', 'ou', 'ça', 'cela', 'ceci',
  // Prepositions and conjunctions.
  'à', 'dans', 'sur', 'sous', 'avec', 'pour', 'par', 'chez', 'entre', 'vers', 'depuis', 'pendant', 'avant',
  'après', 'sans', 'contre', 'et', 'ou', 'mais', 'donc', 'or', 'ni', 'car', 'si', 'quand', 'comme', 'parce',
  // Auxiliaries and the copula: the learner reads them in every sentence.
  'suis', 'es', 'est', 'sommes', 'êtes', 'sont', 'ai', 'as', 'a', 'avons', 'avez', 'ont',
  'étais', 'était', 'étions', 'étiez', 'étaient', 'serai', 'sera', 'serons', 'seront',
  'va', 'vais', 'vas', 'allons', 'allez', 'vont', 'y', 'ne', 'n', 'pas', 'plus', 'très', 'trop', 'bien',
]);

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
  const taught = new Set<string>();
  /** Stems of taught words: "marchons" is another form of the verb "marcher". */
  const taughtStems = new Set<string>();
  const remember = (form: string) => {
    const word = normToken(form);
    if (!word) return;
    taught.add(word);
    taught.add(bare(word));
    const stem = stemOf(word);
    if (stem) taughtStems.add(stem);
    const bareStem = stemOf(bare(word));
    if (bareStem) taughtStems.add(bareStem);
  };

  for (const word of FUNCTION_WORDS) remember(word);
  // A distractor is "known" when the course teaches the word anywhere, in a
  // word list or in an authored sentence: the complaint is about options that
  // belong to no lesson at all ("Noir", "Pluie" for a greeting), not about a
  // word met in a later lesson.
  for (const lesson of lessons) {
    for (const form of taughtForms(lesson)) remember(form);
    for (const sentence of lesson.sentences) {
      for (const token of sentenceTokens(sentence.fr)) remember(token);
    }
  }

  /**
   * A word the course teaches, in any form: exact, elided, or another form of
   * the same word ("sait" for savoir, "mes" for mon).
   */
  const isTaught = (raw: string): boolean => {
    const word = normToken(raw);
    if (taught.has(word) || taught.has(bare(word))) return true;
    if (taughtStems.has(stemOf(word))) return true;
    for (const learned of taught) if (sameWord(learned, word)) return true;
    return false;
  };

  for (const lesson of lessons) {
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
      if (sentence.wrong.length !== 3 || new Set(distractors).size !== 3) {
        push('sentence-distractor-count', 'error', lesson.id, sentence.fr, 'Expected exactly three different distractors.');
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

  return issues;
}

/** Errors only: what must be fixed before publishing. */
export function auditErrors(issues: readonly AuditIssue[]): AuditIssue[] {
  return issues.filter(i => i.severity === 'error');
}