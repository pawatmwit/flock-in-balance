// Runs one mission, one step at a time.
import { deeper, gainPerGeneration } from '../quant/qdeeper.js';
import { drawInto } from './datacard.js';
import { h, clear, $, plain, sleep, announce } from './dom.js';
import { t, T, both } from '../strings.js';
import { state, save, seedCode, missionRecord, missionPoints } from './store.js';
import { Flock, makeRng } from '../sim.js';
import * as sim from '../sim.js';
import * as stats from '../stats.js';
import { app, newFlock, useFlock, advance, bottleneck, setFormation, revealReplicates, runReplicates, clearReplicates, changed, pNow, lastEntry } from './app.js';
import { stage } from './stage.js';
import { controls } from './controls.js';
import { play } from '../audio.js';
import { expandMask } from '../charts.js';
import { q, newQFlock, selectParents, hatch, setQFormation, setRank, addLine, clearLines, setParams } from '../quant/qapp.js';

let run = null; // the mission being played
export const GRADED = ['number', 'numbers', 'choice', 'set'];
export const pointsOf = s => (GRADED.includes(s.type) ? s.points ?? (s.type === 'choice' ? 1 : 2) : 0);
export const maxPoints = m => m.steps.reduce((a, s) => a + pointsOf(s), 0);
const stepId = (s, i) => s.id || `${s.type}-${i}`;

// What a question would give away if the data views stayed open. The mission content names it in
// step.hide; without that only the obvious ids are covered.
// Steps where a view would give the answer away although the content does not say so:
// q can be read as 1 − p, and in some steps another quantity on screen equals the number asked for.
const ALSO = { q: ['p'], mix: ['F'], ratio: ['expected'], takeover: ['ne'] };
function ownHide(step, i) {
  const also = ALSO[stepId(step, i)] || [];
  if (step.hide || also.length) return [...(step.hide || []), ...also];
  if (step.type !== 'number') return [];
  const s = stepId(step, i).toLowerCase();
  if (s === 'p') return ['p'];
  if (/^chi/.test(s)) return ['chi2'];
  if (s === 'ne' || s === 'df') return ['ne'];
  if (/^f(colour|stat|sib|ped)?$/.test(s)) return ['F'];
  return [];
}
// A run, a set of replicate flocks or a step that changes the flock starts a new situation.
const boundary = s => s.type === 'run' || s.type === 'replicates' || (s.type === 'scene' && /newFlock|bottleneck|api\.step/.test(String(s.do)));
// What stays hidden at step i: its own question while open, and whatever the questions that
// follow in the same situation will still ask, so no answer is on screen ahead of its question.
function hidden(steps, i, rec, open = true) {
  const out = open ? [...ownHide(steps[i], i)] : [];
  for (let k = i + 1; k < steps.length && !boundary(steps[k]); k++) {
    if (GRADED.includes(steps[k].type) && !rec.steps[stepId(steps[k], k)]?.done) out.push(...ownHide(steps[k], k));
  }
  return out;
}
const maskAt = (me, open) => expandMask(hidden(me.mission.steps, me.idx, me.rec, open));

// clicks right after a step change are dropped
$('#panel').addEventListener('click', ev => {
  if (run?.lockUntil > performance.now()) { ev.stopPropagation(); ev.preventDefault(); }
}, true);

export async function startMission(mission, ui) {
  const seed = seedCode() + ':' + mission.id;
  const rec = missionRecord(mission.id);
  const me = run = {
    mission, ui, rec, idx: 0, view: 0, steps: [], flocks: 0, over: false,
    ctx: { rng: makeRng(seed), vars: {}, sim, stats,
      get flock() { return app.flock; }, get lang() { return state.lang; } },
    shuffle: makeRng(seed + ':options'), seed,
  };
  app.mask = new Set(); app.showTheory = false; app.shares = false; app.sheet = 'main'; app.showGenetic = false;
  if (mission.kind === 'quant') {
    // part 2: a flock of Leung Hang Khao chickens, standing in a line by weight
    app.quant = true; app.formation = 'line'; app.tab = 'dist'; q.rank = 'phenotype';
    await newQFlock({}, seed + ':start');
  } else {
    app.quant = false; app.formation = 'free'; app.tab = 'square';
    await useFlock(new Flock({}, seed + ':start'));
    stage.formation('free', {});
  }
  if (me !== run) return;
  const at = Math.min(rec.at || 0, mission.steps.length - 1);
  if (at > 0 && !rec.done) offerResume(me, at);
  else await enter(0);
}

function offerResume(me, at) {
  const panel = clear($('#panel'));
  panel.dataset.at = '';
  const title = h('h2', { tabindex: -1, html: T(me.mission.title) });
  panel.append(title, h('p', { class: 'small' }, t('resumeNote')), h('div', { class: 'row' },
    h('button', { class: 'btn main', id: 'b-resume', onclick: () => resume(me, at) }, t('resume', { n: at + 1 })),
    h('button', { class: 'btn', id: 'b-restart', onclick: () => enter(0) }, t('again2'))));
}

// Build the flock of step "at" again by doing the earlier steps without showing them.
async function resume(me, at) {
  clear($('#panel')).append(h('p', { role: 'status' }, t('loading')));
  me.silent = true;
  for (let i = 0; i < at && me === run; i++) {
    await enter(i);
    const s = me.steps[i];
    if (me !== run) return;
    if (s.step.type === 'run' || s.step.type === 'replicates') await runStep(s);
  }
  if (me !== run) return;
  me.silent = false; me.shown = null;
  await enter(at);
  changed();
}
export const current = () => run;
export function stopMission() { run = null; app.mask = new Set(); }

function api(me) {
  const alive = () => me === run;
  // while rebuilding after a reload nothing is animated or waited for
  const quiet = () => me.silent;
  if (me.mission.kind === 'quant') return {
    async newFlock(params) { if (alive()) await newQFlock(params, `${me.seed}:${me.flocks++}`); },
    select(method) { if (alive()) selectParents(method, quiet()); },
    async step(n = 1, speed, method) { if (alive()) await hatch(n, quiet() ? 'jump' : speed, method); },
    async formation(name) { if (!alive()) return; const done = setQFormation(name); if (!quiet()) await done; },
    view(name) { if (!alive()) return; app.tab = name; changed(); },
    rank(r) { if (alive()) setRank(r); },
    genetic(on) { if (alive()) { app.showGenetic = !!on; changed(); } },
    line(method) { if (alive()) addLine(method, method, `${me.seed}:line:${method}`); },
    clearLines() { if (alive()) clearLines(); },
    set(params) { if (alive()) setParams(params); },
    sleep: ms => (quiet() ? Promise.resolve() : sleep(ms)),
  };
  return {
    async newFlock(params) { if (alive()) await newFlock(params, `${me.seed}:${me.flocks++}`); },
    async step(n = 1, speed) { if (alive()) await advance(n, quiet() ? 'jump' : speed); },
    async bottleneck(n) { if (alive()) await bottleneck(n, quiet()); },
    async formation(name) { if (!alive()) return; const done = setFormation(name); if (!quiet()) await done; },
    view(name) { if (!alive()) return; app.tab = name === 'mating' ? 'fne' : name; changed(); },
    async event(name, data) { if (alive() && !quiet()) await stage.event(name, data); },
    set(params) { if (alive()) { app.flock.set(params); changed(); } },
    async replicates(params, n, gens) { if (alive()) await revealReplicates({ ...app.flock.params, counts: null, p0: pNow(), ...params }, `${me.seed}:rep`, n, gens, 0); },
    clearReplicates() { if (alive()) clearReplicates(); },
    census(c) { if (alive()) { app.census = c; changed(); } },
    sleep: ms => (quiet() ? Promise.resolve() : sleep(ms)),
  };
}

const value = (x, ctx) => (typeof x === 'function' ? x(ctx) : x);

// Work out the texts and answers of a step once, when it is first reached.
async function enter(i) {
  const me = run;
  const step = me.mission.steps[i];
  me.idx = me.view = i;
  if (!step) return finish();
  if (!me.silent && !me.rec.done) { me.rec.at = i; save(); }
  const id = stepId(step, i);
  const saved = me.rec.steps[id];
  const s = me.steps[i] = { step, id, tries: saved?.tries || 0, hints: 0, selected: null, values: {}, marks: {},
    resolved: false, replay: !!saved?.done, ok: saved?.ok, busy: false, ran: false };
  app.mask = maskAt(me, !saved?.done);
  if (app.mask.has('p') && app.formation === 'square') setFormation('free');
  changed();
  try {
    if (step.type === 'scene') {
      s.text = value(step.text, me.ctx);
      s.busy = true; render();
      await step.do?.(me.ctx, api(me));
      s.busy = false; s.resolved = true;
    } else {
      s.text = value(step.text, me.ctx);
      if (step.type === 'number') s.answer = value(step.answer, me.ctx);
      if (step.type === 'numbers') s.fields = step.fields.map(f => ({ ...f, answer: value(f.answer, me.ctx) }));
      if (step.type === 'choice' || step.type === 'predict') {
        if (step.type === 'choice') s.answer = value(step.answer, me.ctx);
        s.order = step.options.map((_, k) => k);
        if (step.shuffle) for (let k = s.order.length - 1; k > 0; k--) { const j = Math.floor(me.shuffle() * (k + 1)); [s.order[k], s.order[j]] = [s.order[j], s.order[k]]; }
      }
    }
  } catch (e) {
    console.error('mission step', me.mission.id, id, e);
    s.busy = false; s.resolved = true; s.text = s.text || both('missing');
  }
  if (me !== run) return;
  if (step.type === 'info') s.resolved = true;
  if (saved?.done) restore(me, s, saved);
  if (step.type === 'predict' && saved) { s.selected = saved.val; s.resolved = true; s.then = value(step.then, me.ctx); }
  render();
}

// a question answered before: show the first result again
function restore(me, s, saved) {
  s.resolved = true;
  if (s.step.type === 'choice') s.selected = saved.val;
  if (s.step.type === 'set' && saved.val) { app.flock.set(saved.val); changed(); }
  if (s.step.type === 'number' || s.step.type === 'numbers') s.values = saved.val || {};
  if (s.step.explain) s.explain = value(s.step.explain, me.ctx);
}

function record(s, extra) {
  const me = run;
  const r = me.rec.steps[s.id] || { type: s.step.type, n: me.steps.indexOf(s) + 1, given: [], max: pointsOf(s.step), points: 0 };
  Object.assign(r, { tries: s.tries, q: { en: plain(s.text.en), th: plain(s.text.th) } }, extra);
  me.rec.steps[s.id] = r;
  save();
  return r;
}

export function parseNumber(str, pct, answer) {
  let x = String(str).trim().replace(/[๐-๙]/g, d => d.charCodeAt(0) - 0x0e50).replace(/−/g, '-').replace(/\s/g, '');
  const percent = x.endsWith('%');
  if (percent) x = x.slice(0, -1);
  if (Math.abs(answer) >= 1000) x = x.replace(/,(?=\d{3}(\D|$))/g, '');
  x = x.replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(x)) return null;
  let v = +x;
  if (percent) v /= 100;
  else if (pct && Math.abs(answer) <= 1 && v > 1) v /= 100;
  return v;
}
export function showNumber(x, tol) {
  if (Number.isInteger(+x.toFixed(9))) return stats.fmt(x, 0);
  const d = tol > 0 ? Math.min(4, Math.max(2, Math.ceil(-Math.log10(tol) - 1e-9))) : 3;
  return stats.fmt(x, d).replace(/(\.\d\d\d*?)0+$/, '$1');
}
// steps asked "as a percent": show values that way everywhere
const asPercent = (step, id) => step.unit === '%' || (step.pct && id === 'df');
const percent = v => stats.fmt(v * 100, 1) + '%';
const close = (v, ans, tol) => v !== null && Math.abs(v - ans) <= (tol || 0) + 1e-9;

// one try of a graded step
function grade(s, ok, given, answer, val) {
  s.tries++;
  const max = pointsOf(s.step);
  const done = ok || s.tries >= 2;
  const points = ok ? (s.tries === 1 ? max : max / 2) : 0;
  const prev = run.rec.steps[s.id]?.given || [];
  record(s, { done, ok, points, answer, val, given: [...prev, given] });
  if (done) {
    s.resolved = true; s.ok = ok;
    if (s.step.explain) s.explain = value(s.step.explain, run.ctx);
    app.mask = maskAt(run, false);
    changed();
    play(ok ? 'dish' : 'almost', 0, .3);
  } else {
    s.hints = Math.max(s.hints, 1);
    play('wood', 0, .3);
  }
  announce(ok ? t('right') : done ? t('shownNow') : t('again'));
}

function check(s) {
  const step = s.step;
  s.warn = null;
  if (step.type === 'number') {
    const v = parseNumber(s.values[0] ?? '', step.pct, s.answer);
    if (v === null) { s.warn = 'needNumber'; return render(); }
    const pc = asPercent(step, s.id);
    const a = pc ? percent(s.answer) : showNumber(s.answer, step.tol), typed = pc ? percent(v) : s.values[0];
    grade(s, close(v, s.answer, step.tol), { en: typed, th: typed }, { en: a, th: a }, { ...s.values });
  } else if (step.type === 'numbers') {
    const vs = s.fields.map(f => parseNumber(s.values[f.id] ?? '', f.pct ?? step.pct, f.answer));
    if (vs.includes(null)) { s.warn = 'needNumber'; return render(); }
    s.fields.forEach((f, k) => { s.marks[f.id] = close(vs[k], f.answer, f.tol); });
    const line = fn => ({ en: s.fields.map(f => `${plain(f.label.en)}: ${fn(f)}`).join('; '), th: s.fields.map(f => `${plain(f.label.th)}: ${fn(f)}`).join('; ') });
    grade(s, s.fields.every(f => s.marks[f.id]), line(f => s.values[f.id]), line(f => showNumber(f.answer, f.tol)), { ...s.values });
  } else if (step.type === 'choice') {
    if (s.selected === null) { s.warn = 'needChoice'; return render(); }
    const text = k => ({ en: plain(step.options[k].en), th: plain(step.options[k].th) });
    grade(s, s.selected === s.answer, text(s.selected), text(s.answer), s.selected);
  } else if (step.type === 'set') {
    const ok = !!step.check(run.ctx);
    const P = app.flock.params, val = {};
    const keys = step.controls.flatMap(c => (c === 'mating' ? ['mating', 'strength'] : [c]));
    for (const k of keys) val[k] = Array.isArray(P[k]) ? [...P[k]] : P[k];
    const txt = lang => keys.map(k => `${k === 'w' ? 'w' : both('c_' + k)[lang]}: ${Array.isArray(P[k]) ? P[k].join(', ') : P[k]}`).join('; ');
    grade(s, ok, { en: txt('en'), th: txt('th') }, null, val);
  }
  render();
}

function predict(s, k) {
  s.selected = k; s.resolved = true; s.tries = 1;
  s.then = value(s.step.then, run.ctx);
  const o = s.step.options[k];
  record(s, { done: true, points: 0, max: 0, val: k, given: [{ en: plain(o.en), th: plain(o.th) }] });
  play('tick');
  render();
}

// What the student's own flock did in a run, kept with the mission so a lab worksheet can show it.
function snapshot() {
  const f = app.flock;
  if (!f) return null;
  if (app.quant) return { g: f.gen, m: f.history[f.history.length - 1]?.meanP, lines: q.lines.map(l => ({ key: l.key, m: l.flock.history[l.flock.history.length - 1]?.meanP })) };
  const e = lastEntry();
  return { g: f.gen, p: e.p, c: e.counts ? [...e.counts] : null, n: f.birds.length };
}
function observe(me, s, before) {
  try {
    const f = app.flock, after = snapshot();
    const round = (x, d = 4) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : null);
    let o;
    if (s.step.type === 'replicates') {
      const finals = app.ghosts.map(g => round(g.p[g.p.length - 1]));
      o = { kind: 'rep', n: finals.length, gens: s.step.gens || 30, finals,
        fixed: finals.filter(x => x >= 1).length, lost: finals.filter(x => x <= 0).length };
    } else if (app.quant) {
      const hist = f.history.slice(before?.g ?? 0).map(e => ({ g: e.gen, m: round(e.meanP, 2), S: round(e.S, 2), R: round(e.R, 2) }));
      o = { kind: 'q', trait: f.params.trait, h2: f.params.h2, g0: before?.g, g1: after.g, m0: round(before?.m, 2), m1: round(after.m, 2), hist,
        lines: q.lines.map((l, k) => ({ key: l.key, method: l.flock.params.method, m0: round(before?.lines?.[k]?.m ?? l.flock.history[0]?.meanP, 2), m1: round(l.flock.history[l.flock.history.length - 1]?.meanP, 2) })) };
    } else {
      o = { kind: 'run', g0: before?.g, g1: after.g, p0: round(before?.p), p1: round(after.p), c1: after.c, n1: after.n };
    }
    me.rec.obs = me.rec.obs || {};
    me.rec.obs[s.id] = o;
    save();
  } catch (e) { console.warn('observe', e.message); }
}

async function runStep(s) {
  const me = run, step = s.step;
  const before = snapshot();
  s.busy = true; s.ran = true; render();
  // on a phone the graph is not on screen, so it takes the sheet until the student goes back
  if (app.quant) {
    if (!me.silent && (step.gens > 1 || app.tab === 'resp')) { app.tab = 'resp'; me.ui.peek(); }
  } else if (!me.silent && (step.type === 'replicates' || app.tab === 'graph' || (app.tab === 'square' && !app.mask.size && step.gens > 5))) me.ui.peek();
  try {
    if (app.quant) {
      await hatch(step.gens || 1, me.silent ? 'jump' : step.speed, step.method);
    } else if (step.type === 'run') {
      if (app.tab === 'square' && app.mask.size === 0 && step.gens > 5) app.tab = 'graph';
      await advance(step.gens || 1, me.silent ? 'jump' : step.speed);
    } else {
      app.tab = 'graph'; changed();
      const params = value(step.params, me.ctx) || {};
      const args = [{ ...app.flock.params, counts: null, p0: pNow(), ...params }, `${me.seed}:rep:${s.id}`, step.flocks || 10, step.gens || 30, 0];
      if (me.silent) runReplicates(...args); else await revealReplicates(...args);
    }
    if (me !== run) return;
    observe(me, s, before);
    s.after = value(step.after, me.ctx);
  } catch (e) { console.error(e); }
  s.busy = false; s.resolved = true;
  render();
}

// "Go deeper": closed at first, no points, not recorded
function deeperParts(me) {
  const list = deeper[me.mission.id];
  if (!list) return [];
  me.deep ||= {};
  return [h('h3', {}, t('deeper')), h('p', { class: 'small' }, t('deeperNote')), ...list.map((d, i) => {
    const s = (me.deep[i] ||= { open: false, done: false, busy: false, r: 0.45, L: 1 });
    const body = [html(d.text)];
    if (d.calc) {
      const out = h('p', { role: 'status' });
      const say = () => { const g = gainPerGeneration(s.r); out.textContent = t('dOut', { g: stats.fmt(g, 1), y: stats.fmt(g / s.L, 1) }); };
      const sl = (key, label, min, max, step, d2) => { const o = h('output', {}, stats.fmt(s[key], d2)); return h('div', { class: 'ctl' }, h('label', { for: 'd-' + key }, h('span', {}, label), o),
        h('input', { type: 'range', id: 'd-' + key, min, max, step, value: s[key], oninput: ev => { s[key] = +ev.target.value; o.textContent = stats.fmt(s[key], d2); say(); } })); };
      say();
      body.push(sl('r', t('dAcc'), 0.1, 0.95, 0.05, 2), sl('L', t('dL'), 0.5, 7, 0.5, 1), out);
    }
    if (d.button) body.push(h('div', { class: 'row' }, h('button', { class: 'btn small', id: 'b-deep-' + i, disabled: s.busy, html: `<span>${T(d.button)}</span>`, onclick: async () => {
      s.busy = true; render();
      try { await d.do(me.ctx, api(me)); } catch (e) { console.error('deeper', e); }
      s.busy = false; s.done = true;
      if (me === run) render();
    } })));
    if (s.done && !s.busy) body.push(html(d.after(me.ctx)));
    const chart = s.done && d.see && innerWidth < 900 ? h('div') : null;
    if (chart) { body.push(chart); requestAnimationFrame(() => { if (chart.isConnected) drawInto(chart, d.see, true); }); }
    return h('details', { class: 'group deeper', open: s.open, ontoggle: ev => { s.open = ev.currentTarget.open; } }, h('summary', {}, h('span', { class: 'name', html: T(d.title) })), h('div', {}, ...body));
  })];
}

function finish() {
  const me = run;
  me.over = true; me.idx = me.view = me.mission.steps.length;
  app.mask = expandMask([]);
  if (!me.rec.done) play('win', 0, .3);
  me.rec.done = true; save();
  changed();
  render();
}

// Space bar and Enter: press the main button of the step.
export function primary() { $('#panel .btn.main:not(:disabled)')?.click(); }

const html = (x, cls = 'text') => h('div', { class: cls, html: T(x) });

function stepBody(s, past) {
  const step = s.step, out = [html(s.text)];
  const note = (cls, ...kids) => h('div', { class: 'note ' + cls }, ...kids);
  const saved = run.rec.steps[s.id];
  const graded = GRADED.includes(step.type);
  if (s.replay && graded) out.push(h('p', { class: 'small' }, t('reopened')));

  if (step.type === 'number' || step.type === 'numbers') {
    const fields = step.type === 'number' ? [{ id: 0, label: null, answer: s.answer, tol: step.tol }] : s.fields;
    for (const f of fields) {
      const mark = s.resolved ? (close(parseNumber(s.values[f.id] ?? '', f.pct ?? step.pct, f.answer), f.answer, f.tol) ? 'right' : 'wrong')
        : s.tries && s.marks[f.id] !== undefined ? (s.marks[f.id] ? 'right' : 'wrong') : '';
      const input = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', id: 'in-' + f.id, class: mark, value: s.values[f.id] ?? '', disabled: s.resolved || past,
        oninput: ev => { s.values[f.id] = ev.target.value; }, onkeydown: ev => { if (ev.key === 'Enter') { ev.preventDefault(); check(s); } } });
      out.push(h('div', { class: 'field' }, h('label', { for: 'in-' + f.id, html: f.label ? T(f.label) : step.unit ? T(step.unit) || step.unit : t('answer') }), input));
    }
  }
  if (step.type === 'choice' || step.type === 'predict') {
    out.push(h('div', { class: 'opts', role: 'group' }, s.order.map(k => {
      let cls = 'opt';
      if (step.type === 'choice' && s.resolved) cls += k === s.answer ? ' right' : k === s.selected ? ' wrong' : '';
      return h('button', { class: cls, 'aria-pressed': s.selected === k, disabled: s.resolved || past, html: T(step.options[k]),
        onclick: () => { if (step.type === 'predict') return predict(s, k); s.selected = k; s.warn = null; render(); $(`#panel .opt[aria-pressed=true]`)?.focus(); } });
    })));
  }
  if (step.type === 'set') {
    const box = h('div');
    const draw = () => clear(box).append(...controls(step.controls, () => app.flock.params, p => { app.flock.set(p); changed(); draw(); }).filter(Boolean));
    draw();
    if (s.resolved || past) box.inert = true;
    out.push(box);
  }

  if (graded && past && s.explain) out.push(html(s.explain));
  if (graded && !past) {
    if (s.hints) for (const hint of (step.hints || []).slice(0, s.hints)) out.push(note('', h('div', { html: T(value(hint, run.ctx)) })));
    if (s.warn) out.push(h('p', { class: 'warn', role: 'alert' }, t(s.warn)));
    if (!s.resolved && s.tries) out.push(note('try', t('again')));
    if (s.resolved && saved) {
      out.push(note(saved.ok ? 'good' : 'try',
        h('b', {}, saved.ok ? t('right') : t('shownNow')),
        saved.answer && !saved.ok ? h('div', {}, t('correctIs') + ': ' + T(saved.answer)) : null,
        h('div', { class: 'small' }, `${saved.points} / ${saved.max} ${t('points')}`)));
      if (s.explain) out.push(html(s.explain));
    }
  }
  if (step.type === 'predict' && s.resolved) {
    out.push(h('p', { class: 'small' }, t('recorded')));
    if (s.then) out.push(html(s.then));
  }
  if ((step.type === 'run' || step.type === 'replicates') && !past) {
    if (!s.ran || s.busy) out.push(h('div', { class: 'row' }, h('button', { class: 'btn main', disabled: s.busy, onclick: () => runStep(s) }, step.button ? h('span', { html: T(step.button) }) : t('nextGen'))));
    if (s.busy) out.push(h('p', { class: 'small', role: 'status' }, t('running')));
  }
  if (s.after && !s.busy) out.push(html(s.after));
  return out;
}

export function render() {
  const me = run;
  if (!me || me.silent) return;
  const panel = $('#panel'), { mission } = me, steps = mission.steps;
  // a double click must not answer the step that has just appeared
  if (me.stepShown !== me.idx) { me.stepShown = me.idx; me.lockUntil = performance.now() + 300; }
  const number = me.ui.missions.indexOf(mission) + 1;
  const dots = h('ol', { class: 'dots', 'aria-label': `${Math.min(me.view + 1, steps.length)} / ${steps.length}` },
    steps.map((_, i) => h('li', { class: i === me.view ? 'now' : i < me.idx ? 'past' : '', 'aria-hidden': 'true' })));
  const title = h('h2', { tabindex: -1, html: T(mission.title) });
  const head = [h('div', { class: 'mhead' }, title, h('span', { class: 'small' }, `${number} / ${me.ui.missions.length}`)), dots];
  const keep = panel.dataset.at === mission.id + me.view ? panel.scrollTop : 0;
  const focusId = panel.contains(document.activeElement) ? document.activeElement.id : null;
  clear(panel);
  panel.dataset.at = mission.id + me.view;

  if (me.over && me.view >= steps.length) {
    const next = me.ui.missions[number % me.ui.missions.length];
    panel.append(...head, h('h3', {}, t('whyTitle')), html(value(mission.why, me.ctx)),
      me.ui.more?.[mission.id] ? h('details', { class: 'group' }, h('summary', {}, h('span', { class: 'name' }, t('readMore'))), html(me.ui.more[mission.id])) : null,
      ...deeperParts(me),
      h('h3', {}, t('takeaway')), h('div', { class: 'takeaway', html: T(value(mission.takeaway, me.ctx)) }),
      h('p', {}, `${t('score')}: ${missionPoints(mission.id)} / ${maxPoints(mission)}`),
      h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: () => me.ui.open(next) }, t('nextMission')),
        h('button', { class: 'btn', onclick: () => me.ui.list() }, t('toList')),
        h('button', { class: 'btn', onclick: () => me.ui.result() }, t('result'))),
      h('div', { class: 'row' }, h('button', { class: 'link', onclick: () => { me.view = steps.length - 1; render(); } }, t('back')),
        h('button', { class: 'link', onclick: () => me.ui.open(mission) }, t('again2'))));
  } else {
    const s = me.steps[me.view];
    if (!s?.text) return;
    const past = me.view < me.idx;
    if (me.view === 0 && mission.goal) head.push(html(value(mission.goal, me.ctx), 'goal text'));
    const body = h('div', { class: past ? 'past-view' : '' }, stepBody(s, past));
    const row = h('div', { class: 'row' });
    const graded = GRADED.includes(s.step.type);
    if (past) row.append(h('button', { class: 'btn main', onclick: () => { me.view++; render(); } }, t('forward')));
    else {
      if (graded && !s.resolved) {
        row.append(h('button', { class: 'btn main', onclick: () => check(s) }, t('check')));
        if (s.step.hints?.length > s.hints) row.append(h('button', { class: 'btn', onclick: () => { s.hints++; render(); } }, t('hint')));
      } else if (s.resolved || s.busy) {
        row.append(h('button', { class: 'btn main', disabled: s.busy, onclick: () => enter(me.idx + 1) }, s.step.next ? h('span', { html: T(s.step.next) }) : t('next')));
      }
    }
    if (me.view > 0) row.append(h('button', { class: 'link', onclick: () => { me.view--; render(); } }, t('back')));
    panel.append(...head, body, row);
  }
  panel.scrollTop = keep;
  if (!keep && me.shown !== mission.id + me.view) {
    // a new step: put the focus on its first field or on the title, without a pop up keyboard on phones
    const field = matchMedia('(pointer:fine)').matches && $('input[type=text]:not(:disabled)', panel);
    if (me.shown) (field || title).focus({ preventScroll: true });
  } else if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  me.shown = mission.id + me.view;
}
