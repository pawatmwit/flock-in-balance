// The neighbor's yard, a small dish in front on the left, and the wooden bridge that new birds cross.
// It is there while birds move in (gene flow on) and slides in and out.
import * as THREE from 'three';
import { clamp, ease, hash } from './util.js';
import { Kiln, turned, tube, tuft } from './pottery.js';

const A = -0.68;                                   // direction of the bridge from the middle of the yard
export const DIR = { x: Math.sin(A), z: Math.cos(A) };
const FAR = 5.15, NEAR = 3.16, RISE = 0.4, MID = 5.66; // deck ends, height of the arch, middle of the neighbor's dish
const at = (r, side = 0) => ({ x: DIR.x * r + DIR.z * side, z: DIR.z * r - DIR.x * side });

// height of the deck at distance r from the middle of the yard
export const deck = (r) => (r <= NEAR || r >= FAR ? 0 : 0.035 + RISE * Math.sin((Math.PI * (r - NEAR)) / (FAR - NEAR)));
export function bridgeHeight(x, z) {
  const r = x * DIR.x + z * DIR.z, side = Math.abs(x * DIR.z - z * DIR.x);
  return side < 0.5 ? deck(r) : 0;
}

// the way in: from the back of the neighbor's dish, over the deck in two files, then to the bird's own place
export function wayIn(id, place) {
  const n = hash(id + 'lane') % 1000 / 1000, lane = (n < 0.5 ? -1 : 1) * (0.08 + n * 0.08);
  return [at(MID + 0.28, lane * 2.2), at(FAR - 0.02, lane), at((FAR + NEAR) / 2, lane), at(NEAR - 0.12, lane), { x: place.x, z: place.z }];
}

export function buildBridge() {
  const group = new THREE.Group();
  const k = new Kiln(91);
  // the neighbor's dish, same clay and glaze
  const m = at(MID);
  k.add('glazed', turned([[0.001, 0], [0.5, 0], [0.58, 0.012], [0.66, 0.06], [0.71, 0.075], [0.745, 0.05], [0.74, -0.08], [0.64, -0.34], [0.5, -0.6], [0.47, -0.84], [0.001, -0.84]], 56), '#a9743a', { pos: [m.x, 0, m.z], top: '#cbb08a', pool: 0.35 });
  k.add('glazed', new THREE.TorusGeometry(0.71, 0.03, 8, 64), '#6f9a83', { pos: [m.x, 0.068, m.z], rot: [Math.PI / 2, 0, 0], pool: 0 });
  for (const [r, s] of [[MID + 0.42, 0.36], [MID + 0.3, -0.48], [MID - 0.02, 0.56]]) { const p = at(r, s); k.at(p.x, p.z, 0, 0.9, () => tuft(k, 9)); }

  // everything of the bridge is built along z, then turned to A
  const wood = ['#a8774c', '#b8895a', '#9b6d46', '#8f6340'], dark = '#6f452d', L = FAR - NEAR, n = 21, half = 0.36;
  const slope = (r) => Math.atan((RISE * Math.PI / L) * Math.cos((Math.PI * (r - NEAR)) / L));
  const b0 = { glazed: k.glazed.length, matte: k.matte.length };
  for (let i = 0; i < n; i++) {
    const r = NEAR + ((i + 0.5) / n) * L, j = ((i * 7) % 5) - 2;
    k.add('matte', new THREE.BoxGeometry(half * 2 + j * 0.008, 0.03, (L / n) * 0.9), wood[(i * 3) % 4], { pos: [j * 0.004, deck(r) - 0.016, r], rot: [-slope(r), j * 0.008, 0], mottle: 0.16, pool: 0 });
  }
  const along = (side, up, from = NEAR + 0.02, to = FAR - 0.02, m2 = 18) => Array.from({ length: m2 + 1 }, (_, i) => { const r = from + ((to - from) * i) / m2; return [side, deck(r) + up, r]; });
  for (const s of [-1, 1]) {
    k.add('matte', tube(along(s * (half - 0.05), -0.055), 0.028, 30, 6), dark, { pool: 0 });           // beams under the deck
    k.add('matte', tube(along(s * half, 0.27, NEAR + 0.1, FAR - 0.1), 0.02, 30, 7), '#b08a4c', { pool: 0 }); // bamboo rails
    k.add('matte', tube(along(s * half, 0.145, NEAR + 0.1, FAR - 0.1), 0.012, 30, 6), '#c29a58', { pool: 0 });
    for (let i = 0; i < 5; i++) {
      const r = NEAR + 0.1 + (i / 4) * (L - 0.2), low = i === 0 || i === 4 ? 0 : deck(r) - 0.1;
      k.add('matte', new THREE.CylinderGeometry(0.022, 0.026, deck(r) + 0.33 - low, 8), dark, { pos: [s * half, (deck(r) + 0.33 + low) / 2, r] });
      for (const up of [0.27, 0.145]) k.add('matte', new THREE.TorusGeometry(0.027, 0.007, 4, 12), '#d9c08a', { pos: [s * half, deck(r) + up, r], rot: [Math.PI / 2, 0, 0], pool: 0 }); // rope
    }
  }
  const turn = new THREE.Matrix4().makeRotationY(A);
  for (const q of ['glazed', 'matte']) for (let i = b0[q]; i < k[q].length; i++) k[q][i].applyMatrix4(turn);
  group.add(k.build());
  group.visible = false;
  let amount = 0;
  return {
    group,
    get amount() { return amount; },
    // returns true while it moves
    update(on, dt, calm) {
      const was = amount;
      amount = calm ? (on ? 1 : 0) : clamp(amount + (on ? dt : -dt) * 1.5, 0, 1);
      group.visible = amount > 0.001;
      const away = 1 - ease(amount);
      group.position.set(DIR.x * away * 2.4, -away * 0.5, DIR.z * away * 2.4);
      return was !== amount;
    },
  };
}
