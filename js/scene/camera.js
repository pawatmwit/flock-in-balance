// A gentle three quarter view with a little orbit and zoom, framed inside the part of the canvas left free.
import * as THREE from 'three';
import { clamp, lerp, TAU } from './util.js';

const HOME = { az: 0, el: 0 };
// height of the eye above the ground for each formation (radians)
const TILT = { free: 0.66, pens: 0.72, rows: 0.88, square: 1.1, line: 0.9 };

// what has to be inside the frame: the dish and the tops of the palms
const FRAME = [];
for (let i = 0; i < 48; i++) {
  const a = (i / 48) * TAU;
  FRAME.push(new THREE.Vector3(Math.cos(a) * 4.14, 0.22, Math.sin(a) * 4.14));
  FRAME.push(new THREE.Vector3(Math.cos(a) * 3.5, -0.9, Math.sin(a) * 3.5));
}
const TALL = [new THREE.Vector3(-3.5, 2.9, -1.2), new THREE.Vector3(2.4, 2.6, -2.9), new THREE.Vector3(-3, 2.4, -2)];

export function buildCamera(canvas, { onChange, onTap }) {
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  const target = new THREE.Vector3(0, 0, -0.15);
  const probe = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  const v = new THREE.Vector3();
  const state = { az: HOME.az, el: HOME.el, base: TILT.free, zoom: 1, w: 1, h: 1, insets: { top: 0, right: 0, bottom: 0, left: 0 }, cover: 0, wide: 0, time: 0 };

  const aim = (cam, az, el, dist, at) => {
    cam.position.set(at.x + Math.sin(az) * Math.cos(el) * dist, at.y + Math.sin(el) * dist, at.z + Math.cos(az) * Math.cos(el) * dist);
    cam.lookAt(at);
    cam.updateMatrixWorld();
  };

  // distance and centre (in px from the middle of the canvas) at which the dish fills the free area
  let cache = null, key = '';
  function fit() {
    const { w, h, insets: n } = state;
    const fw = Math.max(80, w - n.left - n.right), fh = Math.max(80, h - n.top - n.bottom);
    const base = Math.round(state.base * 200) / 200;
    const k = [w, h, n.top, n.right, n.bottom, n.left, base].join();
    if (k === key) return cache;
    key = k;
    probe.aspect = w / h; probe.updateProjectionMatrix();
    // the steep views come closer: the outer rim may slip behind the panels
    const steep = clamp((base - 0.72) / 0.3, 0, 1);
    const near = 1 - (base > 0.95 ? 0.22 : 0.13) * steep;
    const ring = FRAME.map((p) => new THREE.Vector3(p.x * near, p.y, p.z * near));
    const points = fh / fw > 1.15 || base > 0.75 ? ring : ring.concat(TALL);
    // the square and its labels stay in view even when the rim slips out
    if (base > 0.95) for (const [x, z] of [[-3.8, -1.6], [-3.8, 1.9], [-2.3, -2.6], [2.3, -2.6], [-2.2, 2.7], [2.4, 2.7]]) points.push(new THREE.Vector3(x, 0.1, z));
    const measure = (d) => {
      aim(probe, HOME.az, base, d, target);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of points) {
        v.copy(p).project(probe);
        const x = (v.x * w) / 2, y = (-v.y * h) / 2;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return { x0, x1, y0, y1 };
    };
    let lo = 4, hi = 90;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2, b = measure(mid);
      if (b.x1 - b.x0 > fw * 0.985 || b.y1 - b.y0 > fh * 0.96) lo = mid; else hi = mid;
    }
    const b = measure(hi);
    cache = { dist: hi, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 };
    return cache;
  }

  const coverAt = new THREE.Vector3(0, 0.5, 1.85), at = new THREE.Vector3();
  function update(dt, calm) {
    const { w, h, insets: n } = state;
    if (!calm) state.time += dt;
    const f = fit();
    const c = state.cover;
    const fw = Math.max(80, w - n.left - n.right), fh = Math.max(80, h - n.top - n.bottom);
    // title view: low and close, turning slowly. On a tall screen the eye goes up so that the dish fills more of it.
    const tall = clamp((1.15 - fw / fh) * 1.6, 0, 1) * (w < h ? 1 : 0);
    const az = lerp(state.az, Math.sin(state.time * 0.09) * 0.34 + state.az * 0.5, c);
    const el = lerp(clamp(state.base + state.el, 0.4, 1.3), lerp(0.23, 0.6, tall), c);
    const coverDist = lerp(6.1, Math.max(6.1, (2.25 * h) / (fw * 0.249)), tall);
    const dist = lerp(f.dist * state.zoom * (1 + 0.17 * state.wide), coverDist * state.zoom, c);
    at.lerpVectors(target, coverAt, c);
    camera.aspect = w / h;
    camera.near = 0.3; camera.far = 140;
    camera.clearViewOffset();
    aim(camera, az, el, dist, at);
    const cx = n.left + (w - n.left - n.right) / 2, cy = n.top + (h - n.top - n.bottom) / 2;
    const ox = w / 2 - cx + lerp(f.cx, 0, c) / state.zoom;
    let coverY = h * 0.025 + h / 2 - cy;
    if (tall > 0) {
      // rest the front of the dish just above the buttons
      camera.updateProjectionMatrix();
      v.set(0, -0.86, 4.0).project(camera);
      const low = ((1 - v.y) / 2) * h;
      coverY = lerp(coverY, low - (h - n.bottom - 4), tall);
    }
    const oy = lerp(h / 2 - cy + f.cy / state.zoom, coverY, c);
    camera.setViewOffset(w, h, ox, oy, w, h);
    camera.updateMatrixWorld();
  }

  // drag turns a little, wheel and pinch zoom, a short press without moving is a tap
  const pointers = new Map();
  let travel = 0, started = 0, pinch = 0;
  const down = (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { travel = 0; started = performance.now(); }
    else travel = 99;
    pinch = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
  };
  const move = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    travel += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) state.zoom = clamp((state.zoom * pinch) / d, 0.5, 1.15);
      pinch = d;
      onChange();
    } else if (travel > 6) {
      state.az = clamp(state.az - dx * 0.0045, -0.6, 0.6);
      state.el = clamp(state.el + dy * 0.0035, -0.24, 0.3);
      onChange();
    }
  };
  const up = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && travel <= 8 && performance.now() - started < 700 && !pointers.size) {
      const r = canvas.getBoundingClientRect();
      onTap(e.clientX - r.left, e.clientY - r.top);
    }
    pinch = 0;
  };
  const wheel = (e) => {
    e.preventDefault();
    state.zoom = clamp(state.zoom * Math.exp(e.deltaY * 0.0012), 0.5, 1.15);
    onChange();
  };
  const dbl = () => { state.az = HOME.az; state.el = HOME.el; state.zoom = 1; onChange(); };
  canvas.style.touchAction = 'pan-y';
  const listeners = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['wheel', wheel, { passive: false }], ['dblclick', dbl]];
  for (const [n, fn, o] of listeners) canvas.addEventListener(n, fn, o);

  return {
    camera, state, update,
    // ease towards the tilt of a formation; level() drops the visitor's own tilt
    tilt(name, k) {
      const to = TILT[name] ?? TILT.free;
      state.base = Math.abs(to - state.base) < 0.004 ? to : state.base + (to - state.base) * k;
    },
    level() { state.el = 0; },
    // screen height (px from the top) of the far edge of the dish: where the hills stand
    horizon() {
      v.set(0, 0.5, -4.1).project(camera);
      return ((1 - v.y) / 2) * state.h;
    },
    dispose() { for (const [n, fn, o] of listeners) canvas.removeEventListener(n, fn, o); },
  };
}
