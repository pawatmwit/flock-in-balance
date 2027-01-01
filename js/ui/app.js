// The shared state of the play screen and the calls that change the flock.
import { Flock, replicates, expectedPath } from '../sim.js';
import * as stats from '../stats.js';
import { play } from '../audio.js';
import { sleep, reduced } from './dom.js';
import { stage } from './stage.js';

export const app = {
  mode: 'cover',           // cover | list | about | result | mission | lab
  flock: null,
  tab: 'square',           // data tab: square | graph | test | fne
  sheet: 'main',           // narrow screens: main | one of the tabs
  census: 'adult',
  mask: new Set(),
  ghosts: [], ghostFrom: 0,
  theory: null, showTheory: false, shares: false,
  since: 0,                // generation of the last change of settings
  formation: 'free',
  busy: 0,                 // generations being animated
  epoch: 0,                // changes when the flock is replaced, to stop old loops
  onChange: () => {},
};

export const lastEntry = () => app.flock.history[app.flock.history.length - 1];
export const pNow = () => lastEntry().p;
export const sexes = () => {
  const m = app.flock.birds.filter(b => b.sex === 'm').length;
  return [m, app.flock.birds.length - m];
};
// counts for the chosen census, falling back to adults for the founders
export function censusCounts() {
  const e = lastEntry();
  return app.census === 'hatch' && e.hatch ? e.hatch.counts : e.counts;
}
export const changed = () => app.onChange();

const meta = () => ({ total: app.flock.birds.length,
  migrants: app.flock.birds.filter(b => b.migrant).map(b => b.id),
  mutants: app.flock.birds.filter(b => b.mutant).map(b => b.id) });

export async function useFlock(flock) {
  app.epoch++;
  app.flock = flock; app.ghosts = []; app.theory = null; app.census = 'adult'; app.busy = 0; app.since = flock.gen;
  stage.setBirds(flock.birds);
  if (app.formation !== 'free') await setFormation(app.formation);
  if (app.showTheory) makeTheory();
  changed();
}
export const newFlock = (params, seed) => useFlock(new Flock(params, seed));

export async function setFormation(name) {
  app.formation = name;
  changed();
  await stage.formation(name, { p: pNow() });
}

// Run n generations. speed: full | quick | jump
export async function advance(n = 1, speed) {
  const epoch = app.epoch;
  speed = reduced() ? 'jump' : speed || (n === 1 ? 'full' : n <= 5 ? 'quick' : 'jump');
  app.busy++;
  changed();
  try {
    for (let i = 0; i < n && epoch === app.epoch; i++) {
      if (app.flock.gen >= 2000) break;
      const entry = app.flock.step();
      if (speed === 'full') { play('straw'); play('crack', 1.4); play('peep', 1.9); play('peep', 2.3); play('hen', 3.4); }
      else if (speed === 'quick') play('peep', 0, .2);
      else if (i % 5 === 0) play('tick', 0, .15);
      await stage.generation(app.flock.birds, { ...meta(), speed });
      if (epoch !== app.epoch) break;
      if (app.formation === 'square') stage.formation('square', { p: entry.p });
      if (app.showTheory) extendTheory();
      changed();
      if (speed === 'jump' && n > 1) await sleep(Math.min(120, 2400 / n));
    }
  } finally {
    if (epoch === app.epoch) { app.busy = Math.max(0, app.busy - 1); changed(); }
  }
}

export async function bottleneck(survivors, silent) {
  const epoch = app.epoch;
  app.flock.event('bottleneck', { survivors });
  app.busy++; changed();
  if (!silent) {
    play('flap'); play('cackle', .2);
    await stage.event('flood', { keep: app.flock.birds.map(b => b.id) });
  }
  if (epoch !== app.epoch) return;
  stage.setBirds(app.flock.birds);
  if (app.formation !== 'free') { const done = stage.formation(app.formation, { p: pNow() }); if (!silent) await done; }
  app.busy = Math.max(0, app.busy - 1);
  changed();
}

export function runReplicates(params, seed, n = 10, gens = 30, from = 0) {
  app.ghosts = replicates(params, seed, n, gens);
  app.ghostFrom = from;
  changed();
}
// draw the ghost lines a few generations at a time
export async function revealReplicates(params, seed, n, gens, from) {
  const all = replicates(params, seed, n, gens);
  const epoch = app.epoch, steps = reduced() ? 1 : 12;
  app.ghostFrom = from;
  for (let k = 1; k <= steps && epoch === app.epoch; k++) {
    const len = Math.ceil((gens * k) / steps) + 1;
    app.ghosts = all.map(r => ({ p: r.p.slice(0, len) }));
    changed();
    if (k < steps) await sleep(110);
  }
}
export function clearReplicates() { app.ghosts = []; changed(); }

// The path of a very large flock with the settings in force, from now on.
export function makeTheory() {
  const e = app.flock.history.find(x => x.gen === app.since) || lastEntry(), params = { ...app.flock.params, counts: [...e.counts] };
  app.theory = { from: e.gen, params, len: 60, path: expectedPath(params, 60) };
  extendTheory();
}
function extendTheory() {
  const th = app.theory;
  if (!th) return makeTheory();
  if (app.flock.gen - th.from > th.len) { th.len *= 2; th.path = expectedPath(th.params, th.len); }
}
export { stats };
