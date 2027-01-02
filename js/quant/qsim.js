// Quantitative genetics engine: a flock whose trait comes from many additive genes plus environment.
// Pure (no DOM), so node can test it against theory (docs: test/qsim.test.mjs).
//
// Model (infinitesimal-style, Falconer & Mackay 1996):
//   P = mean0 + A + E.  A = sum over L unlinked loci of a * (copies - 1), founders at allele frequency 0.5.
//   With p = 0.5, VA = L * 2pq * a^2 = L a^2 / 2, so a = sqrt(2 VA / L).  E ~ Normal(0, VE), VE = VP (1 - h2).
//   No dominance, no epistasis, so broad and narrow heritability are the same here.
// Selection keeps some roosters and some hens. Each chick has one dam and one sire: dams share the chicks
// equally, sires are drawn at random among the roosters kept. Half the chicks of every hatch are roosters.
// S = (S of roosters + S of hens) / 2, each against the mean of its own sex, because each chick gets half its
// genes from each parent. For a trait that only hens show (eggs), roosters have no record: their S is 0.
// GEBV (genomic breeding value) = b (A - mean A + e), with e chosen so that corr(GEBV, A) = acc in the present
// generation and b = acc^2, the regression of A on A + e. So it is an unbiased prediction, as a real one is meant to be.

import { makeRng } from '../sim.js';

export const TRAITS = {
  // body weight at 12 weeks, Leung Hang Khao chickens. Teaching numbers matched to the Class 14 activity
  // (mean 1.5 kg, h2 about 0.4). SD 180 g is a coefficient of variation of 12 %.
  weight: { mean: 1500, sd: 180, h2: 0.4, unit: 'g', sexLimited: false },
  // eggs laid to 40 weeks of age. Teaching numbers; h2 0.2 sits in the 0.1 to 0.3 range of the lecture.
  eggs: { mean: 55, sd: 9, h2: 0.2, unit: 'eggs', sexLimited: true },
};

export const QDEFAULTS = { trait: 'weight', h2: null, loci: 100, N: 40, keepM: 4, keepF: 10, method: 'phenotype', acc: 0.6, envScale: 1, demoSpan: 0 };

function gauss(rng) {
  let u = 0;
  while (u <= 1e-12) u = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}
const mean = xs => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN);
const variance = xs => { const m = mean(xs); return xs.length > 1 ? xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1) : 0; };
export const stats = { mean, variance, sd: xs => Math.sqrt(variance(xs)) };

// least squares slope and intercept of y on x
export function regress(xs, ys) {
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0;
  for (let i = 0; i < xs.length; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  const b = sxx > 0 ? sxy / sxx : 0;
  return { slope: b, intercept: my - b * mx, n: xs.length };
}
export function corr(xs, ys) {
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < xs.length; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
}

// the settings in force, filled in and kept in range
export function qnormalise(p = {}, prev) {
  const P = { ...(prev || QDEFAULTS), ...p };
  const T = TRAITS[P.trait] || TRAITS.weight;
  P.trait = TRAITS[P.trait] ? P.trait : 'weight';
  P.mean = p.mean ?? (prev && prev.trait === P.trait ? prev.mean : T.mean);
  P.sd = p.sd ?? (prev && prev.trait === P.trait ? prev.sd : T.sd);
  if (P.h2 === null || P.h2 === undefined || !Number.isFinite(+P.h2)) P.h2 = T.h2;
  P.h2 = Math.min(1, Math.max(0.01, +P.h2));
  P.loci = Math.max(1, Math.min(400, Math.round(P.loci)));
  P.N = Math.max(8, Math.min(120, Math.round(P.N / 2) * 2));
  P.keepM = Math.max(1, Math.min(P.N / 2, Math.round(P.keepM)));
  P.keepF = Math.max(1, Math.min(P.N / 2, Math.round(P.keepF)));
  P.acc = Math.min(0.99, Math.max(0.05, +P.acc));
  P.envScale = Math.max(0, +P.envScale);
  P.sexLimited = T.sexLimited;
  P.unit = T.unit;
  return P;
}

let uid = 1;

export class QFlock {
  // params: see QDEFAULTS. seed: any string. founders: optional list to copy (for side by side lines)
  // model: another flock whose gene effect and environment to copy (a twin line from the same founders)
  constructor(params = {}, seed = 'q', founders = null, model = null) {
    this.params = qnormalise(params);
    this.rng = makeRng(seed);
    this.gen = 0;
    const P = this.params;
    const VP = P.sd * P.sd;
    this.VA0 = P.h2 * VP;
    // in the gene demonstration the spread of the genes is fixed (demoSpan on each side), so more genes give more classes
    this.a = P.demoSpan ? P.demoSpan / P.loci : Math.sqrt((2 * this.VA0) / P.loci);
    this.sdE = P.demoSpan ? 0 : Math.sqrt(Math.max(0, VP - this.VA0)) * P.envScale;
    if (model) { this.VA0 = model.VA0; this.a = model.a; this.sdE = model.sdE; }
    this.history = [];
    this.birds = founders ? founders.map(b => this.copyBird(b)) : this.makeFounders();
    this.measure();
    this.keep = { m: [], f: [] };
    this.record();
  }

  copyBird(b) {
    const c = { ...b, g: new Uint8Array(b.g), id: uid++, source: b.id };
    c.A = this.value(c.g);
    c.P = this.params.sexLimited && c.sex === 'm' ? null : this.params.mean + c.A + b.E;
    return c;
  }
  value(g) {
    let s = 0;
    for (let i = 0; i < g.length; i++) s += g[i] - 1;
    return s * this.a;
  }
  newBird(g, sex, dam = null, sire = null) {
    const E = this.sdE ? gauss(this.rng) * this.sdE : 0;
    const A = this.value(g);
    const P = this.params.sexLimited && sex === 'm' ? null : this.params.mean + A + E;
    return { id: uid++, sex, g, A, E, P, dam: dam?.id ?? null, sire: sire?.id ?? null, damP: dam?.P ?? null, sireP: sire?.P ?? null, gen: this.gen, gebv: null, kept: false };
  }
  makeFounders() {
    const { N, loci } = this.params, out = [];
    for (let i = 0; i < N; i++) {
      const g = new Uint8Array(loci);
      for (let l = 0; l < loci; l++) g[l] = (this.rng() < 0.5) + (this.rng() < 0.5);
      out.push(this.newBird(g, i % 2 ? 'f' : 'm'));
    }
    return out;
  }

  // genomic values for this generation (only used when asked for, but always ready)
  measure() {
    const P = this.params, As = this.birds.map(b => b.A), mA = mean(As), vA = variance(As);
    const acc = P.acc, b = acc * acc, sdErr = vA > 0 ? Math.sqrt(vA * (1 / (acc * acc) - 1)) : 0;
    for (const bird of this.birds) bird.gebv = b * (bird.A - mA + gauss(this.rng) * sdErr);
  }

  // what a bird is ranked on under a method; null = no information (a rooster for an egg trait)
  score(b, method = this.params.method) {
    if (method === 'gebv') return b.gebv;
    if (method === 'phenotype') return b.P;
    return null;
  }

  // choose the parents. method: phenotype | gebv | random | hand (ids in hand)
  select(method = this.params.method, hand = null) {
    const P = this.params;
    const pick = (sex, n) => {
      const list = this.birds.filter(b => b.sex === sex);
      if (method === 'hand' && hand) return list.filter(b => hand.has(b.id));
      const shuffled = list.slice();
      for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
      const scored = shuffled.filter(b => this.score(b, method) !== null);
      if (method === 'random' || !scored.length) return shuffled.slice(0, n);
      const dir = P.dir === -1 ? -1 : 1; // -1 keeps the lowest birds (the light line)
      return scored.sort((a, b) => dir * (this.score(b, method) - this.score(a, method))).slice(0, n);
    };
    const m = pick('m', P.keepM), f = pick('f', P.keepF);
    this.birds.forEach(b => (b.kept = false));
    [...m, ...f].forEach(b => (b.kept = true));
    this.keep = { m, f, method };
    const e = this.last;
    Object.assign(e, this.selectionSummary());
    return this.keep;
  }

  selectionSummary() {
    const { m, f } = this.keep, P = this.params;
    const ph = list => list.filter(b => b.P !== null).map(b => b.P);
    const allM = ph(this.birds.filter(b => b.sex === 'm')), allF = ph(this.birds.filter(b => b.sex === 'f'));
    const keptM = ph(m), keptF = ph(f);
    const meanAllM = allM.length ? mean(allM) : null, meanAllF = mean(allF);
    const meanKeptM = keptM.length ? mean(keptM) : null, meanKeptF = keptF.length ? mean(keptF) : null;
    const Sm = P.sexLimited || meanKeptM === null ? 0 : meanKeptM - meanAllM;
    const Sf = meanKeptF === null ? 0 : meanKeptF - meanAllF;
    const S = (Sm + Sf) / 2;
    return { nKeptM: m.length, nKeptF: f.length, meanKeptM, meanKeptF, meanAllM, meanAllF, Sm, Sf, S, parentsMean: P.sexLimited ? meanKeptF : (meanKeptM + meanKeptF) / 2, pred: P.h2 * S,
      keptA: mean([mean(m.map(b => b.A)), mean(f.map(b => b.A))]) };
  }

  get last() { return this.history[this.history.length - 1]; }

  record() {
    const ps = this.birds.filter(b => b.P !== null).map(b => b.P);
    const As = this.birds.map(b => b.A);
    this.history.push({ gen: this.gen, n: this.birds.length, meanP: mean(ps), sdP: Math.sqrt(variance(ps)), meanA: this.params.mean + mean(As), varA: variance(As),
      varP: variance(ps), S: null, pred: null, R: null, method: null });
  }

  // hatch the next generation from the parents kept (selects first if nobody is kept)
  step() {
    const P = this.params;
    if (!this.keep.m.length || !this.keep.f.length) this.select();
    const { m: sires, f: dams } = this.keep;
    const before = this.last;
    before.method = this.keep.method;
    const gamete = g => {
      const out = new Uint8Array(g.length);
      for (let l = 0; l < g.length; l++) out[l] = g[l] === 1 ? (this.rng() < 0.5 ? 1 : 0) : g[l] >> 1;
      return out;
    };
    const order = dams.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    this.gen++;
    const chicks = [];
    for (let i = 0; i < P.N; i++) {
      const dam = order[i % order.length];
      const sire = sires[Math.floor(this.rng() * sires.length)];
      const a = gamete(dam.g), b = gamete(sire.g), g = new Uint8Array(a.length);
      for (let l = 0; l < g.length; l++) g[l] = a[l] + b[l];
      chicks.push(this.newBird(g, i % 2 ? 'f' : 'm', dam, sire));
    }
    this.parents = [...sires, ...dams];
    this.birds = chicks;
    this.measure();
    this.keep = { m: [], f: [] };
    this.record();
    before.R = this.last.meanP - before.meanP;
    before.RA = this.last.meanA - before.meanA;
    return this.last;
  }

  // change settings; a trait change starts again
  set(partial) {
    const P = qnormalise(partial, this.params);
    const h2Changed = P.h2 !== this.params.h2 || P.envScale !== this.params.envScale;
    this.params = P;
    if (h2Changed) {
      // the same genes, a new environment: only VE changes, so a new h2 keeps the genetic spread
      const VA = this.VA0;
      this.sdE = Math.sqrt(Math.max(0, VA / P.h2 - VA)) * P.envScale;
      for (const b of this.birds) { if (b.P !== null) { b.E = gauss(this.rng) * this.sdE; b.P = P.mean + b.A + b.E; } }
      const e = this.last;
      const ps = this.birds.filter(b => b.P !== null).map(b => b.P);
      Object.assign(e, { meanP: mean(ps), sdP: Math.sqrt(variance(ps)), varP: variance(ps) });
    }
    this.measure();
    // parents kept by hand stay kept; other methods choose again under the new settings
    if (this.keep.m.length && this.keep.method !== 'hand') this.select(this.keep.method);
    else if (this.keep.m.length) Object.assign(this.last, this.selectionSummary());
  }

  // parents' average against chick, for the chicks with both parents measured
  parentChick() {
    const pts = this.birds.filter(b => b.P !== null && b.damP !== null && b.sireP !== null).map(b => ({ x: (b.damP + b.sireP) / 2, y: b.P, id: b.id }));
    return { pts, ...regress(pts.map(p => p.x), pts.map(p => p.y)) };
  }

  // totals of a selection run: realised h2 = sum R / sum S
  totals() {
    const done = this.history.filter(e => e.R !== null && e.S !== null);
    const S = done.reduce((s, e) => s + e.S, 0), R = done.reduce((s, e) => s + e.R, 0);
    return { gens: done.length, S, R, h2: S ? R / S : null };
  }
}

// A second line from the same founders, for a side by side comparison (control or another method).
export function twin(flock, method, seed) {
  const f = new QFlock({ ...flock.params, method }, seed, flock.history.length === 1 ? flock.birds : null, flock);
  return f;
}

// Theory for the checks and the "predicted" line: expected response of one generation of truncation selection.
// i(k of n) is the mean of the top k of n standard normal values, worked out numerically.
export function intensity(k, n, reps = 0) {
  if (k >= n) return 0;
  // Burrows' approximation for small samples is good enough for a label; tests use simulation instead.
  const pr = k / n;
  const z = invNorm(1 - pr);
  const phi = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  const iInf = phi / pr;
  return iInf - (1 - pr) / (2 * pr * (n + 1) * iInf);
}
function invNorm(p) {
  // Acklam's rational approximation
  const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924];
  const b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
  const c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878];
  const d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
  const lo = 0.02425, hi = 1 - lo;
  let q, r;
  if (p < lo) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > hi) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  q = p - 0.5; r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
