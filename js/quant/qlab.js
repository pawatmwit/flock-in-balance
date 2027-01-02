// The selection lab: every setting of the quantitative part is open.
import { h, clear, $ } from '../ui/dom.js';
import { t } from '../strings.js';
import * as stats from '../stats.js';
import { app, changed } from '../ui/app.js';
import { q, newQFlock, hatch, selectParents, setParams, addLine, clearLines, setRank, setQFormation } from './qapp.js';
import { TRAITS } from './qsim.js';
import { play } from '../audio.js';
import { state, save } from '../ui/store.js';

let P = { trait: 'weight', h2: 0.4, keepM: 4, keepF: 10, method: 'phenotype', acc: 0.6, dir: 1 };
let runs = 0;
const seed = () => 'qlab:' + Date.now().toString(36) + ':' + runs++;

export async function startQLab() {
  app.quant = true; app.mask = new Set(); app.sheet = 'main'; app.tab = 'dist';
  app.formation = 'line';
  q.rank = P.method === 'gebv' ? 'gebv' : 'phenotype';
  await newQFlock({ ...P }, seed());
  renderQLab();
}
export function stopQLab() {}
// a worksheet link can open the lab on a trait (?open=qlab&trait=eggs)
export function presetQLab(p) {
  if (p.trait && TRAITS[p.trait] && p.trait !== P.trait) { P.trait = p.trait; P.h2 = TRAITS[p.trait].h2; }
}

export async function qlabStep(n = 1, how) {
  if (app.busy || !q.flock) return;
  if (P.method === 'hand' && !q.flock.keep.m.length) {
    const kept = q.flock.birds.filter(b => q.hand.has(b.id));
    if (!kept.some(b => b.sex === 'm') || !kept.some(b => b.sex === 'f')) { renderQLab(t('handNote')); return; }
  }
  await hatch(n, how, P.method);
  keepRun();
  renderQLab();
}

// The last few lab experiments, kept so a lab worksheet can read what the student ran.
const r2 = x => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 100) / 100 : null);
function keepRun() {
  try {
    const f = q.flock;
    if (!f || !f.gen) return;
    if (!f._labId) f._labId = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const h = f.history, runsNow = (state.qruns = Array.isArray(state.qruns) ? state.qruns : []);
    let e = runsNow.find(x => x.id === f._labId);
    if (!e) { e = { id: f._labId, methods: [] }; runsNow.push(e); }
    if (!e.methods.includes(P.method)) e.methods.push(P.method);
    Object.assign(e, { at: Date.now(), trait: f.params.trait, dir: f.params.dir || 1, h2: r2(f.params.h2), keepM: P.keepM, keepF: P.keepF, acc: r2(P.acc),
      gens: f.gen, m0: r2(h[0].meanP), m1: r2(h[h.length - 1].meanP),
      lines: q.lines.map(l => ({ key: l.key, method: l.flock.params.method, gens: l.flock.gen, m0: r2(l.flock.history[0].meanP), m1: r2(l.flock.history[l.flock.history.length - 1].meanP) })) });
    while (runsNow.length > 8) runsNow.shift();
    save();
  } catch (err) { console.warn('keepRun', err.message); }
}

function set(partial) {
  const traitChange = partial.trait && partial.trait !== P.trait;
  Object.assign(P, partial);
  if (traitChange) {
    P.h2 = TRAITS[P.trait].h2;
    newQFlock({ ...P }, seed()).then(() => renderQLab());
    return;
  }
  if ('method' in partial) { q.rank = P.method === 'gebv' ? 'gebv' : 'phenotype'; q.hand = new Set(); q.flock.birds.forEach(b => (b.kept = false)); q.flock.keep = { m: [], f: [] }; }
  setParams({ h2: P.h2, keepM: P.keepM, keepF: P.keepF, acc: P.acc, dir: P.dir, method: P.method === 'hand' ? 'phenotype' : P.method });
  renderQLab();
}

const slider = (id, label, min, max, stepv, value, fmt, on) => h('div', { class: 'ctl' },
  h('label', { for: 'q-' + id }, h('span', {}, label), h('output', { id: 'qo-' + id }, fmt(value))),
  h('input', { type: 'range', id: 'q-' + id, min, max, step: stepv, value, oninput: ev => { $('#qo-' + id).textContent = fmt(+ev.target.value); }, onchange: ev => on(+ev.target.value) }));
const select = (id, label, options, value, on) => h('div', { class: 'ctl' }, h('label', { for: 'q-' + id }, label),
  h('select', { id: 'q-' + id, onchange: ev => on(ev.target.value) }, options.map(([v, l]) => h('option', { value: v, selected: v === value }, l))));

export function renderQLab(warn) {
  if (app.mode !== 'qlab' || !q.flock) return;
  const panel = $('#panel');
  const scroll = panel.dataset.at === 'qlab' ? panel.scrollTop : 0;
  const focus = panel.contains(document.activeElement) ? document.activeElement.id : null;
  clear(panel);
  panel.dataset.at = 'qlab';
  const busy = app.busy > 0;
  const btn = (id, label, fn, cls = '') => h('button', { class: 'btn ' + cls, id: 'b-' + id, onclick: fn, disabled: busy }, label);
  const f = q.flock, sexLimited = f.params.sexLimited;
  const handKept = f.birds.filter(b => q.hand.has(b.id));
  const other = P.method === 'gebv' ? 'phenotype' : 'gebv';
  panel.append(...[
    h('h2', {}, t('qLab')),
    h('p', { class: 'small' }, t('qLabIntro')),
    select('trait', t('c_trait'), [['weight', t('tr_weight')], ['eggs', t('tr_eggs')]], P.trait, v => set({ trait: v })),
    select('method', t('c_method'), ['phenotype', 'gebv', 'random', 'hand'].map(m => [m, t('m_' + m)]), P.method, v => set({ method: v })),
    P.method === 'phenotype' || P.method === 'gebv' ? select('dir', t('c_dir'), [['1', t('dirUp')], ['-1', t('dirDown')]], String(P.dir), v => set({ dir: +v })) : null,
    P.method === 'hand' ? h('p', { class: 'small' }, t('handNote'), ' ', h('b', {}, t('handCount', { m: handKept.filter(b => b.sex === 'm').length, f: handKept.filter(b => b.sex === 'f').length }))) : null,
    h('div', { class: 'row' },
      P.method !== 'hand' ? btn('choose', t('selectB'), () => { selectParents(P.method); renderQLab(); }) : null,
      btn('hatch', t('hatchB'), () => qlabStep(1), 'main'),
      btn('five', t('run5'), () => qlabStep(5, 'jump'), 'small')),
    warn ? h('p', { class: 'warn', role: 'alert' }, warn) : null,
    P.method !== 'hand' ? slider('keepM', t('c_keepM'), 1, 20, 1, P.keepM, String, v => set({ keepM: v })) : null,
    P.method !== 'hand' ? slider('keepF', t('c_keepF'), 1, 20, 1, P.keepF, String, v => set({ keepF: v })) : null,
    slider('h2', t('c_h2'), 0.05, 0.9, 0.05, P.h2, v => stats.fmt(v, 2), v => set({ h2: v })),
    h('p', { class: 'small' }, t('h2Note')),
    slider('acc', t('c_acc'), 0.3, 0.95, 0.05, P.acc, v => stats.fmt(v, 2), v => set({ acc: v })),
    h('p', { class: 'small' }, t('accNote')),
    h('div', { class: 'ctl' }, h('label', {}, t('rankBy')), h('span', { class: 'seg', role: 'group' },
      ['phenotype', 'gebv'].map(r => h('button', { 'aria-pressed': q.rank === r, id: 'q-rank-' + r, onclick: () => { setRank(r); if (app.formation !== 'line') setQFormation('line'); renderQLab(); } }, t(r === 'gebv' ? 'byGebv' : 'byRecord'))))),
    h('div', { class: 'row' },
      f.gen === 0 && !q.lines.length ? btn('control', t('controlB'), () => { addLine('control', 'random', seed()); app.tab = 'resp'; changed(); renderQLab(); }, 'small') : null,
      f.gen === 0 && !q.lines.some(l => l.flock.params.method === other) && P.method !== 'hand' && P.method !== 'random' ? btn('compare', t('compareB'), () => { addLine('compare', other, seed()); app.tab = 'resp'; changed(); renderQLab(); }, 'small') : null,
      f.gen === 0 && !q.pair && P.method === 'phenotype' && !sexLimited ? btn('opposite', t('oppositeB'), () => { addLine('opposite', 'phenotype', seed(), { dir: -P.dir, pair: true, color: '#2e4f86' }); app.tab = 'resp'; changed(); renderQLab(); }, 'small') : null,
      btn('new', t('newFlock'), () => newQFlock({ ...P, method: P.method === 'hand' ? 'phenotype' : P.method }, seed()).then(() => renderQLab()), 'small')),
    q.pair ? h('p', { class: 'small' }, t('oppositeNote')) : null,
    sexLimited ? h('p', { class: 'small' }, t('noRecordM')) : null,
    h('p', { class: 'small' }, t('qLabNext')),
    f.gen >= 200 ? h('p', { class: 'warn' }, t('genLimitQ')) : null].filter(Boolean));
  panel.scrollTop = scroll;
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
