// A flock whose inbreeding is followed through the pedigree, for the Breeder's challenge and the "Too few roosters" show.
// Everything else (genes, environment, selection) is the flock of qsim.js.
//   kinship of two birds = average kinship of their parents; F of a bird = kinship of its mother and father.
//   Inbreeding loss: every 1 % of F lowers the trait by `loss` percent of the starting mean.
//   0.3 % per 1 % F for egg number is about the figure of Flock et al. (1991) for White Leghorns; not measured in Thai native birds.
import { QFlock } from './qsim.js';

const avg = xs => xs.reduce((s, x) => s + x, 0) / xs.length;

export class PedigreeFlock extends QFlock {
  constructor(params, seed, founders = null, model = null) {
    super(params, seed, founders, model);
    const n = this.birds.length;
    this.loss = params.loss ?? 0;
    this.kin = new Float64Array(n * n);
    for (let i = 0; i < n; i++) { this.kin[i * n + i] = 0.5; this.birds[i].F = 0; }
    this.note();
  }
  // mean F, and the true level of the flock: genes minus inbreeding loss, free of luck
  note() {
    const e = this.last;
    e.F = avg(this.birds.map(b => b.F));
    e.level = e.meanA - this.params.mean * this.loss * e.F;
  }
  step() {
    const old = this.birds, n = old.length, at = new Map(old.map((b, i) => [b.id, i])), before = this.last;
    super.step();
    const N = this.birds.length, K = new Float64Array(N * N), dam = this.birds.map(b => at.get(b.dam)), sire = this.birds.map(b => at.get(b.sire));
    const k = (i, j) => this.kin[i * n + j];
    for (let i = 0; i < N; i++) {
      const F = k(dam[i], sire[i]), b = this.birds[i];
      b.F = F;
      K[i * N + i] = (1 + F) / 2;
      for (let j = 0; j < i; j++) K[i * N + j] = K[j * N + i] = (k(dam[i], dam[j]) + k(dam[i], sire[j]) + k(sire[i], dam[j]) + k(sire[i], sire[j])) / 4;
      if (b.P !== null) b.P -= this.params.mean * this.loss * F;
    }
    this.kin = K;
    const ps = this.birds.filter(b => b.P !== null).map(b => b.P), e = this.last;
    e.meanP = avg(ps);
    before.R = e.meanP - before.meanP;
    this.note();
    return e;
  }
}

/* ---------- Breeder's challenge ---------- */
export const GAME = { rounds: 10, kits: 5, N: 40, maxM: 12, maxF: 20, acc: 0.6, loss: 0.3 };
export const gameFlock = code => new PedigreeFlock({ trait: 'eggs', N: GAME.N, acc: GAME.acc, loss: GAME.loss }, 'challenge:' + code);
// one round: plan = { m, f, by: 'phenotype' | 'gebv' }
export function playRound(flock, plan) {
  Object.assign(flock.params, { keepM: plan.m, keepF: plan.f, method: plan.by });
  flock.select(plan.by);
  return flock.step();
}
export const gameScore = flock => flock.last.level - flock.history[0].level;
