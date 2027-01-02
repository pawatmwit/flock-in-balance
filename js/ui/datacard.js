// The data card: Square, Graph, Test, F and Ne.
import { h, clear, $ } from './dom.js';
import { t } from '../strings.js';
import * as charts from '../charts.js';
import { app, lastEntry, censusCounts, sexes, changed, makeTheory } from './app.js';
import { play } from '../audio.js';
import { drawDist, drawResp, drawPO } from '../quant/qcharts.js';
import { q } from '../quant/qapp.js';

export const TABS = ['square', 'graph', 'test', 'fne'];
export const QTABS = ['dist', 'resp', 'po'];
// the views of the part being played: Hardy-Weinberg or quantitative
export const tabsNow = () => (app.mode === 'game' ? ['resp'] : app.mode === 'show' ? ['dist', 'resp'] : app.quant ? QTABS : TABS);
let closed = false, card, tabsEl, body;

export function buildDataCard(onFold) {
  card = clear($('#data'));
  card.setAttribute('aria-label', t('square'));
  tabsEl = h('div', { class: 'dtabs', role: 'tablist' },
    tabsNow().map((k, i) => h('button', { role: 'tab', id: 'tab-' + k, 'data-tab': k, title: `${t(k)} (${i + 1})`, onclick: () => { if (closed) { closed = false; buildDataCard(onFold); onFold(); } setTab(k); } }, t(k))),
    h('button', { class: 'fold', 'aria-label': t(closed ? 'unfold' : 'fold'), title: t(closed ? 'unfold' : 'fold'),
      onclick: () => { closed = !closed; buildDataCard(onFold); drawData(); onFold(); $('#data .fold').focus(); } }, closed ? '+' : '−'));
  body = h('div', { class: 'dbody', role: 'tabpanel' });
  card.classList.toggle('closed', closed);
  card.append(tabsEl, body);
}
export function foldData(on) { closed = on; }
export function setTab(k) {
  app.tab = k;
  if (app.sheet !== 'main') app.sheet = k;
  play('tick', 0, .2);
  changed();
}
// one view of part 2 drawn into another element (phones: under the caption of a show). brief leaves out the tables.
export function drawInto(el, tab, brief) {
  (tab === 'dist' ? drawDist : tab === 'po' ? drawPO : drawResp)(el, { flock: app.flock, lines: q.lines, mask: app.mask, rank: q.rank, genetic: app.showGenetic });
  if (brief) for (const c of [...el.children].slice(1)) c.remove();
}
export function drawData() {
  if (!body || !app.flock || $('#data').hidden) return;
  for (const b of tabsEl.querySelectorAll('[role=tab]')) {
    b.setAttribute('aria-selected', b.dataset.tab === app.tab);
  }
  const scroll = body.scrollTop;
  const focus = body.contains(document.activeElement) ? document.activeElement.dataset.f : null;
  clear(body);
  body.setAttribute('aria-labelledby', 'tab-' + app.tab);
  const chart = h('div');
  if (app.quant) {
    if (!app.flock?.VA0) return; // the flock of part 2 is still being made
    if (!QTABS.includes(app.tab)) app.tab = 'dist';
    body.append(chart);
    if (app.tab === 'dist') drawDist(chart, { flock: app.flock, mask: app.mask, rank: q.rank });
    else if (app.tab === 'resp') {
      drawResp(chart, { flock: app.flock, lines: q.lines, mask: app.mask, genetic: app.showGenetic });
      if (app.mode === 'qlab') body.append(h('label', { class: 'check' }, h('input', { type: 'checkbox', 'data-f': 'gen', checked: !!app.showGenetic, onchange: ev => { app.showGenetic = ev.target.checked; changed(); } }), t('showGenetic')));
    } else drawPO(chart, { flock: app.flock, mask: app.mask });
    backToStep();
    body.scrollTop = scroll;
    if (focus) body.querySelector(`[data-f="${focus}"]`)?.focus();
    return;
  }
  const e = lastEntry();
  if (app.tab === 'square' || app.tab === 'test') {
    if (e.gen > 0) {
      body.append(h('div', { class: 'census' }, h('span', {}, t('genShort', { g: e.gen }) + '. ' + t('census')),
        h('span', { class: 'seg' }, ['adult', 'hatch'].map(c => h('button', { 'data-f': c, 'aria-pressed': app.census === c,
          onclick: () => { app.census = c; changed(); } }, t(c))))));
    } else body.append(h('p', { class: 'small' }, t('genShort', { g: 0 })));
    if (app.census === 'hatch' && !e.hatch && e.gen === 0) app.census = 'adult';
    body.append(chart);
    (app.tab === 'square' ? charts.drawSquare : charts.drawTest)(chart, { counts: censusCounts(), mask: app.mask });
  } else if (app.tab === 'graph') {
    const check = (label, key, after) => h('label', { class: 'check' },
      h('input', { type: 'checkbox', 'data-f': key, checked: app[key], onchange: ev => { app[key] = ev.target.checked; after?.(); changed(); } }), label);
    body.append(chart);
    if (!app.mask.has('p')) body.append(h('div', { class: 'row', style: 'margin:0' }, check(t('shares'), 'shares'),
      app.mode === 'lab' && check(t('theory'), 'showTheory', () => { if (app.showTheory) makeTheory(); })));
    charts.drawGraph(chart, { history: app.flock.history, ghosts: app.ghosts, ghostFrom: app.ghostFrom,
      theory: app.showTheory && app.theory?.path, theoryFrom: app.theory?.from, shares: app.shares, mask: app.mask });
  } else {
    body.append(chart);
    const [m, f] = sexes();
    charts.drawFNe(chart, { entry: e, males: m, females: f, mask: app.mask, family: app.flock.params.mating === 'family' });
  }
  backToStep();
  body.scrollTop = scroll;
  if (focus) body.querySelector(`[data-f="${focus}"]`)?.focus();
}

function backToStep() {
  if (app.mode === 'mission' && app.peek && app.sheet !== 'main') {
    body.append(h('div', { class: 'back-to-step' }, h('button', { class: 'btn main', id: 'b-step', 'data-f': 'step',
      onclick: () => { app.peek = false; app.sheet = 'main'; app.onSheet(); } }, t('backToStep'))));
  }
}
