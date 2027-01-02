// The play state of the quantitative part: one flock of Leung Hang Khao chickens (and maybe lines beside it
// for comparison), what the dish shows, and the calls that select parents and hatch chicks.
import { QFlock, twin } from './qsim.js';
import { app, changed } from '../ui/app.js';
import { stage } from '../ui/stage.js';
import { play } from '../audio.js';
import { sleep, reduced } from '../ui/dom.js';

export const BREED = 'leung';
export const q = {
  flock: null,       // the flock on the dish
  lines: [],         // [{ flock, key }] lines run beside it from the same founders (drawn in the Response view)
  rank: 'phenotype', // what the birds line up by: phenotype | gebv
  pair: null,        // a second flock shown in the yard together with the main one (heavy and light lines)
  label: null,       // name of the main flock in the Response graph, {en, th}
  hand: new Set(),   // ids kept by hand in the lab
  chick: 0,          // index of the breed's chick model in the scene
  ready: false,
  seed: 'q',
  runs: 0,
};
const data = new Map(); // bird id -> the object the scene draws

// the breed's birds are loaded the first time the quantitative part opens
let waiting = false;
async function breed() {
  if (q.ready || stage.flat) return;
  if (!stage.ready) {
    // opened from a link before the 3D picture was up: fetch the breed afterwards and show the flock again
    if (!waiting) {
      waiting = true;
      stage.whenReady.then(async () => {
        waiting = false;
        await breed();
        if (!q.ready || !q.flock || app.flock !== q.flock) return;
        data.clear();
        stage.setBirds(sceneBirds());
        await stage.formation(app.formation, {});
      });
    }
    return;
  }
  try { q.chick = await stage.scene.useBreed(BREED); q.ready = true; } catch (e) { console.warn('breed', e.message); }
}

// the value a bird stands by in the line, or null
export function valueOf(b, rank = q.rank) {
  return rank === 'gebv' ? b.gebv : b.P;
}

// class width for the living histogram: half a phenotypic SD of the founders, or one class per gene step in the demo
function bins(flock) {
  const P = flock.params;
  const vals = flock.birds.map(b => valueOf(b)).filter(v => v !== null);
  if (!vals.length) return { nb: 1, bin: () => -1 };
  if (P.demoSpan) {
    const step = flock.a, lo = P.mean - P.demoSpan;
    const nb = 2 * P.loci + 1;
    return { nb, bin: v => Math.round((v - lo) / step) };
  }
  const w = (q.rank === 'gebv' ? Math.sqrt(flock.VA0) * P.acc : P.sd) * 0.5;
  const m = vals.reduce((s, x) => s + x, 0) / vals.length;
  if (q.pair && q.pair !== flock) { // two lines in one yard: whole SD classes around the founders' mean
    const W = 0.75 * P.sd, n2 = 15, lo2 = P.mean - (n2 / 2) * W;
    return { nb: n2, bin: v => Math.max(0, Math.min(n2 - 1, Math.floor((v - lo2) / W))) };
  }
  const nb = 13, lo = (Math.round(m / w) - 6) * w; // edges on multiples of w, as in the Flock card
  return { nb, bin: v => Math.max(0, Math.min(nb - 1, Math.floor((v - lo) / w))) };
}

// the scene's picture of each bird, kept as the same object for the same bird
export function sceneBirds(flock = q.flock) {
  const { nb, bin } = bins(flock);
  const P = flock.params, m0 = flock.history[0].meanP;
  const all = [flock, q.pair].filter(Boolean);
  return all.flatMap(one => { const anyKept = one.birds.some(b => b.kept); return one.birds.map(b => {
    let d = data.get(b.id);
    if (!d) { d = { id: b.id, sex: b.sex, g: 0, a: [0, 0], kind: BREED, q: b }; data.set(b.id, d); }
    d.chick = q.chick;
    const v = valueOf(b);
    d.bin = v === null ? -1 : bin(v);
    d.nbins = nb;
    d.dim = anyKept && !b.kept;
    // a heavier bird is drawn bigger (about 11 % per SD), so the flock visibly grows under selection
    d.size = P.trait === 'weight' && b.P !== null ? Math.max(0.72, Math.min(1.5, 1 + 0.9 * (b.P - m0) / m0)) : 1;
    return d;
  }); });
}
function forgetOld() {
  const alive = new Set([...q.flock.birds, ...(q.pair?.birds || [])].map(b => b.id));
  for (const id of data.keys()) if (!alive.has(id)) data.delete(id);
}

export function redraw() {
  if (!q.flock) return;
  sceneBirds();
  stage.scene?.refresh?.();
  changed();
}

export async function useQFlock(flock) {
  app.epoch++;
  q.flock = flock; q.lines = []; q.pair = null; q.label = null; q.hand = new Set();
  app.flock = flock; app.busy = 0;
  await breed();
  data.clear();
  stage.setBirds(sceneBirds());
  await stage.formation(app.formation, {});
  changed();
}
export async function newQFlock(params, seed) {
  await useQFlock(new QFlock(params, seed));
}

export async function setQFormation(name) {
  app.formation = name;
  changed();
  await stage.formation(name, {});
}

export function setRank(rank) {
  q.rank = rank;
  redraw();
}

// keep parents. method: phenotype | gebv | random | hand
export function selectParents(method, quiet) {
  const f = q.flock;
  f.select(method, method === 'hand' ? q.hand : null);
  q.pair?.select(q.pair.params.method);
  if (!quiet) play('pop', 0, 0.25);
  redraw();
  return f.keep;
}

// a line beside the main one from the same founders, selected its own way
// opts: dir -1 keeps the lowest birds, label and color for the graph, pair true shows the line in the yard too
export function addLine(key, method, seed, opts = {}) {
  const f = q.flock;
  const line = { key, flock: twin(f, method, seed), label: opts.label, color: opts.color };
  if (opts.dir) line.flock.params.dir = opts.dir;
  q.lines.push(line);
  if (opts.pair) { q.pair = line.flock; stage.setBirds(sceneBirds()); stage.formation(app.formation, {}); }
  changed();
  return line;
}
export function clearLines() { q.lines = []; q.pair = null; changed(); }

// Hatch n generations. Each generation the parents are chosen by `method` unless they are kept already.
export async function hatch(n = 1, speed, method) {
  const epoch = app.epoch, f = q.flock;
  speed = reduced() ? 'jump' : speed || (n === 1 ? 'full' : n <= 4 ? 'quick' : 'jump');
  app.busy++; changed();
  try {
    for (let i = 0; i < n && epoch === app.epoch; i++) {
      if (f.gen >= 200) break;
      if (!f.keep.m.length || !f.keep.f.length) {
        selectParents(method || f.params.method, speed === 'jump');
        if (speed === 'full') { await sleep(700); if (epoch !== app.epoch) break; }
      }
      for (const line of q.lines) { if (line.flock.gen === f.gen) { if (!line.flock.keep.m.length) line.flock.select(line.flock.params.method); line.flock.step(); } }
      f.step();
      q.hand = new Set();
      if (speed === 'full') { play('straw'); play('crack', 1.4); play('peep', 1.9); play('peep', 2.3); play('hen', 3.4); }
      else if (speed === 'quick') play('peep', 0, 0.2);
      else if (i % 3 === 0) play('tick', 0, 0.15);
      forgetOld();
      await stage.generation(sceneBirds(), { total: f.birds.length + (q.pair?.birds.length || 0), speed });
      if (epoch !== app.epoch) break;
      if (app.formation === 'line') stage.scene?.refresh?.();
      changed();
      if (speed === 'jump' && n > 1) await sleep(Math.min(160, 2000 / n));
    }
  } finally {
    if (epoch === app.epoch) { app.busy = Math.max(0, app.busy - 1); changed(); }
  }
}

// settings that keep the flock (h2 by a change of environment, how many parents, method, accuracy)
export function setParams(partial) {
  q.flock.set(partial);
  for (const l of q.lines) l.flock.set({ ...partial, method: l.flock.params.method, dir: l.flock.params.dir });
  redraw();
}

export function toggleHand(id) {
  if (q.hand.has(id)) q.hand.delete(id); else q.hand.add(id);
  const b = q.flock.birds.find(x => x.id === id);
  if (b) b.kept = q.hand.has(id);
  redraw();
}
