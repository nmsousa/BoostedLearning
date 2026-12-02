/**
 * Register (tu/vous, formal/informal) as METADATA, never as a suffix in the
 * English gloss. "please (formal)" becomes gloss "please" + a "Formal" badge,
 * the same way gender is a badge instead of "(m.)" (see articles.ts).
 */

export type Register = 'formal' | 'informal';

/** "(formal)", "(informal)" and "(familiar)" suffixes, if the gloss still has one. */
const NOTE_RE = /\s*\((formal|informal|familiar)\)/i;

/** The register a gloss declares, if any. */
export function registerOf(en: string): Register | null {
  const m = NOTE_RE.exec(en);
  if (!m) return null;
  return m[1].toLowerCase() === 'formal' ? 'formal' : 'informal';
}

/**
 * The gloss without its register suffix. Only a parenthetical that is exactly
 * the register word is removed, so "you (plural / formal)" is left alone.
 */
export function withoutRegister(en: string): string {
  return en
    .replace(/\s*\((?:formal|informal|familiar)\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
