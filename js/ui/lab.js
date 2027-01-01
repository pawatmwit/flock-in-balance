// The free lab: five assumptions, each kept or broken.
import { h, clear, $, sleep } from './dom.js';
import { t, T } from '../strings.js';
import * as stats from '../stats.js';
import { DEFAULTS } from '../sim.js';
import { app, newFlock, advance, bottleneck, revealReplicates, clearReplicates, changed, makeTheory, lastEntry, sexes, setFormation } from './app.js';
import { controls } from './controls.js';
import { play } from '../audio.js';

const PRESETS = {
  balance: { N: 1000, roosters: 500 }, small: { N: 20, roosters: 10 }, few: { N: 200, roosters: 3 },
  hawk: { N: 400, roosters: 200, w: [1, .8, .4] }, blue: { w: [0, 1, 0] }, nb: { p0: .1, m: .1, pm: .9 },
  colour: { N: 400, roosters: 200, mating: 'colour' }, family: { N: 100, roosters: 50, mating: 'family' }, half: { counts: [100, 0, 100], roosters: 100 },
};
const fresh = () => ({ ...DEFAULTS, w: [...DEFAULTS.w] });
let P = fresh(), preset = '', playing = false, speed = 'medium', survivors = 8, runs = 0;
const open = new Set();
const seed = () => 'lab:' + Date.now().toString(36) + ':' + runs++;

export function labParams() { return P; }
let texts = [];
export async function startLab(assumptionTexts) {
  texts = assumptionTexts || [];
  playing = false;
  app.mask = new Set(); app.sheet = 'main'; app.formation = 'free';
  await newFlock(P, seed());
  await setFormation('free');
  renderLab();
}
export function stopLab() { playing = false; }

function set(partial) {
  Object.assign(P, partial);
  preset = '';
  if (partial.N !== undefined && partial.roosters === undefined) P.roosters = Math.round(P.N * app.flock.params.roosters / app.flock.params.N);
  const { p0, counts, ...live } = partial;
  if (Object.keys(live).length) {
    app.flock.set({ ...live, ...(partial.N !== undefined ? { roosters: P.roosters } : {}) });
    // keep the settings in step with what the engine made of them
    const q = app.flock.params;
    Object.assign(P, { N: q.N, roosters: q.roosters });
    app.since = app.flock.gen;
    if (app.showTheory) makeTheory();
  }
  clearReplicates();
  renderLab();
}
const restart = async () => { playing = false; const { counts, ...rest } = P; await newFlock(preset === 'half' ? P : rest, seed()); renderLab(); };

function usePreset(k) {
  P = { ...fresh(), ...structuredClone(PRESETS[k]) };
  preset = k; playing = false;
  newFlock(P, seed()).then(renderLab);
}

async function playLoop() {
  playing = !playing;
  renderLab();
  const me = app.epoch;
  while (playing && app.mode === 'lab' && me === app.epoch && app.flock.gen < 2000) {
    await advance(1, speed === 'slow' ? 'full' : speed === 'medium' ? 'quick' : 'jump');
    await sleep(speed === 'fast' ? 140 : speed === 'medium' ? 250 : 500);
  }
  if (playing) { playing = false; renderLab(); }
}
export async function labStep(n = 1, how) {
  if (app.busy || playing) return;
  await advance(n, how);
  renderLab();
}

function assumptions() {
  const q = app.flock.params;
  const [m, f] = sexes();
  const ne = stats.Ne(q.roosters, q.N - q.roosters);
  const sel = q.w.some(x => x !== q.w[0]) || q.w[0] === 0;
  return [
    { key: 'aSize', id: 'large', names: ['N', 'roosters'], state: ne >= 500 ? 'nearly' : 'broken', note: h('p', { class: 'small' }, (q.mating === 'family' ? '' : `Ne = ${stats.fmt(ne, ne < 100 ? 1 : 0)}. `) + t('driftNote')) },
    { key: 'aSel', id: 'selection', names: ['w'], state: sel ? 'broken' : 'kept' },
    { key: 'aMut', id: 'mutation', names: ['u', 'v'], state: q.u || q.v ? 'broken' : 'kept' },
    { key: 'aMig', id: 'migration', names: ['m', 'pm'], state: q.m && q.mating !== 'family' ? 'broken' : 'kept' },
    { key: 'aMate', id: 'random', names: ['mating', 'strength'], state: q.mating === 'random' || (q.mating === 'colour' && !q.strength) ? 'kept' : 'broken' },
  ];
}

export function renderLab() {
  if (app.mode !== 'lab') return;
  const panel = $('#panel');
  const scroll = panel.dataset.at === 'lab' ? panel.scrollTop : 0;
  const focus = panel.contains(document.activeElement) ? document.activeElement.id : null;
  clear(panel);
  panel.dataset.at = 'lab';
  const btn = (id, label, fn, cls = '') => h('button', { class: 'btn ' + cls, id: 'b-' + id, onclick: fn, disabled: app.busy > 0 && !playing && id !== 'reset' && id !== 'new' }, label);
  const groups = assumptions().map(g => {
    const d = h('details', { class: 'group', open: open.has(g.key), ontoggle: ev => { ev.target.open ? open.add(g.key) : open.delete(g.key); } },
      h('summary', { id: 'g-' + g.key }, h('span', { class: 'name', html: T(texts.find(a => a.id === g.id)?.name) || t(g.key) }), h('span', { class: 'state' + (g.state === 'broken' ? ' broken' : '') }, t(g.state))),
      h('p', { class: 'small', html: T(texts.find(a => a.id === g.id)?.breaks) }),
      controls(g.names, () => P, set).filter(Boolean), g.note);
    return d;
  });
  panel.append(...[
    h('h2', {}, t('freeLab')),
    h('p', { class: 'small' }, t('labIntro')),
    h('div', { class: 'row' }, btn('one', t('nextGen'), () => labStep(1), 'main'), h('button', { class: 'btn', id: 'b-play', 'aria-pressed': playing, onclick: playLoop }, playing ? t('pauseB') : t('playB'))),
    h('div', { class: 'row' }, btn('ten', t('run10'), () => labStep(10, 'jump'), 'small'), btn('fifty', t('run50'), () => labStep(50, 'jump'), 'small'),
      h('label', { class: 'small', for: 'c-speed' }, t('speed')),
      h('select', { id: 'c-speed', class: 'btn small', onchange: ev => { speed = ev.target.value; } }, ['slow', 'medium', 'fast'].map(s => h('option', { value: s, selected: s === speed }, t(s))))),
    h('div', { class: 'ctl' }, h('label', { for: 'c-preset' }, t('presets')),
      h('select', { id: 'c-preset', onchange: ev => ev.target.value && usePreset(ev.target.value) }, h('option', { value: '' }, t('choose')),
        Object.keys(PRESETS).map(k => h('option', { value: k, selected: k === preset }, t('pr_' + k))))),
    ...groups,
    h('div', { style: 'margin-top:12px' }, controls(['p0'], () => P, set)),
    h('div', { class: 'row' }, btn('new', t('newFlock'), restart, 'small'), btn('reset', t('reset'), () => { P = fresh(); preset = ''; restart(); }, 'small')),
    h('div', { class: 'row' },
      btn('reps', t('reps'), async () => {
        playing = false; app.tab = 'graph'; if (app.sheet !== 'main') app.sheet = 'graph';
        const e = lastEntry();
        changed();
        await revealReplicates({ ...app.flock.params, counts: [...e.counts], N: e.N }, seed(), 10, 50, e.gen);
      }, 'small'),
      app.ghosts.length ? btn('clear', t('clearReps'), () => { clearReplicates(); renderLab(); }, 'small') : null),
    h('div', { class: 'ctl' }, h('label', { for: 'c-surv' }, h('span', {}, t('survivors')), h('output', { id: 'o-surv' }, String(survivors))),
      h('input', { type: 'range', id: 'c-surv', min: 2, max: 50, value: survivors, oninput: ev => { survivors = +ev.target.value; $('#o-surv').textContent = survivors; } })),
    h('div', { class: 'row' }, btn('flood', t('flood'), async () => { playing = false; await bottleneck(survivors); renderLab(); }, 'small')),
    h('p', { class: 'small' }, t('labNext')),
    app.flock.gen >= 2000 ? h('p', { class: 'warn' }, t('genLimit')) : null,
    lastEntry().event === 'extinct' ? h('p', { class: 'warn' }, t('extinct')) : null].filter(Boolean));
  panel.scrollTop = scroll;
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
