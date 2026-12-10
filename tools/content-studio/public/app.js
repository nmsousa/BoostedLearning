/* Content Studio client. Renders the report from scripts/content-check.mjs;
   it owns no content rule. Every label below is a title for a rule id. */

import { bindPlan } from './plan-ui.js?v=__V__';

const RULE_TITLES = {
  'sentence-key-missing': 'Focus word missing',
  'check-answer-missing': 'Quick check has no answer',
  'check-option-count': 'Quick check option count',
  'check-option-untaught': 'Quick check option never taught',
  'check-option-ahead': 'Quick check option from a later lesson',
  'sentence-distractor-count': 'Wrong option count',
  'sentence-distractor-key': 'An option is the answer',
  'sentence-distractor-in-sentence': 'Option already in the sentence',
  'sentence-distractor-also-valid': 'Option also completes the sentence',
  'sentence-distractor-untaught': 'Option never taught',
  'sentence-distractor-ahead': 'Option from a later lesson',
  'sentence-distractor-article-ahead': 'Article from a later lesson',
  'sentence-option-case-leak': 'Capitalisation gives it away',
  'sentence-duplicate': 'Duplicate sentence',
};

const ACTIVITY_HINTS = {
  Blanks: 'offers the answer plus its wrong options',
  Mix: 'offers the answer plus its wrong options',
  Write: 'free text: no options, alternatives are accepted',
  Builder: 'no options: the words are the sentence',
  'Audio builder': 'no options: the words are the sentence',
  Match: 'no options: word pairs',
};

const el = (id) => document.getElementById(id);

const state = {
  report: null,
  view: 'issues',
  selected: null,
  filters: { search: '', rule: '*', severity: '*', band: '*', lesson: '*', mode: '*', hideModels: false },
  // Which composer form is open. Kept in state so re-rendering the form keeps it.
  composerKind: 'sentence',
};

// Exposed so sibling modules (plan-ui.js) read the same report.
(window.contentStudio ??= {}).state = state;

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** "Bonsoir, ___ ." — the sentence with its focus word blanked, for the list. */
function blanked(fr, key) {
  const at = fr.indexOf(key);
  if (at < 0) return esc(fr).replace(/_+/g, '<span class="blank"></span>');
  const before = fr.slice(0, at);
  const after = fr.slice(at + key.length);
  return `${esc(before)}<span class="blank"></span>${esc(after)}`;
}

/** "A1 · Lesson 2" — the numbering the learner sees; the id is an authoring handle. */
function lessonLabel(item) {
  return `${item.band.toUpperCase()} · Lesson ${item.level}`;
}

/* ── loading ──────────────────────────────────────────────────────────── */

async function load(fresh = false) {
  setBusy(true);
  try {
    const res = await fetch(`/api/report${fresh ? '?fresh=1' : ''}`);
    if (!res.ok) throw new Error((await res.json()).error ?? res.statusText);
    state.report = await res.json();
    state.selected = null;
    buildFilters();
    render();
    window.dispatchEvent(new CustomEvent('content-studio:report'));
  } catch (error) {
    setStatus('err', `Scan failed: ${error.message}`);
  } finally {
    setBusy(false);
  }
}

function setBusy(busy) {
  el('rescan').disabled = busy;
  el('rescan').textContent = busy ? 'Scanning…' : 'Rescan';
}

function setStatus(kind, text) {
  el('status-dot').className = `dot ${kind}`;
  el('status-text').textContent = text;
}

/* ── derived data ────────────────────────────────────────────────────── */

function itemsByUid() {
  return new Map((state.report?.items ?? []).map((item) => [item.uid, item]));
}

/** One row per finding (an issue can cover several sentences). */
function issueRows() {
  const byUid = itemsByUid();
  return (state.report?.issues ?? []).map((issue) => ({
    kind: 'issue',
    id: issue.id,
    severity: issue.severity,
    rule: issue.rule,
    detail: issue.detail,
    item: byUid.get(issue.uids[0]),
    uids: issue.uids,
  }));
}

/** One row per authored sentence, carrying its findings. */
function sentenceRows() {
  const byUid = new Map();
  for (const issue of state.report?.issues ?? []) {
    for (const uid of issue.uids) {
      if (!byUid.has(uid)) byUid.set(uid, []);
      byUid.get(uid).push(issue);
    }
  }
  return (state.report?.items ?? []).map((item) => {
    const findings = byUid.get(item.uid) ?? [];
    const severity = findings.some((f) => f.severity === 'error') ? 'error' : findings.length ? 'warning' : 'ok';
    return { kind: 'sentence', id: item.uid, severity, rule: findings[0]?.rule, findings, item, detail: findings[0]?.detail };
  });
}

function matches(row) {
  const f = state.filters;
  const item = row.item;
  if (!item) return false;
  if (f.severity !== '*' && row.severity !== f.severity) return false;
  if (f.rule === 'none' ? row.rule : f.rule !== '*' && row.rule !== f.rule) return false;
  if (f.band !== '*' && item.band !== f.band) return false;
  if (f.lesson !== '*' && item.lessonId !== f.lesson) return false;
  if (f.mode !== '*' && !item.activities.includes(f.mode)) return false;
  if (f.hideModels && item.model) return false;
  if (f.search) {
    const haystack = [item.fr, item.en, item.key, item.lessonTitle, ...item.wrong, ...item.alt, row.detail ?? ''].join(' ').toLowerCase();
    if (!haystack.includes(f.search.toLowerCase())) return false;
  }
  return true;
}

function currentRows() {
  const rows = state.view === 'issues' ? issueRows() : sentenceRows();
  const order = { error: 0, warning: 1, ok: 2 };
  return rows.filter(matches).sort((a, b) => (order[a.severity] - order[b.severity]) || a.item.level - b.item.level);
}

function modelSentences() {
  return (state.report?.items ?? []).filter((item) => item.model);
}

/** Two distractors from the course share a normalised form: candidates for weird options. */
function oddOptions() {
  const norm = (s) => s.normalize('NFC').toLowerCase().replace(/[’]/g, "'").replace(/^[«"“]+|[.,!?;:…»"”)]+$/g, '').trim();
  const counts = new Map();
  for (const item of state.report?.items ?? []) {
    for (const wrong of item.wrong) counts.set(norm(wrong), (counts.get(norm(wrong)) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 12);
}

/* ── composer (drafts only) ──────────────────────────────────────────── */

/*
 * Writing new sentences is the studio's second job. It produces the exact
 * TypeScript a lesson file holds, so the author pastes one row instead of
 * retyping it, then runs the content check: the check is the judge, the form
 * only spares the typing. Nothing is written to disk from here.
 */
function composerForm() {
  const kind = state.composerKind;
  // Keep what was typed when only the kind changes: a lesson form carries a whole
  // sentence row plus the lesson fields.
  const typed = {};
  for (const field of document.querySelectorAll('#composer [id^="c-"]')) {
    if (field.tagName === 'INPUT' || field.tagName === 'SELECT' || field.tagName === 'TEXTAREA') typed[field.id] = field.type === 'checkbox' ? field.checked : field.value;
  }
  state.composerValues = { ...(state.composerValues ?? {}), ...typed };
  const sentenceFields = () => `
    <label>${kind === 'lesson' ? 'New sentence — fill the blank with __' : 'French sentence — write the blank as __'}<textarea id="c-fr" rows="${kind === 'lesson' ? 2 : 1}" placeholder="Je voudrais __ , s’il vous plaît."></textarea></label>
    <label>English<input id="c-en" placeholder="I would like a coffee, please."></label>
    <label>Answer (the word that fills the blank)<input id="c-key" placeholder="un café"></label>
    <label>Options — the three distractors<input id="c-wrong" placeholder="un thé, un vin, un jus"></label>
    <label>Also accepted in Write (optional) — one per line<textarea id="c-alt" rows="2" placeholder="Je voudrais un café, s’il vous plaît."></textarea></label>
    <label class="check"><input type="checkbox" id="c-model"> No single answer — write it as a model sentence</label>`;
  const lessonFields = `
    <label>Lesson id — the next free one for its band<input id="c-id" placeholder="a2-13"></label>
    <label>Icon<input id="c-icon" placeholder="🧪"></label>
    <label>Title — the level name on the map<input id="c-title" placeholder="At the market"></label>
    <label>Goal — what the learner can do after it<input id="c-goal" placeholder="Buy food and ask the price."></label>
    <label>Grammar — one line for the lesson card<input id="c-grammar" placeholder="combien + noun; c’est / ce sont."></label>
    <label>Grammar explanation (optional)<textarea id="c-explanation" rows="2" placeholder="C’est goes with a singular noun, ce sont with a plural one."></textarea></label>
    <label>Words — french | english | note | icon, at least 10<textarea id="c-words" rows="4" placeholder="un marché | a market | | 🏪"></textarea></label>
    <label>Grammar examples (optional) — one per line<textarea id="c-examples" rows="2" placeholder="C’est combien ?"></textarea></label>`;
  // A lesson form ends with the fields of its first sentence, so the two kinds never drift apart.
  const wordFields = `
    <label>Words, one per line: french | english | icon<textarea id="c-words" rows="4" placeholder="un marché | a market | 🏪"></textarea></label>`;
  const bandField = `<label>Band — the file the draft belongs to<select id="c-band">${['a1', 'a2', 'b1', 'b2'].map((b) => `<option value="${b}">${b.toUpperCase()}</option>`).join('')}</select></label>`;
  const body = `<div class="fields">${bandField}${kind === 'lesson' ? lessonFields : ''}${kind === 'words' ? wordFields : sentenceFields()}</div>`;
  return `<div class="composer">
    <p class="where" id="c-where">Pick the band and the kind: the draft is written for one band file, appended after its last lesson.</p>
    <div class="composer-bar">
      <div class="tabs" id="c-kind">
        <button type="button" data-kind="sentence" class="${kind === 'sentence' ? 'on' : ''}">Sentence</button>
        <button type="button" data-kind="words" class="${kind === 'words' ? 'on' : ''}">Words</button>
        <button type="button" data-kind="lesson" class="${kind === 'lesson' ? 'on' : ''}">Whole lesson</button>
      </div>
      <button class="btn" type="button" id="c-render">Render draft</button>
    </div>
    ${body}
    <div class="block" id="c-out" hidden><span>Draft</span><textarea id="c-code" rows="8" spellcheck="false"></textarea></div>
  </div>`;
}

function bindComposer() {
  el('c-kind')?.querySelectorAll('[data-kind]').forEach((button) => {
    button.addEventListener('click', () => {
      state.composerKind = button.dataset.kind;
      renderComposer();
    });
  });
  el('c-render')?.addEventListener('click', renderComposerDraft);
  el('c-code')?.addEventListener('focus', (e) => e.target.select());
  // One handler on the host: the form is rebuilt on every kind switch, so
  // per-field listeners would either pile up or go stale.
  el('composer')?.addEventListener('input', (e) => {
    if (e.target.id === 'c-band' && state.composerKind === 'lesson') renderWhereBand();
  });
  renderWhereBand();
}

/** Before rendering: name the file the band writes to, without asking the server. */
function renderWhereBand() {
  const where = el('c-where');
  const band = el('c-band')?.value;
  if (!where || !band || state.composerKind !== 'lesson') return;
  where.innerHTML = `Appended at the end of <span class="mono">src/app/maps/explore-plus/lessons/lessons-${band}.ts</span> — never in the middle of a band.`;
}

function renderComposer() {
  const host = el('composer');
  if (!host) return;
  host.innerHTML = composerForm();
  for (const field of host.querySelectorAll('[id^="c-"]')) {
    const value = state.composerValues?.[field.id];
    if (value === undefined || field.tagName === 'BUTTON' || field.tagName === 'DIV') continue;
    if (field.type === 'checkbox') field.checked = Boolean(value);
    else if (value !== '') field.value = value;
  }
  bindComposer();
}

const splitList = (value) =>
  String(value ?? '')
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Whole lines, for values that may contain commas: accepted answers. */
const splitLines = (value) =>
  String(value ?? '')
    .split(/\r?\n+/)
    .map((x) => x.trim())
    .filter(Boolean);

/**
 * One block per sentence, for the lesson form: a blank line separates them (or a
 * literal \\n, when the text was pasted from code). Several filled blanks in one
 * block are several sentences over the same answer.
 */
const splitBlocks = (value) =>
  String(value ?? '')
    .split(/\r?\n(?:[ \t]*\r?\n)+/)
    .map((x) => x.replace(/\\n/g, '\n'))
    .flatMap((x) => x.split(/(?<=_{2,}[ \t]+,?)(?=\s+\S)/))
    .map((x) => x.trim().replace(/\s*\r?\n\s*/g, ' '))
    .filter(Boolean);

/**
 * Fill the blank placeholder with the answer, keeping the spaces around it as typed.
 * The lesson files store the full sentence with the answer in place.
 */
function fillBlank(fr, key) {
  if (!key) return fr;
  // French has a space before ! ? : ; and inside « » — restore it when the form lost it.
  const placed = fr.replace(/[_]{2,}/g, (placeholder, offset, whole) => {
    const before = whole[offset - 1];
    const after = whole[offset + placeholder.length];
    // A placeholder that is a whole word already sits between two spaces: don't add a third.
    const alreadySpaced = before === ' ' && whole[offset - 2] === ' ';
    const leading = alreadySpaced || before === undefined ? '' : /[\s,]/.test(before) ? ' ' : '';
    const trailing = after === undefined || /[\s.,;:!?»]/.test(after) ? ' ' : '';
    return leading + key + trailing;
  });
  // Keep the comma attached to the word before it, as French does.
  return placed.replace(/\s+([!?:;»])/g, ' $1').replace(/\s+,/g, ',');
}

async function renderComposerDraft() {
  const value = (id) => el(id)?.value?.trim() ?? '';
  const kind = state.composerKind;
  const sentence = {
    // The form writes the blank as __ ; the lesson files store the answer in place.
    fr: fillBlank(value('c-fr'), value('c-key')),
    en: value('c-en'),
    key: value('c-key'),
    wrong: splitList(value('c-wrong')),
    // Accepted answers are whole sentences, so only a line break separates them.
    alt: splitLines(value('c-alt')),
    model: Boolean(el('c-model')?.checked),
  };
  const payload = { kind, band: value('c-band') || 'a1', ...sentence };
  if (kind === 'lesson') {
    payload.id = value('c-id');
    payload.icon = value('c-icon');
    payload.title = value('c-title');
    payload.goal = value('c-goal');
    payload.grammar = value('c-grammar');
    payload.grammarExplanation = value('c-explanation');
    payload.grammarExamples = splitLines(value('c-examples'));

    payload.words = value('c-words')
      .split('\n')
      .map((line) => line.split('|').map((x) => x.trim()))
      .filter((parts) => parts[0] && parts[1])
      .map(([fr, en, note, icon]) => ({ fr, en, note, icon }));
    payload.sentences = splitBlocks(value('c-fr')).map((block) => ({ ...sentence, fr: fillBlank(block, value('c-key')) }));
  }
  if (kind === 'words') {
    payload.words = value('c-words')
      .split('\n')
      .map((line) => line.split('|').map((x) => x.trim()))
      .filter((parts) => parts[0] && parts[1])
      .map(([fr, en, icon]) => ({ fr, en, icon }));
  }
  const out = el('c-out');
  const code = el('c-code');
  out.hidden = false;
  code.value = 'Rendering…';
  try {
    const res = await fetch('/api/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const draft = await res.json();
    if (!res.ok) throw new Error(draft.error ?? res.statusText);
    code.value = draft.code;
    out.querySelector('span').textContent = `Draft for ${draft.file}${draft.line ? ` (line ${draft.line})` : ''}`;
    renderWhere(draft);
  } catch (error) {
    code.value = `Could not render the draft: ${error.message}`;
  }
}
/**
 * What the form still lacks. Counted in the browser, so the numbers do not
 * depend on how the server read the same fields.
 */
function reportMissing(draft) {
  const lines = (id) => String(el(id)?.value ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
  const words = lines('c-words').filter((line) => line.split('|').slice(0, 2).every((x) => x.trim())).length;
  const sentences = splitBlocks(el('c-fr')?.value ?? '').length;
  return [
    ...(words < 10 ? [`${10 - words} more words (at least 10)`] : []),
    ...(sentences < 20 ? [`${20 - sentences} more sentences (at least 20)`] : []),
  ];
}

/**
 * Say where the block goes and what is still missing, in the words of the file:
 * a lesson is appended after the band's last lesson, never in the middle.
 */
function renderWhere(draft) {
  const where = el('c-where');
  if (!where) return;
  if (draft.lesson) draft.lesson.missing = reportMissing(draft);
  const parts = [`Paste it at the end of <span class="mono">${esc(draft.file)}</span>`];
  if (draft.lesson?.after) parts.push(`after the last lesson of the band, <span class="mono">${esc(draft.lesson.after)}</span>`);
  let text = `${parts.join(' ')}. Then run content:check.`;
  if (draft.lesson?.missing?.length) text += ` Still to write: ${draft.lesson.missing.join(', ')}.`;
  if (draft.lesson?.missingFields?.length) text += ` Fill in: ${draft.lesson.missingFields.join(', ')}.`;
  if (draft.lesson?.notes?.length) text += ` ${draft.lesson.notes.join(' ')}`;
  if (draft.lesson?.duplicateWords?.length) text += ` Teach each word once — repeated: ${draft.lesson.duplicateWords.map((w) => `"${w}"`).join(', ')}.`;
  where.innerHTML = text;
}

/* ── rendering ───────────────────────────────────────────────────────── */


function render() {
  if (!state.report) return;
  renderStatus();
  renderTiles();
  renderRows();
  renderDetail();
}

function renderStatus() {
  const { totals } = state.report;
  const kind = totals.errors ? 'err' : totals.warnings ? 'warn' : 'ok';
  const text = totals.errors ? `${totals.errors} errors · ${totals.warnings} warnings` : `${totals.warnings} warnings · 0 errors`;
  setStatus(kind, text);
  el('foot-revision').textContent = `rev ${state.report.sourceRevision}`;
  el('foot-time').textContent = `scan ${new Date(state.report.generatedAt).toLocaleString()}`;
}

function renderTiles() {
  const { totals } = state.report;
  const models = modelSentences().length;
  const odd = oddOptions().reduce((n, [, c]) => n + (c > 1 ? c : 0), 0);
  const tiles = [
    ['error', totals.errors, 'errors'],
    ['warning', totals.warnings, 'warnings'],
    ['ok', totals.sentences, 'sentences'],
    ['', totals.lessons, 'lessons'],
    ['', totals.words, 'words'],
    ['', models, 'model sentences'],
    ['', odd, 'repeated options'],
  ];
  el('tiles').innerHTML = tiles
    .map(([cls, value, label]) => `<div class="tile ${cls}"><b>${value.toLocaleString()}</b><span>${label}</span></div>`)
    .join('');
}

function renderRows() {
  const rows = currentRows();
  el('list-title').textContent = `${rows.length} ${state.view === 'issues' ? 'findings' : 'sentences'}`;
  el('empty').hidden = rows.length > 0;
  el('rows').innerHTML = rows.map((row, index) => {
    const item = row.item;
    const label = row.severity === 'ok' ? 'ok' : row.severity;
    const rule = row.rule ? `<span class="pill rule">${esc(RULE_TITLES[row.rule] ?? row.rule)}</span>` : '<span class="mono">—</span>';
    const modes = item.activities.includes('Blanks') ? 'Blanks · Mix' : 'Write · Build';
    return `<tr data-index="${index}" class="${state.selected === row.id ? 'on' : ''}">
      <td><span class="pill ${label === 'ok' ? 'ok' : label}">${label}</span></td>
      <td class="sent">${blanked(item.fr, item.key)}<span class="lot">${esc(item.en)}</span></td>
      <td class="mono">${esc(lessonLabel(item))}</td>
      <td class="mono">${esc(modes)}</td>
      <td>${rule}</td>
    </tr>`;
  }).join('');

  el('rows').querySelectorAll('tr').forEach((tr) => {
    tr.addEventListener('click', () => {
      const row = rows[Number(tr.dataset.index)];
      state.selected = row.id;
      renderRows();
      renderDetail();
    });
  });
}

function sourceLink(item) {
  if (!item?.source?.file) return '<span class="mono">no source reference</span>';
  const path = `src/app/maps/explore-plus/lessons/${item.source.file}`;
  const { line } = item.source;
  return `<a href="${esc(path)}" data-line="${line}" data-path="${esc(path)}">${esc(item.source.file)}:${line}</a>`;
}

function renderDetail() {
  const pane = el('detail');
  const row = currentRows().find((x) => x.id === state.selected);
  if (!row) {
    pane.innerHTML = '<p class="empty">Select a row to inspect it.</p>';
    return;
  }
  const item = row.item;
  const fixes = item.model ? [] : autoFixes(item);
  const findings = state.view === 'issues'
    ? [{ severity: row.severity, rule: row.rule, detail: row.detail }]
    : row.findings;

  const options = [
    { word: item.key, good: true, tag: 'answer' },
    ...item.wrong.map((word) => {
      const normalised = word.toLowerCase() === item.key.toLowerCase();
      return { word, good: false, tag: normalised ? 'also the answer' : 'option' };
    }),
  ];

  pane.innerHTML = `<div class="detail">
    <h3 class="sent">${blanked(item.fr, item.key)}</h3>
    <div class="where">
      <span class="mono">${esc(lessonLabel(item))} · ${esc(item.lessonTitle)} · id ${esc(item.lessonId)}</span>
      ${sourceLink(item)}
      ${item.model ? '<span class="pill model">model sentence</span>' : ''}
    </div>

    ${findings.length ? `<div class="block"><span>Findings</span><ul class="findings">${findings
      .map((f) => `<li class="finding ${f.severity}">
        <span class="pill ${f.severity}">${f.severity}</span> <span class="pill rule">${esc(RULE_TITLES[f.rule] ?? f.rule)}</span>
        <div class="detail-txt">${esc(f.detail)}</div>
      </li>`)
      .join('')}</ul></div>` : ''}

    <div class="block">
      <span>Translation</span>
      <div>${esc(item.en)}</div>
    </div>

    <div class="block">
      <span>Options${item.model ? ' (not played as a blank)' : ''}</span>
      <div class="options">${options.map((o) => `<div class="opt ${o.good ? 'good' : 'bad'}">
        <b class="mono">${esc(o.word)}</b><em>${o.good ? 'fills the blank' : 'distractor'}</em>
        <span class="tag">${esc(o.tag)}</span></div>`).join('')}</div>
    </div>

    <div class="block">
      <span>Activities</span>
      <div class="chips">${item.activities
        .map((a) => `<span class="chip" title="${esc(ACTIVITY_HINTS[a] ?? '')}">${esc(a)}</span>`)
        .join('')}</div>
    </div>

    ${item.alt.length ? `<div class="block"><span>Also accepted (Write)</span><div class="chips">${item.alt
      .map((a) => `<span class="chip">${esc(a)}</span>`).join('')}</div></div>` : ''}

    ${fixes.length ? `<div class="block"><span>Proposed fixes (draft only)</span>
      <div class="fixes">${fixes.map((fix, i) => `<button class="btn ghost fix" type="button" data-fix="${i}">${esc(fix.label)}</button>`).join('')}</div>
    </div>` : ''}

    <div class="block" id="draft-block" hidden>
      <span>Draft — paste into the lesson file, then review</span>
      <textarea id="draft" spellcheck="false" rows="6"></textarea>
      <div class="detail-actions">
        <button class="btn ghost" type="button" id="copy-draft">Copy draft</button>
      </div>
    </div>

    <div class="detail-actions">
      <button class="btn ghost" type="button" id="copy-locator">Copy file:line</button>
      <button class="btn ghost" type="button" id="copy-finding">Copy finding</button>
    </div>
  </div>`;

  pane.querySelectorAll('[data-fix]').forEach((button) => {
    button.addEventListener('click', () => {
      const fix = fixes[Number(button.dataset.fix)];
      openDraft({
        kind: 'auto',
        uid: item.uid,
        // Only the sentence-level repairs exist; an option repair is fixed by replacing one option.
        replaces: fix.replaces,
        wrong: fix.wrong,
      });
    });
  });

  el('copy-locator').addEventListener('click', () => {
    if (!item.source?.file) return;
    copy(`src/app/maps/explore-plus/lessons/${item.source.file}:${item.source.line}`, 'copy-locator');
  });
  el('copy-draft').addEventListener('click', () => copy(el('draft').value, 'copy-draft'));
  el('copy-finding').addEventListener('click', () => {
    const lines = [`${lessonLabel(item)} · ${item.fr}`, `answer: ${item.key}`, `options: ${item.wrong.join(', ')}`];
    for (const f of findings) lines.push(`${f.severity} · ${f.rule}: ${f.detail}`);
    if (item.source?.file) lines.push(`source: src/app/maps/explore-plus/lessons/${item.source.file}:${item.source.line}`);
    copy(lines.join('\n'), 'copy-finding');
  });
}

/** Ask the server to render a draft; the studio never writes it itself. */
async function openDraft(payload) {
  const block = el('draft-block');
  const area = el('draft');
  if (!block || !area) return;
  block.hidden = false;
  area.value = 'Rendering…';
  try {
    const res = await fetch('/api/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const draft = await res.json();
    if (!res.ok) throw new Error(draft.error ?? res.statusText);
    area.value = draft.code;
    state.draft = draft;
    area.focus();
  } catch (error) {
    area.value = `Could not render the draft: ${error.message}`;
  }
}

async function copy(text, buttonId) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* Clipboard blocked (insecure origin/permissions): show it instead of failing. */
    el(buttonId).insertAdjacentHTML('afterend', `<p class="mono">${esc(text)}</p>`);
  }
}

/* ── auto-fix and composer (drafts only) ─────────────────────────────── */

/** True when the audit reported this option as a word the course never teaches. */
function untaughtIn(value, item) {
  return (item.untaught ?? []).includes(value);
}

function sentenceWords(fr) {
  return fr.split(/[\s,.;:!?«»"'’()]+/).filter(Boolean).map((w) => w.toLowerCase());
}

/** A lesson word the sentence does not use, to stand in for a rejected option. */
function neighbourWord(item, used) {
  const lesson = lessonOf(item);
  if (!lesson) return null;
  const taken = new Set([item.key.toLowerCase(), ...used.map((w) => w.toLowerCase())]);
  const visible = item.fr.toLowerCase();
  const candidate = lesson.words.find((w) => {
    const bare = w.fr.split(' ').pop() ?? w.fr;
    return !taken.has(w.fr.toLowerCase()) && !taken.has(bare.toLowerCase()) && !visible.includes(bare.toLowerCase());
  });
  return candidate ? candidate.fr : null;
}

const lessonById = new Map();
function lessonOf(item) {
  if (!lessonById.size) for (const lesson of state.report?.lessons ?? []) lessonById.set(lesson.id, lesson);
  return lessonById.get(item.lessonId) ?? null;
}

/**
 * Deterministic repairs the studio can propose for one sentence. Each is a complete
 * replacement the author can accept, edit or ignore; none is written to a file.
 */
function autoFixes(item) {
  const fixes = [];
  const wrong = [...item.wrong];
  const changed = (result) => result && result.some((word, i) => word !== wrong[i]);

  const swapUntaught = () => {
    const index = wrong.findIndex((w) => untaughtIn(w, item));
    if (index < 0) return null;
    const replacement = neighbourWord(item, wrong);
    if (!replacement) return null;
    return wrong.map((w, i) => (i === index ? replacement : w));
  };
  const untaught = swapUntaught();
  if (changed(untaught)) {
    const target = wrong.find((w) => untaughtIn(w, item));
    fixes.push({
      label: `Replace "${target}", which no lesson up to ${item.lessonId} teaches, with a word from this lesson`,
      wrong: untaught,
      replaces: target,
    });
  }

  const visible = sentenceWords(item.fr);
  const repeat = wrong.findIndex((w) => visible.includes(w.toLowerCase()) && w.toLowerCase() !== item.key.toLowerCase());
  if (repeat >= 0) {
    const replacement = neighbourWord(item, wrong);
    if (replacement) {
      fixes.push({
        label: `Replace "${wrong[repeat]}", which already appears in the sentence`,
        wrong: wrong.map((w, i) => (i === repeat ? replacement : w)),
        replaces: wrong[repeat],
      });
    }
  }

  if (/ {2,}/.test(item.fr)) fixes.push({ label: 'Collapse the double space in the sentence', fr: item.fr.replace(/ {2,}/g, ' '), wrong, replaces: '' });

  return fixes;
}

/* ── filters ─────────────────────────────────────────────────────────── */

function fill(select, options, current) {
  select.innerHTML = options.map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join('');
  select.value = current;
}

function buildFilters() {
  const items = state.report.items;
  const bands = [...new Set(items.map((i) => i.band))];
  const modes = [...new Set(items.flatMap((i) => i.activities))].sort();
  const ruleCounts = new Map();
  for (const issue of state.report.issues) ruleCounts.set(issue.rule, (ruleCounts.get(issue.rule) ?? 0) + 1);

  fill(el('f-rule'), [['*', 'All rules'], ['none', 'No finding'], ...[...ruleCounts]
    .sort((a, b) => b[1] - a[1])
    .map(([rule, n]) => [rule, `${RULE_TITLES[rule] ?? rule} (${n})`])], state.filters.rule);
  fill(el('f-severity'), [['*', 'All'], ['error', 'Error'], ['warning', 'Warning'], ['ok', 'No finding']], state.filters.severity);
  fill(el('f-band'), [['*', 'All bands'], ...bands.map((b) => [b, b.toUpperCase()])], state.filters.band);
  fill(el('f-mode'), [['*', 'All modes'], ...modes.map((m) => [m, m])], state.filters.mode);

  // Lessons in authored order; the label carries the band so scrolling is cheap.
  const lessons = [...new Map(items.map((i) => [i.lessonId, i])).values()];
  fill(el('f-lesson'), [['*', 'All lessons'], ...lessons.map((i) => [i.lessonId, `${i.band.toUpperCase()} · ${i.lessonTitle}`])], state.filters.lesson);
}

function bindFilters() {
  el('section-tabs').querySelectorAll('[data-section]').forEach((button) => {
  button.addEventListener('click', () => {
    el('section-tabs').querySelectorAll('[data-section]').forEach((b) => b.classList.toggle('on', b === button));
    el('section-audit').hidden = button.dataset.section !== 'audit';
    el('section-plan').hidden = button.dataset.section !== 'plan';
    el('section-write').hidden = button.dataset.section !== 'write';
    if (button.dataset.section === 'write') renderComposer();
    if (button.dataset.section === 'plan') window.contentStudio?.plan?.render();
  });
});

el('f-search').addEventListener('input', (e) => { state.filters.search = e.target.value; render(); });
  el('f-rule').addEventListener('change', (e) => { state.filters.rule = e.target.value; render(); });
  el('f-severity').addEventListener('change', (e) => { state.filters.severity = e.target.value; render(); });
  el('f-band').addEventListener('change', (e) => { state.filters.band = e.target.value; render(); });
  el('f-lesson').addEventListener('change', (e) => { state.filters.lesson = e.target.value; render(); });
  el('f-mode').addEventListener('change', (e) => { state.filters.mode = e.target.value; render(); });
  el('f-hide-models').addEventListener('change', (e) => { state.filters.hideModels = e.target.checked; render(); });
  el('f-reset').addEventListener('click', () => {
    state.filters = { search: '', rule: '*', severity: '*', band: '*', lesson: '*', mode: '*', hideModels: false };
    el('f-search').value = '';
    el('f-hide-models').checked = false;
    for (const id of ['f-rule', 'f-severity', 'f-band', 'f-lesson', 'f-mode']) el(id).value = '*';
  if (el('f-search')) el('f-search').value = '';
  render();
    render();
  });
  el('rescan').addEventListener('click', () => load(true));
  document.querySelectorAll('.view-toggle button').forEach((button) => {
    button.addEventListener('click', () => {
      state.view = button.dataset.view;
      state.selected = null;
      document.querySelectorAll('.view-toggle button').forEach((b) => b.classList.toggle('on', b === button));
      render();
    });
  });
}

bindFilters();
// The plan tab owns its own DOM: bindPlan() renders it now or when the report
// arrives, so the report is never rendered into it twice.
bindPlan();
load();
