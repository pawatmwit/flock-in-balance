// The flock simulation. Pure code: no screen, runs in node.
//
// One locus (Andalusian blue), autosomal. Allele 1 = Bl, 0 = bl+.
// Genotype g = copies of Bl: 0 black, 1 blue, 2 splash.
// Order in one generation: mating -> gametes (mutation) -> chicks hatch (HATCH census)
// -> selection (more chicks hatch until every place is filled) -> migration (adults
// are swapped for neighbour birds) -> ADULT census.
//
// Beyond the contract:
// - makeRng(seed) returns a function giving numbers in [0,1), with .int(n) and .clone().
// - history entry also has hatch.mutations = new mutated allele copies among all hatched chicks.
//   entry.mutants = number of adults carrying the mutant mark.
// - Flock.event('bottleneck') returns { keep:[ids], entry }.
// - replicates(): H is the OBSERVED heterozygosity (share of blue adults).
// - KIN_MAX: above this N pedigree F is not tracked (Fped = null from then on).
// - When selection leaves no possible chick (all w = 0, or w = [0,1,0] in an all black
//   flock) the old flock stays, gen still advances and entry.event = 'extinct'.
//   The same happens if the cap on hatched chicks (1000·N + 100000) is reached.

import { alleleP, hwFreq } from './stats.js';

export const GENO = ['black', 'blue', 'splash'];
export const DEFAULTS = {
  N: 200, roosters: 100, p0: 0.5, counts: null, w: [1, 1, 1],
  u: 0, v: 0, m: 0, pm: 0.5, mating: 'random', strength: 1,
};
export const KIN_MAX = 1200;

const FAMILY_TRIES = 1000; // chicks one pen may try for one place

// ---------- random numbers (sfc32, seeded from a number or a text) ----------

function hashSeed(seed) {
  const s = String(seed);
  let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
  for (let i = 0; i < s.length; i++) {
    const k = s.charCodeAt(i);
    a = b ^ Math.imul(a ^ k, 597399067);
    b = c ^ Math.imul(b ^ k, 2869860233);
    c = d ^ Math.imul(c ^ k, 951274213);
    d = a ^ Math.imul(d ^ k, 2716044179);
  }
  a = Math.imul(c ^ (a >>> 18), 597399067);
  b = Math.imul(d ^ (b >>> 22), 2869860233);
  c = Math.imul(a ^ (c >>> 17), 951274213);
  d = Math.imul(b ^ (d >>> 19), 2716044179);
  return [(a ^ b ^ c ^ d) >>> 0, (b ^ a) >>> 0, (c ^ a) >>> 0, (d ^ a) >>> 0];
}

function sfc32(a, b, c, d) {
  const rng = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  rng.int = (n) => Math.floor(rng() * n);
  rng.clone = () => sfc32(a, b, c, d);
  return rng;
}

export function makeRng(seed) {
  const rng = sfc32(...hashSeed(seed));
  for (let i = 0; i < 12; i++) rng(); // warm up
  return rng;
}

// ---------- settings ----------

const clamp01 = (x, d) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : d);

// Fill in and tidy the settings. "partial" is what was asked, "prev" what was in force.
function normalise(partial, prev) {
  const P = { ...(prev || DEFAULTS), ...partial };
  if (!prev) P.counts = partial.counts ? partial.counts.map((c) => Math.max(0, Math.round(c))) : null;
  let N = P.counts && !prev ? P.counts[0] + P.counts[1] + P.counts[2] : Math.round(P.N);
  N = Math.max(2, N || DEFAULTS.N);
  // Roosters: as asked, else keep the old share (half at the start).
  let R = partial.roosters;
  if (R === undefined || R === null) R = prev ? Math.round((N * prev.roosters) / prev.N) : Math.floor(N / 2);
  if (P.mating === 'family') { N -= N % 2; R = N / 2; }
  P.N = N;
  P.roosters = Math.min(N - 1, Math.max(1, Math.round(R)));
  P.w = [0, 1, 2].map((i) => (Number.isFinite(P.w[i]) ? Math.max(0, P.w[i]) : 0));
  P.u = clamp01(P.u, 0);
  P.v = clamp01(P.v, 0);
  P.m = clamp01(P.m, 0);
  P.pm = clamp01(P.pm, 0.5);
  P.p0 = clamp01(P.p0, 0.5);
  P.strength = clamp01(P.strength, 1);
  return P;
}

// ---------- shared pieces of the life cycle ----------

function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// A random bird of the HW flock with allele frequency p, as its two alleles.
const randAllele = (p, rng) => (rng() < p ? 1 : 0);

// Founder genotypes: places 0..R-1 are roosters, R..N-1 hens.
function founderAlleles(P, rng) {
  const N = P.N, R = P.roosters;
  const a0 = new Uint8Array(N), a1 = new Uint8Array(N);
  if (P.counts && P.counts[0] + P.counts[1] + P.counts[2] === N) {
    // Spread every colour over the two sexes as evenly as whole birds allow.
    const share = P.counts.map((c) => (c * R) / N);
    const male = share.map(Math.floor);
    let left = R - male[0] - male[1] - male[2];
    const order = [0, 1, 2].sort((i, j) => (share[j] - male[j]) - (share[i] - male[i]) || rng() - 0.5);
    for (let k = 0; left > 0; k++, left--) male[order[k]]++;
    let m = 0, f = R;
    for (let g = 0; g < 3; g++) {
      for (let k = 0; k < P.counts[g]; k++) {
        const i = k < male[g] ? m++ : f++;
        a0[i] = g === 2 || (g === 1 && rng() < 0.5) ? 1 : 0;
        a1[i] = g - a0[i];
      }
    }
  } else {
    for (let i = 0; i < N; i++) { a0[i] = randAllele(P.p0, rng); a1[i] = randAllele(P.p0, rng); }
  }
  return [a0, a1];
}

// Can any chick of this flock survive? (random or colour mating)
function anyViable(P, maleG, femaleG) {
  const gives = (gs) => {
    let has0 = false, has1 = false;
    for (const g of gs) { if (g < 2) has0 = true; if (g > 0) has1 = true; }
    return [(has0 && P.u < 1) || (has1 && P.v > 0), (has1 && P.v < 1) || (has0 && P.u > 0)];
  };
  const s = gives(maleG), d = gives(femaleG);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (s[i] && d[j] && P.w[i + j] > 0) return true;
  return false;
}

// ---------- the flock ----------

export class Flock {
  constructor(params = {}, seed = 1) {
    this.params = normalise(params, null);
    this.rng = makeRng(seed);
    this.gen = 0;
    this.nextId = 1;
    const P = this.params, N = P.N, rng = this.rng;
    const [a0, a1] = founderAlleles(P, rng);
    const birds = [];
    for (let i = 0; i < N; i++) {
      birds.push(this._bird(i < P.roosters ? 'm' : 'f', a0[i], a1[i], null, null, 0, false, null));
    }
    if (P.mating === 'family') {
      // founders are paired at random
      const males = shuffle(birds.slice(0, P.roosters), rng);
      const hens = shuffle(birds.slice(P.roosters), rng);
      males.forEach((b, i) => { b.pen = i; hens[i].pen = i; });
    }
    this.birds = shuffle(birds, rng);
    this.birds.forEach((b, i) => { b.id = i + 1; });
    // Kinship matrix: founders are unrelated and not inbred.
    this.kin = null;
    this.kinLost = N > KIN_MAX;
    if (!this.kinLost) {
      this.kin = new Float32Array(N * N);
      for (let i = 0; i < N; i++) this.kin[i * N + i] = 0.5;
    }
    this.history = [this._census(null, null)];
  }

  _bird(sex, a0, a1, dam, sire, Fped, mutant, pen) {
    return {
      id: this.nextId++, gen: this.gen, sex, a: [a0, a1], g: a0 + a1,
      dam: dam && { id: dam.id, g: dam.g }, sire: sire && { id: sire.id, g: sire.g },
      Fped: this.kinLost ? null : Fped, migrant: false, mutant, pen,
    };
  }

  _census(hatch, event) {
    const counts = [0, 0, 0];
    let F = 0, migrants = 0, mutants = 0;
    for (const b of this.birds) {
      counts[b.g]++;
      F += b.Fped || 0;
      if (b.migrant) migrants++;
      if (b.mutant) mutants++;
    }
    const N = this.birds.length;
    const p = alleleP(counts);
    const Hobs = counts[1] / N;
    const Hexp = 2 * p * (1 - p);
    return {
      gen: this.gen, N, counts, p, hatch, Hobs, Hexp,
      F: Hexp > 0 ? 1 - Hobs / Hexp : null,
      Fped: this.kinLost ? null : F / N,
      migrants, mutants, event,
    };
  }

  set(partial) {
    const { counts, ...rest } = partial; // counts only make founders
    this.params = normalise(rest, this.params);
  }

  // One chick of a pair: two alleles, each from one parent, then mutation.
  _chick(dam, sire) {
    const P = this.params, rng = this.rng;
    let x = dam.a[rng() < 0.5 ? 0 : 1];
    let y = sire.a[rng() < 0.5 ? 0 : 1];
    let mutations = 0;
    if (P.u > 0 || P.v > 0) {
      if (rng() < (x ? P.v : P.u)) { x = 1 - x; mutations++; }
      if (rng() < (y ? P.v : P.u)) { y = 1 - y; mutations++; }
    }
    return { x, y, mutations };
  }

  // Chicks of the next flock from random or same colour mating.
  // Returns places [{dam, sire (index in this.birds), x, y, mutant, sex, pen}] or null.
  _mateFree(hatch) {
    const P = this.params, rng = this.rng, birds = this.birds;
    const males = [], hens = [], byColour = [[], [], []];
    birds.forEach((b, i) => {
      if (b.sex === 'm') { males.push(i); byColour[b.g].push(i); } else hens.push(i);
    });
    if (!males.length || !hens.length) return null;
    if (!anyViable(P, males.map((i) => birds[i].g), hens.map((i) => birds[i].g))) return null;
    const maxW = Math.max(...P.w);
    const colour = P.mating === 'colour';
    const out = [];
    const cap = 1000 * P.N + 100000;
    while (out.length < P.N) {
      if (hatch.n >= cap) return null;
      const dam = hens[rng.int(hens.length)];
      let pool = males;
      if (colour) {
        const own = byColour[birds[dam].g];
        if (own.length && rng() < P.strength) pool = own;
      }
      const sire = pool[rng.int(pool.length)];
      const c = this._chick(birds[dam], birds[sire]);
      const g = c.x + c.y;
      hatch.n++; hatch.counts[g]++; hatch.mutations += c.mutations;
      if (rng() * maxW < P.w[g]) {
        out.push({ dam, sire, x: c.x, y: c.y, mutant: c.mutations > 0, sex: out.length < P.roosters ? 'm' : 'f', pen: null });
      }
    }
    return out;
  }

  // The parent pairs of the pens: [{dam, sire}] (indices in this.birds).
  _pens(nPens) {
    const rng = this.rng, pens = new Map(), males = [], hens = [];
    this.birds.forEach((b, i) => {
      if (b.pen !== null) {
        const e = pens.get(b.pen) || {};
        const key = b.sex === 'm' ? 'sire' : 'dam';
        if (e[key] === undefined) { e[key] = i; pens.set(b.pen, e); return; }
      }
      (b.sex === 'm' ? males : hens).push(i);
    });
    const pairs = [];
    for (const k of [...pens.keys()].sort((a, b) => a - b)) {
      const e = pens.get(k);
      if (e.sire !== undefined && e.dam !== undefined) pairs.push(e);
      else if (e.sire !== undefined) males.push(e.sire);
      else hens.push(e.dam);
    }
    // birds without a partner are paired at random
    shuffle(males, rng); shuffle(hens, rng);
    const spare = Math.min(males.length, hens.length);
    for (let i = 0; i < spare; i++) pairs.push({ sire: males[i], dam: hens[i] });
    if (pairs.length > nPens) shuffle(pairs, rng).length = nPens;
    // more pens wanted than pairs: pairs serve a second pen
    const K = pairs.length;
    for (let i = K; K && i < nPens; i++) pairs.push(pairs[i % K]);
    return pairs;
  }

  // Family pens: each pen leaves one son and one daughter.
  _mateFamily(hatch) {
    const P = this.params, rng = this.rng, birds = this.birds;
    const nPens = P.N / 2;
    const pairs = this._pens(nPens);
    const maxW = Math.max(...P.w);
    if (!pairs.length || maxW <= 0) return null;
    const raise = (pair) => {
      for (let t = 0; t < FAMILY_TRIES; t++) {
        const c = this._chick(birds[pair.dam], birds[pair.sire]);
        const g = c.x + c.y;
        hatch.n++; hatch.counts[g]++; hatch.mutations += c.mutations;
        if (rng() * maxW < P.w[g]) return { dam: pair.dam, sire: pair.sire, x: c.x, y: c.y, mutant: c.mutations > 0 };
      }
      return null;
    };
    const broods = pairs.map((pair) => {
      const son = raise(pair);
      const daughter = son && raise(pair);
      return daughter ? { pair, son, daughter } : null;
    });
    const good = broods.filter(Boolean);
    if (!good.length) return null;
    const out = [];
    broods.forEach((b, pen) => {
      // a pen with no surviving brood is restocked from another pen
      for (let t = 0; !b && t < 50; t++) {
        const donor = good[rng.int(good.length)].pair;
        const son = raise(donor);
        const daughter = son && raise(donor);
        if (daughter) b = { son, daughter };
      }
      if (!b) b = good[rng.int(good.length)];
      out.push({ ...b.son, sex: 'm', pen }, { ...b.daughter, sex: 'f', pen });
    });
    return out;
  }

  step() {
    const P = this.params, rng = this.rng, old = this.birds;
    this.gen++;
    const hatch = { n: 0, counts: [0, 0, 0], p: 0, mutations: 0 };
    const places = P.mating === 'family' ? this._mateFamily(hatch) : this._mateFree(hatch);
    hatch.p = alleleP(hatch.counts);
    if (!places) {
      const e = this._census(hatch.n ? hatch : null, 'extinct');
      this.history.push(e);
      return e;
    }
    shuffle(places, rng);
    const N = places.length;

    // kinship of the new birds, from the kinship of their parents
    if (N > KIN_MAX) this.kinLost = true;
    let kin = null;
    const Fs = new Float64Array(N);
    if (!this.kinLost) {
      const K = this.kin, n = old.length;
      kin = new Float32Array(N * N);
      for (let i = 0; i < N; i++) {
        const a = places[i].dam * n, b = places[i].sire * n;
        Fs[i] = K[a + places[i].sire];
        kin[i * N + i] = (1 + Fs[i]) / 2;
        for (let j = 0; j < i; j++) {
          const c = places[j].dam, d = places[j].sire;
          const f = (K[a + c] + K[a + d] + K[b + c] + K[b + d]) / 4;
          kin[i * N + j] = f;
          kin[j * N + i] = f;
        }
      }
    }

    const birds = places.map((s, i) => this._bird(s.sex, s.x, s.y, old[s.dam], old[s.sire], Fs[i], s.mutant, s.pen));

    // migration: each adult is replaced with chance m (so the number is binomial)
    if (P.mating !== 'family' && P.m > 0) {
      for (let i = 0; i < N; i++) {
        if (rng() >= P.m) continue;
        const b = this._bird(birds[i].sex, randAllele(P.pm, rng), randAllele(P.pm, rng), null, null, 0, false, null);
        b.migrant = true;
        birds[i] = b;
        if (kin) {
          for (let j = 0; j < N; j++) { kin[i * N + j] = 0; kin[j * N + i] = 0; }
          kin[i * N + i] = 0.5;
        }
      }
    }

    this.birds = birds;
    this.kin = kin;
    const entry = this._census(hatch, null);
    this.history.push(entry);
    return entry;
  }

  event(name, data = {}) {
    const last = this.history[this.history.length - 1];
    if (name !== 'bottleneck') { last.event = name; return null; }
    const rng = this.rng, old = this.birds, n = old.length;
    const want = Math.min(n, Math.max(2, Math.round(data.survivors ?? n)));
    // one rooster and one hen for certain, the rest by chance
    const order = shuffle([...old.keys()], rng);
    const m = order.find((i) => old[i].sex === 'm');
    const f = order.find((i) => old[i].sex === 'f');
    const keep = [m, f].filter((i) => i !== undefined);
    for (const i of order) {
      if (keep.length >= want) break;
      if (i !== m && i !== f) keep.push(i);
    }
    keep.sort((a, b) => a - b);
    this.birds = keep.map((i) => old[i]);
    if (this.kin) {
      const K = keep.length, kin = new Float32Array(K * K);
      for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) kin[i * K + j] = this.kin[keep[i] * n + keep[j]];
      this.kin = kin;
    }
    const entry = this._census(last.hatch, name);
    this.history[this.history.length - 1] = entry;
    return { keep: this.birds.map((b) => b.id), entry };
  }

  clone() {
    const c = Object.create(Flock.prototype);
    c.params = { ...this.params, w: [...this.params.w], counts: this.params.counts && [...this.params.counts] };
    c.rng = this.rng.clone();
    c.gen = this.gen;
    c.nextId = this.nextId;
    c.kinLost = this.kinLost;
    c.kin = this.kin && this.kin.slice();
    c.birds = this.birds.map((b) => ({ ...b, a: [...b.a], dam: b.dam && { ...b.dam }, sire: b.sire && { ...b.sire } }));
    c.history = this.history.map((e) => ({
      ...e, counts: [...e.counts], hatch: e.hatch && { ...e.hatch, counts: [...e.hatch.counts] },
    }));
    return c;
  }
}

// ---------- many flocks at once, for the graph ----------
// Same life cycle as Flock, but only genotypes in typed arrays (no ids, no pedigree).
// Places 0..R-1 are roosters, R..N-1 hens. In family mode pen i is rooster i and hen R+i.
//
// Small honest effect: with few roosters the two sexes differ a little in p just by
// chance, and their chicks then have slightly MORE blues than 2pq (F a bit below 0).

export function replicates(params = {}, seed = 1, nFlocks = 10, gens = 30) {
  const P = normalise(params, null);
  const { N, roosters: R, u, v, m, pm, w, strength } = P;
  const H = N - R;
  const family = P.mating === 'family', colour = P.mating === 'colour';
  const maxW = Math.max(...w);
  const mutate = u > 0 || v > 0;
  const neutral = w[0] === maxW && w[1] === maxW && w[2] === maxW && maxW > 0;
  const cap = 1000 * N + 100000;
  let cur = new Uint8Array(N), next = new Uint8Array(N);
  const nMales = [0, 0, 0]; // roosters of each colour
  const ok = new Uint8Array(family ? R : 0);
  const out = [];
  const rng = makeRng(seed);
  let tries = 0;

  // one chick of hen d and rooster s (genotypes), with mutation
  const chick = (d, s) => {
    let x = d === 1 ? (rng() < 0.5 ? 1 : 0) : d >> 1;
    let y = s === 1 ? (rng() < 0.5 ? 1 : 0) : s >> 1;
    if (mutate) {
      if (rng() < (x ? v : u)) x = 1 - x;
      if (rng() < (y ? v : u)) y = 1 - y;
    }
    return x + y;
  };
  // a surviving chick of pen i, or -1
  const raise = (i) => {
    for (let t = 0; t < FAMILY_TRIES; t++) {
      const g = chick(cur[R + i], cur[i]);
      if (neutral || rng() * maxW < w[g]) return g;
    }
    return -1;
  };

  const breed = () => {
    if (maxW <= 0) return false;
    if (family) {
      let good = 0;
      for (let i = 0; i < R; i++) {
        const s = raise(i), d = s < 0 ? -1 : raise(i);
        ok[i] = d < 0 ? 0 : 1;
        if (ok[i]) { next[i] = s; next[R + i] = d; good++; }
      }
      if (!good) return false;
      for (let i = 0; i < R && good < R; i++) {
        if (ok[i]) continue;
        let j = rng.int(R);
        while (!ok[j]) j = rng.int(R);
        const s = raise(j), d = s < 0 ? -1 : raise(j);
        next[i] = d < 0 ? next[j] : s;
        next[R + i] = d < 0 ? next[R + j] : d;
      }
      return true;
    }
    if (!neutral && !anyViable(P, cur.subarray(0, R), cur.subarray(R))) return false;
    if (colour) {
      nMales[0] = nMales[1] = nMales[2] = 0;
      for (let i = 0; i < R; i++) nMales[cur[i]]++;
    }
    tries = 0;
    for (let n = 0; n < N;) {
      if (tries++ >= cap) return false;
      const d = cur[R + rng.int(H)];
      let s;
      if (colour && nMales[d] && rng() < strength) s = d; // a rooster of her own colour
      else s = cur[rng.int(R)];
      const g = chick(d, s);
      if (neutral || rng() * maxW < w[g]) next[n++] = g;
    }
    return true;
  };

  for (let k = 0; k < nFlocks; k++) {
    const [a0, a1] = founderAlleles(P, rng);
    for (let i = 0; i < N; i++) cur[i] = a0[i] + a1[i];
    if (family) { // pair at random
      for (let i = R - 1; i > 0; i--) { const j = rng.int(i + 1), t = cur[i]; cur[i] = cur[j]; cur[j] = t; }
    }
    const ps = new Array(gens + 1), hs = new Array(gens + 1);
    for (let t = 0; t <= gens; t++) {
      if (t > 0 && breed()) {
        const swap = cur; cur = next; next = swap;
        if (!family && m > 0) {
          for (let i = 0; i < N; i++) if (rng() < m) cur[i] = randAllele(pm, rng) + randAllele(pm, rng);
        }
      }
      let het = 0, copies = 0;
      for (let i = 0; i < N; i++) { const g = cur[i]; copies += g; if (g === 1) het++; }
      ps[t] = copies / (2 * N);
      hs[t] = het / N;
    }
    out.push({ p: ps, H: hs });
  }
  return out;
}

// ---------- the very large flock: no chance at all ----------

export function expectedPath(params = {}, gens = 30) {
  const P = normalise(params, null);
  const { u, v, m, pm, w } = P;
  const s = P.strength;
  const mut = (a) => a * (1 - v) + (1 - a) * u;          // chance a gamete carries Bl
  const cross = (a, b) => [(1 - a) * (1 - b), a * (1 - b) + b * (1 - a), a * b];
  const dot = (f) => f[0] * w[0] + f[1] * w[1] + f[2] * w[2];
  const select = (f) => { const mean = dot(f); return mean > 0 ? f.map((x, g) => (x * w[g]) / mean) : null; };
  const alive = Math.max(...w) > 0;

  let freq = P.counts ? P.counts.map((c) => c / P.N) : hwFreq(P.p0);
  const row = (hatch) => ({ p: freq[1] / 2 + freq[2], freq: [...freq], hatch: [...hatch] });
  const path = [row(freq)];

  // family pens: share of pens for each pair (hen genotype i, rooster genotype j)
  let pens = null;
  if (P.mating === 'family') {
    pens = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) pens.push(freq[i] * freq[j]);
  }

  for (let t = 1; t <= gens; t++) {
    let hatch = [0, 0, 0];
    if (pens) {
      const next = new Array(9).fill(0), adults = [0, 0, 0], hw = [0, 0, 0];
      let total = 0, weight = 0;
      for (let k = 0; k < 9; k++) {
        if (!pens[k]) continue;
        const o = cross(mut(Math.floor(k / 3) / 2), mut((k % 3) / 2));
        const ow = alive ? select(o) : null;
        if (!ow) continue; // this pen leaves nothing
        const tries = Math.max(...w) / dot(o); // chicks hatched per place
        total += pens[k];
        weight += pens[k] * tries;
        for (let g = 0; g < 3; g++) { adults[g] += pens[k] * ow[g]; hw[g] += pens[k] * tries * o[g]; }
        for (let d = 0; d < 3; d++) for (let r = 0; r < 3; r++) next[3 * d + r] += pens[k] * ow[d] * ow[r];
      }
      if (total > 0) {
        pens = next.map((x) => x / total);
        freq = adults.map((x) => x / total);
        hatch = hw.map((x) => x / weight);
      } else hatch = freq;
    } else {
      // pairs: (hen genotype h, rooster genotype r)
      for (let h = 0; h < 3; h++) {
        for (let r = 0; r < 3; r++) {
          let pair;
          if (P.mating === 'colour') {
            const own = freq[h] > 0 ? s : 0;
            pair = freq[h] * (own * (r === h ? 1 : 0) + (1 - own) * freq[r]);
          } else pair = freq[h] * freq[r];
          const o = cross(mut(h / 2), mut(r / 2));
          for (let g = 0; g < 3; g++) hatch[g] += pair * o[g];
        }
      }
      const sel = alive ? select(hatch) : null;
      if (sel) {
        const mig = hwFreq(pm);
        freq = sel.map((x, g) => (1 - m) * x + m * mig[g]);
      }
    }
    path.push(row(hatch));
  }
  return path;
}
