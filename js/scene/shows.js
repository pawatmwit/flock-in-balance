// Timed sequences: a new generation, flood, hawk, arrivals, a mutation.
// A show is { dur, update(t, dt), end() }. end() must leave the final state whenever it is called.
import { walkTo } from './behave.js';
import { clamp, ease, backOut, lerp, hash } from './util.js';

const NESTS = [[-2.75, 1.15], [2.75, 1.05], [-2.85, -0.35], [2.85, -0.4], [0.05, 2.9]];
const AWAY = { x: -2.3, z: -2.75 };
const ENTRY = { x: -4.25, z: 1.15 };

const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const jit = (id, k) => (hash(id + k) % 1000) / 1000;

// full: hens sit, eggs crack, chicks grow into the new flock while the old one walks off
export function hatching(v, old, fresh, places, migrants) {
  const arriving = fresh.filter((b) => migrants.has(b.id));
  const born = fresh.filter((b) => !migrants.has(b.id));
  const hens = old.filter((b) => b.sex === 'f').sort((a, b) => hash(a.id) - hash(b.id)).slice(0, NESTS.length);
  const others = old.filter((b) => !hens.includes(b));
  hens.forEach((b, i) => walkTo(b, { x: NESTS[i][0], z: NESTS[i][1], h: Math.atan2(-NESTS[i][0], 4 - NESTS[i][1]) }, 0.8));
  others.forEach((b) => {
    walkTo(b, { x: AWAY.x + jit(b.id, 'a') * 3.6, z: AWAY.z - jit(b.id, 'b') * 0.5, h: Math.PI }, 1.5, jit(b.id, 'c') * 0.25);
  });
  born.forEach((b) => {
    const p = places.get(b.id);
    walkTo(b, p, 0);
    b.grow = 0; b.held = true;
    b.wait = jit(b.id, 'w') * 0.4;
  });
  arriving.forEach((b) => { b.grow = 0; });
  let came = false;

  return {
    dur: 4.1,
    update(t) {
      const nest = ease(span(t, 0, 0.35)) * (1 - ease(span(t, 3.4, 3.95)));
      hens.forEach((b, i) => {
        v.eggs.put(v.eggs.nests, NESTS[i][0], 0.002, NESTS[i][1], nest);
        b.crouchT = t > 0.75 && t < 2.7 ? 1 : 0;
        b.grow = 1 - ease(span(t, 2.65, 3.25));
        if (t > 1.0 && t < 2.8) v.eggs.put(v.eggs.whole, NESTS[i][0] + 0.2, 0.05, NESTS[i][1] + 0.14, ease(span(t, 1.0, 1.25)) * 2.6 * (1 - ease(span(t, 2.4, 2.8))), 0.3, i, 0.2);
      });
      others.forEach((b) => { b.grow = 1 - ease(span(t, 0.75 + jit(b.id, 'd') * 0.5, 1.75 + jit(b.id, 'd') * 0.3)); });

      for (const b of born) {
        const w = b.wait, x = b.x, z = b.z;
        const appear = ease(span(t, 0.8 + w, 1.15 + w));
        const crack = span(t, 1.75 + w, 2.1 + w);
        if (appear > 0 && crack <= 0) {
          const shake = t > 1.4 + w ? Math.sin((t - w) * 38) * 0.22 : 0;
          v.eggs.put(v.eggs.whole, x, 0.052 * appear, z, 3.1 * appear, 0, b.heading, shake);
        }
        const shell = 1 - ease(span(t, 2.5 + w, 3.0 + w));
        if (crack > 0 && shell > 0) {
          const open = backOut(crack);
          v.eggs.put(v.eggs.halves[0], x - 0.1 * open - 0.02, 0.01, z, 3.1 * shell, 0, 0.3, 1.25 * open);
          v.eggs.put(v.eggs.halves[1] || v.eggs.halves[0], x + 0.1 * open + 0.02, 0.01, z - 0.02, 3.1 * shell, 0, -0.4, -1.1 * open);
        }
        const out = backOut(span(t, 1.8 + w, 2.2 + w));
        const grown = span(t, 2.85 + w, 3.55 + w);
        const chick = out * (1 + 0.55 * ease(grown)) * (1 - ease(span(t, 3.15 + w, 3.6 + w)));
        if (chick > 0.01) v.chick(b, x, Math.abs(Math.sin((t + w) * 9)) * 0.02 * (1 - grown), z, b.heading + Math.sin(t * 3 + w * 20) * 0.25, 3.3 * chick * b.scale, Math.sin(t * 11 + w * 30));
        const g = span(t, 3.05 + w * 0.8, 3.7 + w * 0.8);
        b.grow = g <= 0 ? 0 : lerp(0.35, 1, backOut(g));
      }
      if (!came && t > 2.0 && arriving.length) {
        came = true;
        arriving.forEach((b, i) => enter(b, places.get(b.id), 1.7, i * 0.06));
      }
      for (const b of arriving) b.grow = came && b.path && b.path.t > 0 ? ease(span(b.path.t, 0, 0.3)) : came && !b.path ? 1 : 0;
      v.fx.path.visible = came && t < 3.95;
    },
    end() {
      v.fx.path.visible = false;
      old.forEach((b) => v.drop(b));
      for (const b of fresh) {
        b.grow = 1; b.held = false; b.crouchT = 0;
        if (b.path || migrants.has(b.id)) walkTo(b, places.get(b.id), 0);
      }
    },
  };
}

function enter(b, place, dur, delay) {
  b.x = ENTRY.x + jit(b.id, 'x') * 0.2;
  b.z = ENTRY.z + jit(b.id, 'z') * 0.4 - 0.2;
  b.heading = Math.PI / 2;
  walkTo(b, place, dur, delay);
}

// quick: the old birds dip out, the new ones pop in
export function swap(v, old, fresh, places) {
  fresh.forEach((b) => { walkTo(b, places.get(b.id), 0); b.grow = 0; });
  return {
    dur: 0.75,
    update(t) {
      for (const b of old) {
        const k = ease(span(t, jit(b.id, 'o') * 0.1, 0.28 + jit(b.id, 'o') * 0.1));
        b.grow = 1 - k; b.y = -0.08 * k;
      }
      for (const b of fresh) {
        const s = 0.22 + jit(b.id, 'n') * 0.22, k = span(t, s, s + 0.3);
        b.grow = k <= 0 ? 0 : lerp(0.4, 1, backOut(k));
        b.y = 0.09 * Math.sin(Math.PI * k);
      }
    },
    end() {
      old.forEach((b) => v.drop(b));
      fresh.forEach((b) => { b.grow = 1; b.y = 0; });
    },
  };
}

// water rises, birds that are not kept drift off over the back rim, water drains
export function flood(v, birds, keep) {
  const lost = birds.filter((b) => !keep.has(b.id));
  const kept = birds.filter((b) => keep.has(b.id));
  const from = new Map(lost.map((b) => {
    const side = b.x < 0 ? -1 : 1;
    return [b.id, { x: b.x, z: b.z, tx: side * (0.9 + jit(b.id, 'x') * 2.6), tz: -(3.6 + jit(b.id, 'z') * 0.6), d: jit(b.id, 'd') * 0.6 }];
  }));
  lost.forEach((b) => { b.held = true; b.path = null; });
  kept.forEach((b) => (b.flap = 0.8 + jit(b.id, 'f') * 0.6));
  const level = (t) => lerp(-0.04, 0.25, ease(span(t, 0, 1.1))) - 0.3 * ease(span(t, 2.7, 3.7));
  return {
    dur: 3.8,
    update(t) {
      v.fx.water.visible = true;
      v.fx.water.position.y = level(t);
      v.fx.water.material.opacity = 0.6 * ease(span(t, 0, 0.4)) * (1 - ease(span(t, 3.3, 3.8)));
      v.fx.ripples.offset.set(t * 0.03, t * 0.11);
      for (const b of lost) {
        const f = from.get(b.id);
        const u = ease(span(t, 0.7 + f.d, 2.75 + f.d * 0.5));
        b.x = lerp(f.x, f.tx, u); b.z = lerp(f.z, f.tz, u);
        b.y = (Math.max(0, level(t)) * 0.55 + Math.sin(t * 5 + f.d * 9) * 0.025) * ease(span(t, 0.4, 1));
        b.heading += 0.012 * (f.d - 0.3);
        b.grow = 1 - ease(span(t, 2.1 + f.d * 0.6, 2.8 + f.d * 0.6));
        b.pose.wings = t < 1.6 ? 0.4 + 0.4 * Math.sin(t * 20 + f.d * 30) : 0.1;
      }
    },
    end() {
      v.fx.water.visible = false;
      lost.forEach((b) => v.drop(b));
    },
  };
}

// only a shadow passes, the birds crouch
export function hawk(v, birds) {
  return {
    dur: 2.6,
    update(t) {
      const u = span(t, 0.1, 2.3);
      const x = lerp(-6, 6, u), z = lerp(1.9, -1.4, u) + Math.sin(u * 5) * 0.35;
      v.fx.hawk.visible = u > 0 && u < 1;
      v.fx.hawk.position.set(x, 0.75, z);
      v.fx.hawk.rotation.y = -Math.PI / 2 + 0.28;
      v.fx.hawk.material.opacity = 0.52 * Math.sin(Math.PI * u) ** 0.5;
      for (const b of birds) {
        const near = Math.hypot(b.x - x, b.z - z);
        if (near < 2.1) b.crouchT = 1;
        else if (b.x < x - 2.4) b.crouchT = 0;
      }
    },
    end() {
      v.fx.hawk.visible = false;
      birds.forEach((b) => (b.crouchT = 0));
    },
  };
}

// reduced motion: the shadow fades in and out where it is, nobody moves
export function hawkStill(v) {
  return {
    dur: 0.9,
    update(t) {
      v.fx.hawk.visible = true;
      v.fx.hawk.position.set(0, 0.75, 0);
      v.fx.hawk.rotation.y = -Math.PI / 2;
      v.fx.hawk.material.opacity = 0.4 * Math.sin(Math.PI * span(t, 0, 0.9));
    },
    end() { v.fx.hawk.visible = false; },
  };
}

// new birds walk in from the side by a path
export function arrival(v, coming, leaving, places) {
  coming.forEach((b, i) => { enter(b, places.get(b.id), 2.1, 0.15 + i * 0.07); b.grow = 0; });
  leaving.forEach((b) => walkTo(b, { x: 4.3, z: b.z * 0.4 - 1, h: Math.PI / 2 }, 2));
  const dur = 2.6 + coming.length * 0.07;
  return {
    dur,
    update(t) {
      v.fx.path.visible = t < dur - 0.1;
      for (const b of coming) b.grow = b.path ? ease(span(b.path.t, 0, 0.3)) : 1;
      for (const b of leaving) b.grow = 1 - ease(span(t, 1.2, 2.1));
    },
    end() {
      v.fx.path.visible = false;
      leaving.forEach((b) => v.drop(b));
      coming.forEach((b) => { b.grow = 1; if (b.path) walkTo(b, places.get(b.id), 0); });
    },
  };
}

// a soft glint on one bird
export function glint(v, bird) {
  return {
    dur: 2,
    update(t) {
      const k = Math.sin(Math.PI * span(t, 0, 2));
      const s = v.fx.glint;
      s.visible = true;
      s.position.set(bird.x, 0.72 * bird.scale * bird.grow + 0.08, bird.z);
      s.scale.setScalar(0.2 + 0.4 * k);
      s.material.opacity = Math.min(1, k * 1.6);
      s.material.rotation = t * 0.7;
    },
    end() { v.fx.glint.visible = false; },
  };
}
