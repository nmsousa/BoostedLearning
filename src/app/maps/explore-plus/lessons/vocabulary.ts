/**
 * Central vocabulary registry for every Explore+ band.
 *
 * Noun entries are keyed by lemma rather than by the article shown in a lesson:
 * un livre / le livre / des livres are one vocabulary item, not three NEW words.
 * The first curriculum occurrence determines the introduction lesson.
 */
import { LESSONS } from './lessons';
import type { GrammaticalGender, LessonBand, LessonWord, PartOfSpeech } from './lesson-types';

export interface VocabularyItem {
  /** Stable ID derived from the canonical French lemma. */
  id: string;
  /** First taught French form, normally including its article. */
  fr: string;
  /** Main and accepted English answers. */
  translations: { en: string[] };
  gender: GrammaticalGender;
  partOfSpeech: PartOfSpeech;
  introducedInLesson: string;
  introducedInBand: LessonBand;
  note?: string;
  icon?: string;
  /** Other French surface forms encountered in the curriculum. */
  variants: string[];
}

const explicitMetadata: Record<string, Partial<Pick<VocabularyItem,
  'gender' | 'partOfSpeech' | 'variants' | 'translations'>>> = {
  homme: { gender: 'masculine', partOfSpeech: 'noun' },
  femme: { gender: 'feminine', partOfSpeech: 'noun' },
  garçon: { gender: 'masculine', partOfSpeech: 'noun' },
  fille: { gender: 'feminine', partOfSpeech: 'noun' },
  ami: { gender: 'masculine', partOfSpeech: 'noun' },
  amie: { gender: 'feminine', partOfSpeech: 'noun' },
  addition: { gender: 'feminine', partOfSpeech: 'noun' },
  espagne: { gender: 'feminine', partOfSpeech: 'noun' },
  été: { gender: 'masculine', partOfSpeech: 'noun' },
  automne: { gender: 'masculine', partOfSpeech: 'noun' },
  hiver: { gender: 'masculine', partOfSpeech: 'noun' },
  eau: { gender: 'feminine', partOfSpeech: 'noun' },
  nuage: { gender: 'masculine', partOfSpeech: 'noun' },
  anglais: { gender: 'masculine', partOfSpeech: 'adjective' },
  anglaise: { gender: 'feminine', partOfSpeech: 'adjective' },
  français: { gender: 'masculine', partOfSpeech: 'adjective' },
  française: { gender: 'feminine', partOfSpeech: 'adjective' },
  portugais: { gender: 'masculine', partOfSpeech: 'adjective' },
  portugaise: { gender: 'feminine', partOfSpeech: 'adjective' },
  belge: { gender: 'common', partOfSpeech: 'adjective' },
  espagnol: { gender: 'masculine', partOfSpeech: 'adjective' },
  espagnole: { gender: 'feminine', partOfSpeech: 'adjective' },
  américain: { gender: 'masculine', partOfSpeech: 'adjective' },
  américaine: { gender: 'feminine', partOfSpeech: 'adjective' },
  grand: { partOfSpeech: 'adjective' }, grande: { partOfSpeech: 'adjective' },
  petit: { partOfSpeech: 'adjective' }, petite: { partOfSpeech: 'adjective' },
  jeune: { partOfSpeech: 'adjective' }, vieux: { partOfSpeech: 'adjective' },
  vieil: { partOfSpeech: 'adjective' }, vieille: { partOfSpeech: 'adjective' },
  beau: { partOfSpeech: 'adjective' }, belle: { partOfSpeech: 'adjective' },
  sympa: { partOfSpeech: 'adjective' }, gentil: { partOfSpeech: 'adjective' },
  gentille: { partOfSpeech: 'adjective' }, chaud: { partOfSpeech: 'adjective' },
  froid: { partOfSpeech: 'adjective' }, doux: { partOfSpeech: 'adjective' },
  mauvais: { partOfSpeech: 'adjective' }, très: { partOfSpeech: 'adverb' },
  souvent: { partOfSpeech: 'adverb' }, 'aujourd’hui': { partOfSpeech: 'adverb' },
  hier: { partOfSpeech: 'adverb' }, demain: { partOfSpeech: 'adverb' },
  ici: { partOfSpeech: 'adverb' }, là: { partOfSpeech: 'adverb' },
  bien: { partOfSpeech: 'adverb' }, ensemble: { partOfSpeech: 'adverb' },
  lire: { partOfSpeech: 'verb' }, nager: { partOfSpeech: 'verb' },
  voyager: { partOfSpeech: 'verb' }, sortir: { partOfSpeech: 'verb' },
  courir: { partOfSpeech: 'verb' },
};

/** Remove an article and normalise a regular plural to its singular lemma. */
export function canonicalFrenchForm(fr: string): string {
  const original = fr.trim().toLocaleLowerCase('fr');
  const pluralArticle = /^(les|des)\s/i.test(original);
  let lemma = original.replace(/^(?:(?:de la|de l[’']|une|un|les|des|la|le|du)\s+|l[’'])/i, '');
  if (pluralArticle && lemma.endsWith('s') && !lemma.endsWith('ss')) lemma = lemma.slice(0, -1);
  return lemma.trim();
}

export function vocabularyIdForFrench(fr: string): string {
  const slug = canonicalFrenchForm(fr)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `fr-${slug || 'item'}`;
}

function inferGender(fr: string, en: string): GrammaticalGender {
  const explicit = en.match(/\(([mf])\.\)$/i)?.[1]?.toLowerCase();
  if (explicit === 'm') return 'masculine';
  if (explicit === 'f') return 'feminine';
  if (/^(un|le|du)\s/i.test(fr)) return 'masculine';
  if (/^(une|la|de la)\s/i.test(fr)) return 'feminine';
  return 'unknown';
}

function inferPartOfSpeech(fr: string): PartOfSpeech {
  if (/^(un|une|le|la|les|l[’']|des|du|de la|de l[’'])\s?/i.test(fr)) return 'noun';
  if (/^(je|tu|il|elle|nous|vous|ils|elles)\s/i.test(fr)) return 'expression';
  if (/^(à|de|dans|sur|sous|avec|sans|près de|loin de|à côté de)$/i.test(fr)) return 'preposition';
  if (/^(zéro|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-sept|dix-huit|dix-neuf|vingt)$/i.test(fr)) return 'number';
  if (/er$/.test(fr)) return 'verb';
  if (fr.includes(' ')) return 'expression';
  return 'unknown';
}

function makeItem(word: LessonWord, lessonId: string, band: LessonBand): VocabularyItem {
  const key = canonicalFrenchForm(word.fr);
  const override = explicitMetadata[key] ?? {};
  const english = override.translations?.en ?? [word.en, ...(word.acceptedTranslations ?? [])];
  return {
    id: word.vocabularyId ?? vocabularyIdForFrench(word.fr),
    fr: word.fr,
    translations: { en: [...new Set(english)] },
    gender: word.gender ?? override.gender ?? inferGender(word.fr, word.en),
    partOfSpeech: word.partOfSpeech ?? override.partOfSpeech ?? inferPartOfSpeech(word.fr),
    introducedInLesson: lessonId,
    introducedInBand: band,
    ...(word.note ? { note: word.note } : {}),
    ...(word.icon ? { icon: word.icon } : {}),
    variants: [...new Set([...(word.variants ?? []), ...(override.variants ?? [])])],
  };
}

const registry = (() => {
  const byLemma = new Map<string, VocabularyItem>();
  for (const lesson of LESSONS) {
    for (const word of lesson.words) {
      const lemma = canonicalFrenchForm(word.fr);
      const existing = byLemma.get(lemma);
      if (existing) {
        if (word.fr !== existing.fr && !existing.variants.includes(word.fr)) existing.variants.push(word.fr);
        existing.translations.en = [...new Set([...existing.translations.en, word.en, ...(word.acceptedTranslations ?? [])])];
        continue;
      }
      byLemma.set(lemma, makeItem(word, lesson.id, lesson.band));
    }
  }
  return byLemma;
})();

/** One canonical entry per lemma, ordered by first introduction. */
export const VOCABULARY: readonly VocabularyItem[] = [...registry.values()];
const byId = new Map(VOCABULARY.map(item => [item.id, item]));

export function getVocabularyItem(idOrFrench: string): VocabularyItem | undefined {
  const value = idOrFrench.trim();
  return byId.get(value) ?? registry.get(canonicalFrenchForm(value));
}

/** Words first introduced in this lesson (not merely reused here). */
export function getNewVocabularyForLesson(lessonId: string): VocabularyItem[] {
  return VOCABULARY.filter(item => item.introducedInLesson === lessonId);
}

export function isNewVocabularyInLesson(idOrFrench: string, lessonId: string): boolean {
  return getVocabularyItem(idOrFrench)?.introducedInLesson === lessonId;
}

/** Previously introduced vocabulary, useful for cumulative review generation. */
export function getVocabularyIntroducedBefore(lessonId: string): VocabularyItem[] {
  const lessonIndex = LESSONS.findIndex(lesson => lesson.id === lessonId);
  if (lessonIndex < 0) return [];
  const allowed = new Set(LESSONS.slice(0, lessonIndex).map(lesson => lesson.id));
  return VOCABULARY.filter(item => allowed.has(item.introducedInLesson));
}
