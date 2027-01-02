// How a single bird moves: wandering, walking to a place, and small idle life.
import { clamp, ease, wrap } from './util.js';
import { newPose } from './herd.js';
import { YARD } from './layout.js';

export const HEIGHT = { f: 0.55, m: 0.66 };

// props at the back of the dish that a wandering bird walks round
export const OBSTACLES = [
  { x: -2.6, z: -2.5, r: 0.75 }, { x: 2.62, z: -2.08, r: 0.72 }, { x: 3.2, z: -1.16, r: 0.58 }, { x: 1.78, z: -2.78, r: 0.52 }, { x: 0.2, z: -3.25, r: 0.4 },
];

export function makeBird(data, random) {
  return {
    id: data.id, data, g: data.g, sex: data.sex, a: data.a,
    x: 0, y: 0, z: 0, heading: 0, scale: 1, grow: 1, shade: 0.955 + random() * 0.07, size: 0.94 + random() * 0.12,
    pose: newPose(), phase: random() * 6.28, state: 'idle', t: random() * 2, next: 'idle',
    path: null, home: null, headYaw: 0, stride: 0, held: false, crouchT: 0, flap: 0,
  };
}

export function walkTo(b, place, duration, delay = 0) {
  const d = Math.hypot(place.x - b.x, place.z - b.z);
  b.home = { x: place.x, z: place.z, h: place.h };
  if (duration <= 0) {
    b.x = place.x; b.z = place.z; b.heading = place.h; b.path = null; b.state = 'idle'; b.t = 0.3 + Math.random();
    return;
  }
  b.path = { x0: b.x, z0: b.z, x1: place.x, z1: place.z, h: place.h, t: -delay, dur: d < 0.04 ? 0.3 : duration };
}

// along several points at an even pace, slowing down at the end (new birds over the bridge)
export function walkRoute(b, points, h, duration, delay = 0) {
  const end = points[points.length - 1], at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  b.x = points[0].x; b.z = points[0].z; b.heading = Math.atan2(points[1].x - points[0].x, points[1].z - points[0].z);
  b.home = { x: end.x, z: end.z, h };
  b.path = { x0: b.x, z0: b.z, x1: end.x, z1: end.z, h, t: -delay, dur: duration, pts: points, at };
}
function along(q, e) {
  const d = e * q.at[q.at.length - 1];
  let i = 1;
  while (i < q.at.length - 1 && q.at[i] < d) i++;
  const k = clamp((d - q.at[i - 1]) / Math.max(1e-6, q.at[i] - q.at[i - 1]), 0, 1), a = q.pts[i - 1], c = q.pts[i];
  return { x: a.x + (c.x - a.x) * k, z: a.z + (c.z - a.z) * k, way: Math.atan2(c.x - a.x, c.z - a.z) };
}

function settle(p, k) {
  const f = 1 - k;
  p.stepL *= f; p.stepR *= f; p.liftL *= f; p.liftR *= f;
}

function gait(b, dist, dt) {
  const p = b.pose;
  const H = HEIGHT[b.sex] * b.scale * b.size;
  const speed = dist / Math.max(dt, 1e-4);
  const hz = clamp(speed / (0.38 * H), 0.9, 4.5);
  b.phase += dt * hz * Math.PI * 2;
  const amp = clamp(0.06 + speed * 0.06, 0.05, 0.13);
  const s = Math.sin(b.phase), c = Math.cos(b.phase);
  p.stepL = amp * s; p.stepR = -amp * s;
  p.liftL = 0.055 * Math.max(0, c); p.liftR = 0.055 * Math.max(0, -c);
  b.y = Math.abs(s) * 0.012 * b.scale;
  p.reach = 0.028 * Math.sin(b.phase * 2);
}

const approach = (v, to, k) => v + (to - v) * k;

// world: { birds, free, calm, camera, selected, random }
export function behave(b, dt, world) {
  const p = b.pose, random = world.random;
  const k = 1 - Math.exp(-dt * 9);
  let pitch = 0, bow = 0, yaw = b.headYaw, crouch = b.crouchT, wings = 0, rise = 0, tail = 0;

  if (b.path) {
    const q = b.path;
    q.t += dt;
    if (q.t > 0) {
      const u = clamp(q.t / q.dur, 0, 1), e = q.pts ? (u < 0.8 ? u / 0.9 : 1 - ((1 - u) ** 2) / 0.36) : ease(u);
      const on = q.pts && along(q, e);
      const nx = on ? on.x : q.x0 + (q.x1 - q.x0) * e, nz = on ? on.z : q.z0 + (q.z1 - q.z0) * e;
      const dist = Math.hypot(nx - b.x, nz - b.z);
      const len = Math.hypot(q.x1 - q.x0, q.z1 - q.z0);
      if (len > 0.12) {
        const want = u < (on ? 0.93 : 0.78) ? (on ? on.way : Math.atan2(q.x1 - q.x0, q.z1 - q.z0)) : q.h;
        b.heading += wrap(want - b.heading) * (1 - Math.exp(-dt * 12));
        gait(b, dist, dt);
      } else {
        b.heading += wrap(q.h - b.heading) * k;
        settle(p, k);
      }
      b.x = nx; b.z = nz;
      if (u >= 1) { b.heading = q.h; b.path = null; b.state = 'idle'; b.t = 0.4 + random() * 2.5; b.y = 0; }
    }
    yaw = 0;
  } else if (world.calm) {
    settle(p, k); b.y = 0;
  } else {
    b.t -= dt;
    if (b.id === world.selected) {
      b.state = 'idle'; b.t = Math.max(b.t, 0.3);
    }
    if (b.t <= 0) {
      const r = random();
      if (world.free && r < 0.42) {
        // pick a short stroll that stays in the yard
        const a = b.heading + (random() - 0.5) * 2.4, d = 0.25 + random() * 0.8;
        let x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d;
        const rad = Math.hypot(x, z);
        if (rad > YARD - 0.15) { x *= (YARD - 0.5) / rad; z *= (YARD - 0.5) / rad; }
        b.tx = x; b.tz = z; b.state = 'walk'; b.t = d / 0.3 + 0.8;
      } else if (r < 0.68) { b.state = 'peck'; b.t = 0.9 + random() * 1.6; }
      else if (r < 0.86) { b.state = 'look'; b.t = 0.8 + random() * 1.4; b.headYaw = (random() - 0.5) * 1.5; }
      else { b.state = 'idle'; b.t = 0.6 + random() * 2.2; b.headYaw = 0; }
    }
    if (b.state === 'walk' && !world.free) b.state = 'idle';
    if (b.state === 'walk') {
      const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
      if (d < 0.07) { b.state = 'idle'; b.t = random() * 1.5; }
      else {
        const turn = wrap(Math.atan2(dx, dz) - b.heading);
        b.heading += clamp(turn, -dt * 3.2, dt * 3.2);
        const v = (Math.abs(turn) > 1 ? 0.08 : 0.3) * b.scale * Math.min(1, d * 4);
        b.x += Math.sin(b.heading) * v * dt; b.z += Math.cos(b.heading) * v * dt;
        gait(b, v * dt, dt);
      }
      yaw = 0;
    } else {
      settle(p, k); b.y *= 1 - k;
      if (b.state === 'peck') {
        const beat = Math.max(0, Math.sin(b.t * 9));
        bow = 0.5; pitch = 0.55 + beat * 0.45;
      }
    }
    // home again after being pushed while standing in a formation
    if (!world.free && b.home) {
      b.x = approach(b.x, b.home.x, k * 0.3); b.z = approach(b.z, b.home.z, k * 0.3);
      if (b.home.h !== undefined && b.id !== world.selected) b.heading += wrap(b.home.h - b.heading) * k * 0.4;
    }
  }

  if (b.id === world.selected) {
    const to = wrap(Math.atan2(world.camera.position.x - b.x, world.camera.position.z - b.z) - b.heading);
    yaw = clamp(to, -1.25, 1.25); pitch = -0.08; bow = 0; rise = 0.02;
  }
  if (b.flap > 0) { b.flap -= dt; wings = 0.35 + 0.5 * Math.abs(Math.sin(b.flap * 16)); tail = 0.2; }
  if (crouch > 0.5) { pitch = 0.25; bow = 0.1; }

  const kk = 1 - Math.exp(-dt * 11);
  p.pitch = approach(p.pitch, pitch, kk);
  p.bow = approach(p.bow, bow, kk);
  p.yaw = approach(p.yaw, yaw, 1 - Math.exp(-dt * 7));
  p.crouch = approach(p.crouch, crouch, kk);
  p.wings = approach(p.wings, wings, 1 - Math.exp(-dt * 20));
  p.rise = approach(p.rise, rise, kk);
  p.tail = approach(p.tail, tail, kk);
}

// keep walking birds from passing through each other or the props
export function separate(birds, dt) {
  const n = birds.length;
  for (let i = 0; i < n; i++) {
    const a = birds[i];
    if (a.path || a.held) continue;
    for (let j = i + 1; j < n; j++) {
      const b = birds[j];
      if (b.path || b.held) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
      const min = 0.19 * (a.scale + b.scale);
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2) || 0.001, push = (min - d) * Math.min(0.5, dt * 5);
      const ux = d2 ? dx / d : 1, uz = d2 ? dz / d : 0;
      a.x -= ux * push; a.z -= uz * push; b.x += ux * push; b.z += uz * push;
      if (a.state === 'walk' && d < min * 0.8) { a.state = 'idle'; a.t = 0.2 + (i % 5) * 0.1; }
    }
    for (const o of OBSTACLES) {
      const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz);
      if (d < o.r && d > 0.001) { a.x = o.x + (dx / d) * o.r; a.z = o.z + (dz / d) * o.r; }
    }
    const r = Math.hypot(a.x, a.z);
    if (r > YARD) { a.x *= YARD / r; a.z *= YARD / r; }
  }
}
