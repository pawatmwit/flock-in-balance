// Everything thrown, rolled and glazed: the dish, the coop, sugar palms, jars, basket, shrubs, nests.
// All procedural, merged into a handful of meshes.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { canvasTexture, rng, TAU, smooth, lerp } from './util.js';

export const RIM = 4.0;

// low wobble of a hand-thrown piece
const wob = (a) => 0.55 * Math.sin(a * 2 + 1.3) + 0.3 * Math.sin(a * 3 - 0.4) + 0.15 * Math.sin(a * 7 + 2);

function lathe(profile, segments = 160, wobble = 1) {
  // the seam of the lathe goes to the back
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments, Math.PI);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 2) continue;
    const a = Math.atan2(x, z), edge = smooth(3.0, 3.9, r);
    const k = 1 + wob(a) * 0.009 * edge * wobble;
    p.setXYZ(i, x * k, p.getY(i) + Math.sin(a * 3 + 0.7) * 0.018 * edge * wobble, z * k);
  }
  g.computeVertexNormals();
  return g;
}

function blot(x, cx, cy, r, color, alpha) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, color.replace('A', alpha));
  g.addColorStop(1, color.replace('A', 0));
  x.fillStyle = g;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
}

// the painted top of the dish: swept cream slip inside, celadon pooling darker towards the rim
function topTexture() {
  const S = 2048, R = 4.12, k = S / (2 * R), c = S / 2;
  const random = rng(11);
  return canvasTexture(S, S, (x) => {
    x.fillStyle = '#cbb08a'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) {
      const a = random() * TAU, r = Math.sqrt(random()) * 3.5;
      const light = random() < 0.55;
      blot(x, c + Math.cos(a) * r * k, c + Math.sin(a) * r * k, (0.15 + random() * 0.55) * k,
        light ? 'rgba(228,210,178,A)' : 'rgba(164,128,90,A)', 0.22);
    }
    // broom strokes
    x.lineCap = 'round';
    for (let i = 0; i < 520; i++) {
      const r = (0.25 + Math.sqrt(random()) * 3.15) * k, a = random() * TAU, len = (0.1 + random() * 0.5) / (1 + random());
      x.strokeStyle = random() < 0.5 ? 'rgba(248,237,210,.24)' : 'rgba(150,112,72,.13)';
      x.lineWidth = 1.5 + random() * 5;
      x.beginPath(); x.arc(c + (random() - 0.5) * 90, c + (random() - 0.5) * 90, r, a, a + len); x.stroke();
    }
    // iron specks of the clay
    for (let i = 0; i < 5200; i++) {
      const a = random() * TAU, r = Math.sqrt(random()) * R;
      x.fillStyle = `rgba(104,62,36,${0.1 + random() * 0.4})`;
      x.beginPath(); x.arc(c + Math.cos(a) * r * k, c + Math.sin(a) * r * k, 0.6 + random() * random() * 3.4, 0, TAU); x.fill();
    }
    // celadon band with an uneven inner edge
    const edge = (a) => 3.43 + 0.035 * wob(a * 2.3) + 0.018 * Math.sin(a * 17) + 0.012 * Math.sin(a * 41);
    x.beginPath();
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * TAU, r = edge(a) * k;
      x[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    x.arc(c, c, R * k * 1.5, TAU, 0, true);
    const g = x.createRadialGradient(c, c, 3.35 * k, c, c, R * k);
    g.addColorStop(0, '#93a886');
    g.addColorStop(0.16, '#3f6a56');
    g.addColorStop(0.35, '#557f69');
    g.addColorStop(0.62, '#729a83');
    g.addColorStop(0.82, '#a3ba9c');
    g.addColorStop(1, '#8ba387');
    x.fillStyle = g; x.fill();
    for (let i = 0; i < 900; i++) {
      const a = random() * TAU, r = (3.52 + random() * 0.55) * k;
      blot(x, c + Math.cos(a) * r, c + Math.sin(a) * r, 5 + random() * 34, random() < 0.5 ? 'rgba(40,82,66,A)' : 'rgba(190,208,174,A)', 0.3);
    }
    // an incised line with brown iron in it
    x.strokeStyle = 'rgba(122,68,40,.55)'; x.lineWidth = 7;
    x.beginPath();
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * TAU, r = (3.34 + 0.012 * wob(a * 3)) * k;
      x[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    x.stroke();
  });
}

// honey ash glaze running down the outside, stopping short of the foot
function sideTexture() {
  const random = rng(5);
  return canvasTexture(2048, 256, (x, w, h) => {
    x.fillStyle = '#b0603c'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = random() < 0.5 ? 'rgba(90,40,22,.3)' : 'rgba(232,168,120,.35)';
      x.fillRect(random() * w, random() * h, 1, 1.5);
    }
    const drip = (u) => {
      let y = h * (0.56 + 0.05 * Math.sin(u * TAU * 5) + 0.035 * Math.sin(u * TAU * 13 + 1));
      for (let i = 0; i < 9; i++) {
        const at = (i * 0.1137 + 0.05) % 1, d = Math.min(Math.abs(u - at), 1 - Math.abs(u - at));
        y += h * (0.08 + 0.1 * ((i * 7) % 5) / 5) * Math.exp(-((d / 0.008) ** 2));
      }
      return Math.min(h * 0.93, y);
    };
    x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0);
    for (let i = w; i >= 0; i -= 4) x.lineTo(i, drip(i / w));
    x.closePath();
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7f9c82');
    g.addColorStop(0.07, '#8f8a4e');
    g.addColorStop(0.18, '#a9742f');
    g.addColorStop(0.42, '#87511f');
    g.addColorStop(0.9, '#532c14');
    x.fillStyle = g; x.fill();
    x.save(); x.clip();
    x.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const u = random() * w, y = random() * h * 0.8, len = 20 + random() * 90;
      const s = x.createLinearGradient(0, y, 0, y + len), col = random() < 0.5 ? '232,200,132' : '66,38,18';
      s.addColorStop(0, `rgba(${col},0)`); s.addColorStop(0.5, `rgba(${col},.22)`); s.addColorStop(1, `rgba(${col},0)`);
      x.strokeStyle = s;
      x.lineWidth = 0.6 + random() * 2.5;
      x.beginPath(); x.moveTo(u, y); x.lineTo(u + (random() - 0.5) * 3, y + len); x.stroke();
    }
    x.restore();
  });
}

export const glaze = (extra = {}) => new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.2, ...extra });

export function buildDish() {
  const group = new THREE.Group();
  // top: from the middle out over the lip
  const top = lathe([[0.001, 0], [1, 0], [2, 0], [2.6, 0], [3.0, 0], [3.25, 0], [3.4, 0.006], [3.55, 0.03], [3.68, 0.085], [3.8, 0.16], [3.9, 0.21], [3.98, 0.225], [4.05, 0.205], [4.085, 0.16]].reverse());
  const p = top.attributes.position, uv = top.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 8.24, 0.5 - p.getZ(i) / 8.24);
  const topMesh = new THREE.Mesh(top, glaze({ map: topTexture(), roughness: 0.55, clearcoat: 0.45, clearcoatRoughness: 0.26 }));
  topMesh.receiveShadow = true;
  group.add(topMesh);

  const side = lathe([[3.5, -0.68], [3.74, -0.6], [3.94, -0.43], [4.07, -0.2], [4.105, 0.03], [4.085, 0.16]]);
  group.add(new THREE.Mesh(side, glaze({ map: sideTexture(), roughness: 0.34, clearcoat: 0.8, envMapIntensity: 0.7 })));

  const foot = lathe([[3.0, -0.84], [3.25, -0.87], [3.44, -0.85], [3.48, -0.78], [3.48, -0.69], [3.53, -0.675]]);
  group.add(new THREE.Mesh(foot, new THREE.MeshPhysicalMaterial({ color: 0xa9573a, roughness: 0.92 })));

  // the dish rests on the paper
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 10.6).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      map: canvasTexture(256, 256, (x) => {
        const g = x.createRadialGradient(128, 128, 70, 128, 128, 126);
        g.addColorStop(0, 'rgba(96,66,40,.4)');
        g.addColorStop(0.45, 'rgba(96,66,40,.18)');
        g.addColorStop(1, 'rgba(96,66,40,0)');
        x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      }),
    }),
  );
  shadow.position.set(0.3, -0.88, 0.2);
  group.add(shadow);
  return group;
}

// ---------------------------------------------------------------- props

const C = new THREE.Color(), C2 = new THREE.Color();
const V = new THREE.Vector3();

class Kiln {
  constructor(seed) { this.random = rng(seed); this.glazed = []; this.matte = []; }
  // colour a piece: base colour, darker towards the bottom where glaze pools, a little mottling
  add(bucket, geometry, color, { pos, rot, scale, pool = 0.25, mottle = 0.07, top } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g === geometry) g = geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox, p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    C.set(color);
    if (top) C2.set(top);
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - min.y) / Math.max(1e-6, max.y - min.y);
      V.fromBufferAttribute(p, i);
      const n = Math.sin(V.x * 23 + V.y * 11) * Math.sin(V.z * 19 - V.y * 17);
      const k = (1 - pool * (1 - smooth(0, 0.45, t))) * (1 + n * mottle);
      const r = top ? lerp(C.r, C2.r, smooth(0.35, 1, t)) : C.r;
      const gg = top ? lerp(C.g, C2.g, smooth(0.35, 1, t)) : C.g;
      const b = top ? lerp(C.b, C2.b, smooth(0.35, 1, t)) : C.b;
      col.set([r * k, gg * k, b * k], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(pos || [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]), 'YXZ')),
      new THREE.Vector3(...(scale ? (Array.isArray(scale) ? scale : [scale, scale, scale]) : [1, 1, 1])),
    );
    g.applyMatrix4(m);
    this[bucket].push(g);
  }
  // pieces made inside fn are placed together
  at(x, z, ry, s, fn) {
    const n = { glazed: this.glazed.length, matte: this.matte.length };
    fn();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
    for (const k of ['glazed', 'matte']) for (let i = n[k]; i < this[k].length; i++) this[k][i].applyMatrix4(m);
  }
  build() {
    const group = new THREE.Group();
    const glazedMat = glaze({ vertexColors: true, roughness: 0.38, clearcoat: 0.8, side: THREE.DoubleSide });
    const matteMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.82, clearcoat: 0.15, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
    for (const [list, mat] of [[this.glazed, glazedMat], [this.matte, matteMat]]) {
      if (!list.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      list.forEach((g) => g.dispose());
    }
    return group;
  }
}

const turned = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const tube = (points, r, seg = 24, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, sides);

// a fan leaf of the sugar palm: pleated, pointed tips, drooping a little
function fan(radius, span, droop) {
  const N = 22, pos = [], idx = [];
  pos.push(0, 0, 0);
  for (let i = 0; i <= N; i++) {
    const a = (i / N - 0.5) * span, tip = i % 2 ? 1 : 0.72;
    const r = radius * tip * (1 - 0.18 * Math.abs(a / span));
    const pleat = (i % 2 ? 1 : -1) * 0.028;
    pos.push(Math.sin(a) * r * 0.55, pleat - droop * (r / radius) ** 2 * radius, Math.cos(a) * r * 0.55);
    pos.push(Math.sin(a) * r, pleat * 0.4 - droop * 2.1 * radius * tip * tip, Math.cos(a) * r);
  }
  for (let i = 0; i < N; i++) {
    const a = 1 + i * 2, b = a + 2;
    idx.push(0, a, b, a, a + 1, b + 1, a, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function palm(k, height, lean) {
  const r = k.random;
  const pts = [];
  const rings = 22;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, w = lerp(0.105, 0.062, t) + (t < 0.08 ? (0.08 - t) * 0.9 : 0);
    pts.push([w * 1.14, t * height], [w * 0.9, (t + 0.7 / rings) * height]);
  }
  pts.push([0.001, height * 1.03]);
  const trunk = turned(pts, 14);
  const p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + lean * (p.getY(i) / height) ** 2);
  trunk.computeVertexNormals();
  k.add('matte', trunk, '#8d6a52', { pool: 0.2, mottle: 0.22 });
  const head = [lean, height, 0];
  for (let i = 0; i < 17; i++) {
    const up = i / 16; // 0 low old leaves, 1 young upright ones
    const yaw = i * 2.4 + r() * 0.3;
    const elev = lerp(-0.62, 1.15, up) + (r() - 0.5) * 0.2;
    const stalk = 0.22 + r() * 0.08;
    const dir = [Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev)];
    const end = [head[0] + dir[0] * stalk, head[1] + dir[1] * stalk, head[2] + dir[2] * stalk];
    k.add('matte', tube([head, end], 0.014, 2, 4), '#7c7a45', { pool: 0 });
    const col = up < 0.14 ? '#ab8a52' : ['#38604a', '#4c7550', '#2f5a4c', '#5f7f4c'][i % 4];
    k.add('glazed', fan(0.4 + r() * 0.08, 3.1, up < 0.14 ? 0.22 : 0.1 + (1 - up) * 0.1), col, { pos: end, rot: [-elev * 0.85, yaw, (r() - 0.5) * 0.5], pool: 0, mottle: 0.12 });
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 1;
    k.add('glazed', new THREE.SphereGeometry(0.075, 12, 8), i % 3 ? '#4a2b22' : '#6b4526', { pos: [lean + Math.sin(a) * 0.1, height - 0.13 - (i % 2) * 0.08, Math.cos(a) * 0.1], pool: 0.3 });
  }
}

function coop(k) {
  const wood = '#8a5a3a', wood2 = '#a8774c';
  for (const [px, pz] of [[-0.5, -0.34], [0.5, -0.34], [-0.5, 0.34], [0.5, 0.34]]) {
    k.add('matte', new THREE.CylinderGeometry(0.045, 0.055, 0.5, 8), '#6f452d', { pos: [px, 0.25, pz] });
  }
  k.add('matte', new THREE.BoxGeometry(1.18, 0.07, 0.84), wood, { pos: [0, 0.52, 0] });
  // slatted walls
  for (let i = 0; i < 12; i++) {
    const x = -0.52 + i * 0.0945;
    for (const z of [-0.36, 0.36]) {
      if (z > 0 && i > 3 && i < 8) continue;
      k.add('matte', new THREE.BoxGeometry(0.058, 0.52, 0.035), i % 3 ? wood2 : '#b8895a', { pos: [x, 0.81, z] });
    }
  }
  for (let i = 0; i < 6; i++) for (const x of [-0.555, 0.555]) k.add('matte', new THREE.BoxGeometry(0.035, 0.52, 0.07), i % 2 ? wood2 : wood, { pos: [x, 0.81, -0.29 + i * 0.117] });
  k.add('matte', new THREE.BoxGeometry(0.4, 0.46, 0.02), '#43291b', { pos: [0, 0.79, 0.31] });
  for (const z of [-0.37, 0.37]) k.add('matte', new THREE.BoxGeometry(1.15, 0.045, 0.045), wood, { pos: [0, 1.06, z] });
  // gable ends
  const tri = new THREE.Shape([new THREE.Vector2(-0.42, 0), new THREE.Vector2(0.42, 0), new THREE.Vector2(0, 0.4)]);
  for (const x of [-0.55, 0.55]) k.add('matte', new THREE.ShapeGeometry(tri), '#9b6d46', { pos: [x, 1.07, 0], rot: [0, Math.PI / 2, 0] });
  // thatch in overlapping courses with a ragged lower edge
  const slope = Math.atan2(0.46, 0.6), len = Math.hypot(0.46, 0.6);
  for (const side of [-1, 1]) {
    for (let c = 0; c < 4; c++) {
      const g = new THREE.BoxGeometry(1.44 - c * 0.03, 0.05, len * 0.34, 36, 1, 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (p.getZ(i) * side > 0) {
          const n = Math.sin(p.getX(i) * 61 + c * 7) * 0.5 + Math.sin(p.getX(i) * 137 + c) * 0.5;
          p.setZ(i, p.getZ(i) + side * n * 0.04);
        }
      }
      g.computeVertexNormals();
      const t = 0.86 - c * 0.25;
      k.add('matte', g, ['#b89255', '#c7a263', '#bd9759', '#cfae70'][c], {
        pos: [0, 1.53 - t * 0.47 + c * 0.012, side * (t * 0.6)], rot: [side * slope, 0, 0], mottle: 0.2, pool: 0,
      });
    }
  }
  k.add('matte', new THREE.CylinderGeometry(0.055, 0.055, 1.44, 8), '#8d6638', { pos: [0, 1.57, 0], rot: [0, 0, Math.PI / 2] });
  for (const x of [-0.66, 0.66]) for (const s of [-1, 1]) k.add('matte', tube([[x, 1.5, -s * 0.06], [x, 1.62, s * 0.05], [x, 1.76, s * 0.17]], 0.022, 8, 5), '#6f452d');
  // ramp
  k.add('matte', new THREE.BoxGeometry(0.34, 0.035, 0.78), wood2, { pos: [0, 0.28, 0.72], rot: [0.66, 0, 0] });
  for (let i = 0; i < 4; i++) k.add('matte', new THREE.BoxGeometry(0.34, 0.025, 0.03), '#6f452d', { pos: [0, 0.47 - i * 0.12, 0.49 + i * 0.155] });
}

// ตุ่มมังกร, here plain glaze with incised lines
function jar(k, color, top) {
  k.add('glazed', turned([[0.001, 0], [0.19, 0], [0.21, 0.02], [0.3, 0.17], [0.35, 0.34], [0.34, 0.48], [0.27, 0.61], [0.185, 0.68], [0.17, 0.72], [0.215, 0.755], [0.22, 0.79], [0.175, 0.8], [0.15, 0.74], [0.16, 0.66], [0.001, 0.6]], 36), color, { top, pool: 0.4, mottle: 0.1 });
  for (const [y, r] of [[0.2, 0.313], [0.23, 0.322], [0.57, 0.3]]) k.add('glazed', new THREE.TorusGeometry(r, 0.006, 4, 48), '#d2a45c', { pos: [0, y, 0], rot: [Math.PI / 2, 0, 0], pool: 0 });
  const wave = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * TAU, y = 0.4 + Math.sin(a * 7) * 0.06;
    const r = 0.355 - (y - 0.34) ** 2 * 0.6;
    wave.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  k.add('glazed', tube(wave, 0.009, 128, 4), '#d9ae62', { pool: 0 });
}

// สุ่มไก่, an open dome of split bamboo
function basket(k) {
  const R = 0.46, H = 0.52;
  const at = (a, t) => {
    const r = R * Math.cos(t * 1.25) ** 0.8;
    return [Math.cos(a) * r, Math.sin(t * 1.25) * H * 1.05, Math.sin(a) * r];
  };
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    k.add('matte', tube([0, 0.25, 0.5, 0.75, 1].map((t) => at(a + t * 0.25, t)), 0.011, 10, 4), i % 2 ? '#b58b50' : '#c7a062');
  }
  for (const t of [0.03, 0.34, 0.66, 0.96]) {
    const r = R * Math.cos(t * 1.25) ** 0.8;
    k.add('matte', new THREE.TorusGeometry(r, t < 0.1 ? 0.022 : 0.014, 5, 40), '#9a7140', { pos: [0, Math.sin(t * 1.25) * H * 1.05, 0], rot: [Math.PI / 2, 0, 0] });
  }
}

// a rounded shrub of small glazed leaves
function shrub(k, size, colors) {
  const r = k.random;
  for (let i = 0; i < 80; i++) {
    const a = r() * TAU, h = r(), w = Math.sqrt(1 - h * h * 0.8) * size;
    const x = Math.cos(a) * w * (0.4 + r() * 0.6), z = Math.sin(a) * w * (0.4 + r() * 0.6), y = 0.05 + h * size * 1.05;
    const leaf = new THREE.SphereGeometry(size * 0.18, 6, 5);
    k.add('glazed', leaf, colors[i % colors.length], { pos: [x, y, z], rot: [(r() - 0.5) * 1.4, a, (r() - 0.5) * 1.4], scale: [0.8, 0.45, 1.25], pool: 0.15 });
  }
}

function tuft(k, n = 11) {
  const r = k.random;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, out = 0.04 + r() * 0.1, h = 0.12 + r() * 0.17;
    const g = new THREE.ConeGeometry(0.018, h, 4).translate(0, h / 2, 0);
    k.add('glazed', g, r() < 0.5 ? '#7d9a58' : '#99ac63', { pos: [Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03], rot: [out * 3.2, Math.PI / 2 - a, 0] });
  }
}

// a ring of straw
export function strawNest(k, radius = 0.25) {
  const r = k.random;
  for (let i = 0; i < 90; i++) {
    const a = r() * TAU, rr = radius * (0.72 + r() * 0.42), y = 0.018 + r() * 0.06;
    const span = 0.7 + r() * 0.8;
    const pts = [0, 0.5, 1].map((t) => {
      const b = a + (t - 0.5) * span, q = rr + Math.sin(t * Math.PI) * 0.03 * (r() - 0.3);
      return [Math.cos(b) * q, y + (r() - 0.5) * 0.03, Math.sin(b) * q];
    });
    k.add('matte', tube(pts, 0.007, 5, 3), ['#d3ac5f', '#c1974c', '#e1c17a', '#a98340'][i % 4], { pool: 0.15 });
  }
  k.add('matte', new THREE.CircleGeometry(radius * 0.9, 24).rotateX(-Math.PI / 2), '#b08a4c', { pos: [0, 0.016, 0], mottle: 0.3 });
}

// one nest as a geometry of its own, for the hens that sit at each new generation
export function nestGeometry() {
  const k = new Kiln(77);
  strawNest(k, 0.27);
  const g = mergeGeometries(k.matte, false);
  k.matte.forEach((m) => m.dispose());
  return g;
}

export function buildProps() {
  const k = new Kiln(3);
  k.at(-2.72, -2.6, 0.8, 0.96, () => coop(k));
  k.at(-3.5, -1.15, 0, 1, () => palm(k, 2.35, -0.2));
  k.at(-3.3, -1.9, 0, 0.9, () => palm(k, 1.8, -0.12));
  k.at(2.05, -3.05, 0, 1, () => palm(k, 2.1, 0.22));
  k.at(2.72, -2.12, 0.4, 0.95, () => jar(k, '#6d4023', '#a9762f'));
  k.at(3.2, -1.52, 1.7, 0.66, () => jar(k, '#3f6a58', '#86a88c'));
  k.at(0.35, -3.32, 0.3, 0.9, () => basket(k));
  const green = ['#3f6249', '#557a4e', '#2f5443', '#6a8652'];
  for (const [x, z, s] of [[-0.95, -3.42, 0.3], [-0.55, -3.55, 0.22], [1.4, -3.35, 0.26], [3.4, -0.95, 0.24], [-3.55, -0.35, 0.26], [2.9, -2.55, 0.2]]) k.at(x, z, x, 1, () => shrub(k, s, green));
  k.at(-1.25, -3.12, 0, 1, () => strawNest(k, 0.22));
  k.at(1.0, -3.2, 0, 0.9, () => strawNest(k, 0.22));
  for (const [x, z] of [[-3.45, 0.55], [3.52, -0.2], [-1.55, -3.3], [0.95, -3.55], [2.5, -2.55], [-3.1, 1.55], [3.2, 1.35], [-0.15, -3.62], [1.8, -3.18], [-2.9, -0.75]]) k.at(x, z, 0, 1, () => tuft(k));
  // a few pebbles
  for (let i = 0; i < 40; i++) {
    const a = k.random() * TAU, r = 3.3 + k.random() * 0.14;
    k.add('glazed', new THREE.SphereGeometry(0.02 + k.random() * 0.03, 8, 6), ['#9a8066', '#c2ab8a', '#7d6a58'][i % 3], { pos: [Math.cos(a) * r, 0.008, Math.sin(a) * r], scale: [1.3, 0.6, 1] });
  }
  return k.build();
}
