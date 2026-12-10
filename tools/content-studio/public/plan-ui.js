/* Content Studio · the plan tab.

   Every lesson becomes one proposal: which article set the learner has met by that
   point, how many options the band may show, which authored sentences still offer
   a wrong option the learner cannot use yet, and the grammar spread the lesson
   already carries. The proposals are a pure function of the report the checker
   produced (lesson order, vocabulary, findings, spread counts): the studio owns no
   rule and computes no verdict of its own. */

import { ARTICLE_SETS, PLAN_RULES, buildPlan } from './plan.js?v=__V__';

const el = (id) => document.getElementById(id);

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const plan = {
  /** The lesson whose proposal is open, if any. */
  open: null,
  /** Lessons approved in this session. Notes only: nothing is written to disk. */
  approved: new Set(),
  /** Rows of the last render, so the panes agree on lookups. */
  rows: [],
};

function tile(cls, value, label) {
  return `<div class="tile ${cls}"><b>${value.toLocaleString()}</b><span>${esc(label)}</span></div>`;
}

function articleCells(row) {
  if (!row.known.length) return '<span class="mono">—</span>';
  return row.known.map((label) => `<span class="pill rule">${esc(label)}</span>`).join(' ');
}

function optionsHint(row) {
  return `${row.choices} choices · ${row.choices - 1} wrong`;
}

function stateCell(row) {
  if (plan.approved.has(row.id)) return '<span class="pill ok">approved</span>';
  return row.fixes.length ? '<span class="pill warning">to fix</span>' : '<span class="pill ok">ready</span>';
}

function renderTiles() {
  const rows = plan.rows;
  const clean = rows.filter((row) => !row.fixes.length).length;
  const fixes = rows.reduce((n, row) => n + row.fixes.length, 0);
  el('plan-tiles').innerHTML = [
    tile('', rows.length, 'lessons'),
    tile(clean === rows.length ? 'ok' : 'warning', clean, 'lessons with a clean option list'),
    tile(fixes ? 'warning' : 'ok', fixes, 'sentences to re-option'),
    tile('', rows.reduce((n, row) => n + row.words, 0), 'words'),
    tile('', rows.reduce((n, row) => n + (row.spread?.checks ?? 0), 0), 'quick checks in the spreads'),
  ].join('');
}

function renderRows() {
  const rows = plan.rows;
  el('plan-count').textContent = `${rows.length} lessons · ${plan.approved.size} approved`;
  el('plan-empty').hidden = rows.length > 0;
  el('plan-rows').innerHTML = rows.map((row) => `<tr data-lesson="${esc(row.id)}" class="${plan.open === row.id ? 'on' : ''}">
    <td class="mono">${esc(row.band.toUpperCase())} · Lesson ${row.level}</td>
    <td>${esc(row.title)}</td>
    <td class="mono">${row.words}</td>
    <td>${articleCells(row)}</td>
    <td class="mono">${esc(optionsHint(row))}</td>
    <td class="mono">${row.fixes.length || '—'}</td>
    <td>${stateCell(row)}</td>
  </tr>`).join('');
  el('plan-rows').querySelectorAll('tr').forEach((tr) => {
    tr.addEventListener('click', () => {
      plan.open = plan.open === tr.dataset.lesson ? null : tr.dataset.lesson;
      renderRows();
      renderDetail();
    });
  });
}

function renderDetail() {
  const pane = el('plan-detail');
  const row = plan.rows.find((x) => x.id === plan.open);
  if (!row) {
    pane.innerHTML = `<div class="detail"><div class="block"><span>How to read this</span>
      <p>Each row is one lesson's proposal. <em>Article sets</em> is what the learner has met by the end of that
      lesson: nothing before <span class="mono">${esc(ARTICLE_SETS.indefinite.id)}</span>, then
      <span class="mono">${esc(ARTICLE_SETS.indefinite.label)}</span>, and from
      <span class="mono">${esc(ARTICLE_SETS.definite.id)}</span> on both sets together.</p>
      <p><em>Choices</em> is how many options the band shows. A lesson may only offer options from the sets it has
      taught; the runtime gate (<span class="mono">gateDistractors</span>) enforces the same rule, so a finding
      here can never reach the learner.</p>
      <p><em>Grammar spread</em> counts the lesson's pages in Learn mode: its rule pages and the closing “À toi”
      page, plus the quick checks they ask. Every check may only use words the course has already taught.</p>
      <p>Select a lesson to read its proposal.</p></div></div>`;
    return;
  }
  const approved = plan.approved.has(row.id);
  pane.innerHTML = `<div class="detail">
    <h3>${esc(row.band.toUpperCase())} · Lesson ${row.level} · ${esc(row.title)}</h3>
    <div class="where"><span class="mono">id ${esc(row.id)} · ${row.words} words</span></div>
    <div class="block"><span>Options</span>
      <div>${esc(optionsHint(row))} · article sets known: ${row.known.length ? esc(row.known.join(' · ')) : 'none yet'}</div></div>
    <div class="block"><span>Grammar spread</span>
      ${row.spread ? `<div class="mono">${row.spread.pages} pages · ${row.spread.checks} checks</div>
      <div>${row.spread.pages - 1} rule pages and an “À toi” practice page — ${row.spread.checks} quick checks in all.</div>` : '<div>No spread authored for this lesson yet.</div>'}</div>
    <div class="block"><span>Sentences to re-option (${row.fixes.length})</span>
      ${row.fixes.length ? `<ul class="findings">${row.fixes.map((fix) => `<li class="finding warning">
        <span class="pill rule">${esc(PLAN_RULES[fix.rule] ?? fix.rule)}</span>
        <div class="detail-txt"><span class="mono">${esc(fix.sentence)}</span>${fix.option ? ` <span class="reopt">→ ${esc(fix.option)}</span>` : ''}</div>
      </li>`).join('')}</ul>` : '<div>None: every option is a word this lesson already taught.</div>'}</div>
    <div class="block"><span>Decision</span>
      <button class="btn ${approved ? 'ghost' : 'primary'}" type="button" data-approve>${approved ? 'Undo approval' : 'Approve this lesson'}</button>
    </div>
  </div>`;
  pane.querySelector('[data-approve]')?.addEventListener('click', () => {
    if (approved) plan.approved.delete(row.id);
    else plan.approved.add(row.id);
    renderRows();
    renderDetail();
  });
}

export function renderPlan() {
  const report = window.contentStudio?.state?.report;
  plan.rows = report ? buildPlan(report) : [];
  renderTiles();
  renderRows();
  renderDetail();
}

export function bindPlan() {
  el('plan-reset').addEventListener('click', () => {
    plan.approved.clear();
    plan.open = null;
    renderPlan();
  });
  // Render once the report exists, and again whenever the report is reloaded.
  const warm = () => {
    if (!window.contentStudio?.state?.report) return;
    window.removeEventListener('content-studio:report', warm);
    warm.render = renderPlan;
    renderPlan();
  };
  window.addEventListener('content-studio:report', warm);
  window.contentStudio.plan = { render: renderPlan, warm };
}