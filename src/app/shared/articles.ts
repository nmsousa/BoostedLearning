/**
 * Article rule (see docs/LEVEL-ALGORITHM.md, "Articles"):
 * a French noun is ALWAYS shown and spoken with its article ("le café",
 * "un café"), and the English side mirrors it ("the coffee", "a coffee").
 * The gender is shown as a small badge ("Masculine · le") instead of a
 * "(m.)" note in the English text.
 *
 * Only words that are article + noun are changed. Bare function words
 * ("un" = "a (m.)", "le" = "the (m.)", "ma" = "my (f.)") keep their English
 * as authored, because there the note IS the meaning.
 */

import { withoutRegister } from './register';

export type Gender = 'm' | 'f';

const NOTE_RE = /\s*\((m|f)\.\)\s*$/;
const DEF_RE = /^(le|la|les)\s+\S/i;
const INDEF_RE = /^(un|une|des)\s+\S/i;
const ELIDED_RE = /^l['’]\S/i;

/** The article a French phrase starts with, or null if it isn't article + noun. */
export function frenchArticle(fr: string): string | null {
  const t = fr.trim();
  if (ELIDED_RE.test(t)) return 'l’';
  const m = DEF_RE.exec(t) ?? INDEF_RE.exec(t);
  return m ? m[1].toLowerCase() : null;
}

/** Gender of an article + noun phrase (from the article, or the "(m.)/(f.)" note for l’/les/des). */
export function genderOf(fr: string, en = ''): Gender | null {
  const art = frenchArticle(fr);
  if (!art) return null;
  if (art === 'le' || art === 'un') return 'm';
  if (art === 'la' || art === 'une') return 'f';
  // The gender note may be followed by other brackets ("hotel (m.) (formal)").
  const note = /(?:\(\s*(m|f)\s*\.\))/i.exec(en);
  return note ? (note[1] as Gender) : null;
}

/**
 * Gender declared by a full-word gloss note, e.g. "tall / big (masculine)".
 * Only full words count: "a (m.)" keeps its note as meaning, not as a badge.
 */
export function genderFromNote(en: string): Gender | null {
  const m = /\(\s*(masculine|feminine)\b[^)]*\)/i.exec(en);
  if (!m) return null;
  return m[1].toLowerCase() === 'masculine' ? 'm' : 'f';
}

/**
 * English for a French article + noun, with the matching English article and
 * without the gender note: ("l’hôtel", "hotel (m.)") → "the hotel",
 * ("un café", "coffee") → "a coffee". Anything else is returned unchanged.
 */
export function englishWithArticle(fr: string, en: string): string {
  // Register is a badge, not part of the gloss ("le métro", "metro (formal)").
  const gloss = withoutRegister(en);
  const art = frenchArticle(fr);
  if (!art) return gloss;
  const bare = gloss.replace(NOTE_RE, '').trim();
  if (/^(the|a|an|some)\s/i.test(bare)) return bare;
  if (art === 'un' || art === 'une') return `${/^[aeiou]/i.test(bare) ? 'an' : 'a'} ${bare}`;
  if (art === 'des') return `some ${bare}`;
  return `the ${bare}`;
}

/**
 * The alternatives of an English gloss ("hello / good morning"), best first. A slash
 * inside brackets ("you (plural / formal)") is not a split. The app shows only the
 * FIRST one; the others stay available as accepted answers and in the tap popup.
 */
export function englishAlternatives(en: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < en.length; i++) {
    const ch = en[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && ch === '/' && en[i - 1] === ' ' && en[i + 1] === ' ') { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}
