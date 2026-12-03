/**
 * Display helper for authored grammar prose.
 *
 * Lesson explanations are written as running text ("Bonjour is the normal
 * daytime greeting. Bonsoir is used in the evening. …"). The lesson sheet
 * shows them as separate lines, so the text is split into sentences here:
 * abbreviations ("e.g.", "Dr.") do not end a sentence, and text without
 * sentence punctuation stays one line.
 */
const ABBREVIATIONS = new Set(['e.g', 'i.e', 'etc', 'cf', 'vs', 'mr', 'mrs', 'ms', 'dr', 'st']);

/** True when the full stop at `dotAt` closes an abbreviation or an initial. */
function endsAbbreviation(text: string, dotAt: number): boolean {
  let from = dotAt - 1;
  while (from >= 0 && /[A-Za-zÀ-ÿ.\-]/.test(text[from])) from--;
  const token = text.slice(from + 1, dotAt + 1).toLowerCase();
  if (!token || token === '.') return false;
  if (ABBREVIATIONS.has(token.slice(0, -1))) return true;
  return token.length === 2 && /^[a-z]\.$/i.test(token);
}

/** Split running prose into display lines: one sentence per line. */
export function splitSentences(text: string): string[] {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const out: string[] = [];
  let from = 0;
  for (let i = 0; i < clean.length - 2; i++) {
    const ch = clean[i];
    if (ch === ';' && clean[i + 1] === ' ') {
     out.push(clean.slice(from, i).trim());
     from = i + 1;
     continue;
    }
    if (ch !== '.' && ch !== '!' && ch !== '?' && ch !== '…') continue;
    if (clean[i + 1] !== ' ') continue;
    if (!/[A-ZÀ-Þ\u201c]/.test(clean[i + 2])) continue;
    if (ch === '.' && endsAbbreviation(clean, i)) continue;
    out.push(clean.slice(from, i + 1).trim());
    from = i + 1;
  }
  const rest = clean.slice(from).trim();
  if (rest) out.push(rest);
  return out;
}
