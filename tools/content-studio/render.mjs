/**
 * Turns studio form input into lesson source. Pure, deterministic, no I/O.
 *
 * The output is the string the lesson files hold, formatted the way they are
 * authored, so a pasted draft passes `npm test` without retyping. It never
 * decides whether the content is good: `npm run content:check` does that.
 */

/** TypeScript string literal, single quotes, like the lesson files. */
export function ts(value) {
  const text = String(value ?? '').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  const body = text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `'${body}'`;
}

const list = (values) => `[${values.map(ts).join(', ')}]`;

/**
 * One authored sentence: `s(...)` when it has an answer, `model(...)` when it
 * has none (no determinate word, so no multiple-choice mode may use it).
 */
export function sentenceLiteral({ fr, en, key, wrong = [], alt = [], model = false }) {
  const words = wrong.map((w) => String(w).trim()).filter(Boolean);
  const accepts = alt.map((a) => String(a).trim()).filter(Boolean);
  if (model) {
    const args = [ts(fr), ts(en), ts(key), ...(words.length ? [list(words)] : []), ...(accepts.length ? [list(accepts)] : [])];
    return `model(${args.join(', ')}),`;
  }
  return `s(${ts(fr)}, ${ts(en)}, ${ts(key)}, ${list(words)}${accepts.length ? `, ${list(accepts)}` : ''}),`;
}

/** Word rows, in the `[fr, en, note, icon]` form the lesson files use. */
export function wordLiteral({ words = [] }) {
  return words
    .filter((w) => String(w.fr ?? '').trim() && String(w.en ?? '').trim())
    .map((w) => {
      const row = [ts(w.fr), ts(w.en)];
      // [fr, en, note, icon]: a note is only skipped when there is no icon after it.
      if (w.note) row.push(ts(w.note));
      else if (w.icon) row.push("''");
      if (w.icon) row.push(ts(w.icon));
      return `      [${row.join(', ')}],`;
    })
    .join('\n');
}

/**
 * A whole lesson, ready to append at the end of its band file.
 *
 * The lesson files require at least 10 words and 20 sentences, plus the metadata
 * the lesson cards show. Sentences are written as `__` + answer, like the composer.
 */
export function lessonLiteral({ id, band, icon, title, goal, grammar, grammarExplanation, grammarExamples = [], words = [], sentences = [] }) {
  const rows = (list) => list.map((x) => String(x ?? '').trim()).filter(Boolean);
  const block = [
    '  {',
    `    id: ${ts(id)}, band: ${ts(band)}, icon: ${ts(icon || '📘')},`,
    "    kind: 'grammar',",
    `    title: ${ts(title)},`,
    `    goal: ${ts(goal)},`,
    `    grammar: ${ts(grammar)},`,
    rows([grammarExplanation]).length ? `    grammarExplanation: ${ts(grammarExplanation)},` : '',
    rows(grammarExamples).length ? `    grammarExamples: [${rows(grammarExamples).map(ts).join(', ')}],` : '',
    '    words: words([',
    wordLiteral({ words }),
    '    ]),',
    '    sentences: [',
    ...sentences.map((x) => `      ${sentenceLiteral(x)}`),
    '    ],',
    '  },',
  ];
  return block.filter((line) => line !== '').join('\n');
}
