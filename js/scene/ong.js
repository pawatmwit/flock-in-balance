// โอ่งมังกรราชบุรี, the Ratchaburi dragon jar: narrow flat foot, wide belly, small mouth with a thick rolled rim,
// glossy reddish-brown ash glaze over a yellow slip (ดินติดดอก). Pattern bands at the mouth and the base, and on the
// belly two dragons in clouds, each after a pearl. Scales are combed in, whiskers and claws drawn with a fine stick
// (technique and zones after Pokaisawan and Jawaut 2023). Every line here is drawn for this game.
import * as THREE from 'three';
import { canvasTexture, rng, TAU, lerp } from './util.js';

const W = 2048, H = 1024;
const SLIP = '#e6bb62', CUT = '#6b3212';

// foot to lip, then a little way down inside
const PROFILE = [[0.22, 0], [0.232, 0.012], [0.262, 0.08], [0.325, 0.2], [0.388, 0.33], [0.428, 0.46], [0.436, 0.56], [0.412, 0.66], [0.348, 0.745], [0.268, 0.795], [0.236, 0.812], [0.23, 0.83], [0.244, 0.846], [0.268, 0.856], [0.274, 0.876], [0.256, 0.893], [0.222, 0.896]];

// one dragon, head on the left looking back over its body, in a box about 900 wide and 380 high
function dragon(x, slip, cut, random) {
  const N = 150, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    // neck rises from the chest, the body swings in three waves and thins to the tail
    const px = 130 + 730 * t - 60 * Math.sin(t * Math.PI) * (1 - t);
    const py = 190 + Math.sin(t * 11.6 + 3.9) * lerp(112, 74, t) * Math.min(1, 0.72 + t);
    pts.push([px, py, t < 0.08 ? lerp(32, 45, t / 0.08) : lerp(46, 7, ((t - 0.08) / 0.92) ** 1.5)]);
  }
  const normal = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const stroke = (list, w0, w1, color) => { // a finger drawn line that thins out
    for (let i = 0; i < list.length - 1; i++) { const u = i / (list.length - 1); x.strokeStyle = color; x.lineWidth = lerp(w0, w1, u); x.beginPath(); x.moveTo(...list[i]); x.lineTo(...list[i + 1]); x.stroke(); }
  };
  const curve = (p0, p1, p2, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; return [a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]; });
  x.lineCap = 'round'; x.lineJoin = 'round';

  // legs behind the body, each with four spread claws
  const leg = (i, side, lean) => {
    const [px, py] = pts[i], knee = [px + lean * 62, py + side * 58], foot = [px + lean * 6, py + side * 96];
    stroke(curve([px, py], knee, foot, 10), 38, 19, slip);
    for (const a of [-1.15, -0.45, 0.25, 0.95]) {
      const dir = (side > 0 ? Math.PI / 2 : -Math.PI / 2) + a, tip = [foot[0] + Math.cos(dir) * 40, foot[1] + Math.sin(dir) * 33];
      stroke(curve(foot, [foot[0] + Math.cos(dir - 0.5) * 24, foot[1] + Math.sin(dir - 0.5) * 22], tip, 6), 13, 3, slip);
    }
    stroke(curve([knee[0] - 4, knee[1]], [knee[0] + lean * 34, knee[1] - 8], [knee[0] + lean * 52, knee[1] - side * 22], 6), 7, 1.5, slip);
  };
  leg(20, 1, 1); leg(38, -1, 1); leg(84, 1, 1); leg(100, -1, 1);

  // fins along the back
  x.fillStyle = slip;
  for (let i = 9; i < N - 6; i += 4) {
    const [nx, ny] = normal(i), [px, py, r] = pts[i], [qx, qy] = pts[i + 3], k = r + 6 + r * 0.42;
    x.beginPath(); x.moveTo(px - nx * r * 0.85, py - ny * r * 0.85); x.lineTo(qx - nx * k, qy - ny * k); x.lineTo(qx - nx * r * 0.6, qy - ny * r * 0.6); x.fill();
  }
  // body
  for (const [px, py, r] of pts) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
  // combed scales on the back, bars on the belly
  x.strokeStyle = cut;
  for (let i = 5; i < N - 12; i += 2) {
    const [nx, ny] = normal(i), [px, py, r] = pts[i], dir = Math.atan2(nx, -ny);
    const rows = r > 24 ? 4 : r > 14 ? 3 : 2, step = (r * 1.25) / rows;
    x.lineWidth = Math.max(1.3, r * 0.075);
    for (let k = 0; k < rows; k++) {
      const o = -r * 0.78 + (k + ((i >> 1) % 2 ? 0.5 : 0)) * step;
      x.beginPath(); x.arc(px + nx * o, py + ny * o, step * 0.56, dir - 1.25, dir + 1.25); x.stroke();
    }
    x.beginPath(); x.moveTo(px + nx * r * 0.56, py + ny * r * 0.56); x.lineTo(px + nx * r * 0.97, py + ny * r * 0.97); x.stroke();
  }
  x.lineWidth = 2.6; x.beginPath();
  for (let i = 4; i < N - 12; i++) { const [nx, ny] = normal(i), [px, py, r] = pts[i]; x[i === 4 ? 'moveTo' : 'lineTo'](px + nx * r * 0.52, py + ny * r * 0.52); }
  x.stroke();
  // flame at the tail
  const [tx, ty] = pts[N];
  for (const [dx, dy] of [[52, -30], [64, 0], [50, 30], [28, -44], [28, 42]]) stroke(curve([tx - 8, ty], [tx + dx * 0.5, ty + dy * 0.2], [tx + dx, ty + dy], 7), 11, 2, slip);

  // head
  const [hx, hy] = pts[0];
  x.save(); x.translate(hx - 12, hy - 8); x.scale(1.28, 1.28);
  for (const [dx, dy, b] of [[74, -58, -30], [92, -26, -12], [86, 8, 14], [66, 40, 30]]) stroke(curve([8, -4], [dx * 0.5, dy * 0.5 + b], [dx, dy], 9), 15, 2, slip); // mane
  for (const o of [0, 20]) { stroke(curve([2 + o, -22], [34 + o, -66], [78 + o, -84 + o * 0.4], 10), 11, 3.5, slip); stroke(curve([36 + o, -62], [40 + o, -80], [30 + o, -94], 5), 6, 2, slip); } // horns
  x.fillStyle = slip;
  x.beginPath(); x.ellipse(2, -2, 38, 33, 0, 0, TAU); x.fill();
  x.beginPath(); x.moveTo(4, -32); x.bezierCurveTo(-30, -34, -42, -18, -66, -26); x.bezierCurveTo(-88, -32, -92, -6, -78, 0); x.bezierCurveTo(-60, 8, -40, 2, -18, 6); x.lineTo(14, 6); x.fill(); // upper jaw and nose
  x.beginPath(); x.moveTo(-10, 12); x.bezierCurveTo(-34, 14, -48, 34, -68, 28); x.bezierCurveTo(-66, 46, -38, 50, -16, 40); x.lineTo(16, 26); x.fill(); // lower jaw
  stroke(curve([-20, 14], [-44, 16], [-62, 12], 6), 6, 2, slip); // tongue
  for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-70 + i * 14, 1); x.lineTo(-66 + i * 14, 12); x.lineTo(-61 + i * 14, 2); x.fill(); }
  for (const [dx, dy] of [[-40, 76], [-22, 84], [-4, 78]]) stroke(curve([-26, 38], [dx - 8, 56], [dx, dy], 6), 7, 1.5, slip); // beard
  for (const s of [-1, 1]) stroke(curve([-76, -14], [-104, -14 + s * 46], [-132, -20 + s * 28], 10), 5.5, 1.5, slip); // whiskers
  x.fillStyle = cut; x.beginPath(); x.ellipse(-12, -14, 9, 7.5, 0, 0, TAU); x.fill();
  x.fillStyle = slip; x.beginPath(); x.arc(-14, -15, 3, 0, TAU); x.fill();
  x.strokeStyle = cut; x.lineWidth = 3.4;
  x.beginPath(); x.arc(-10, -15, 15, 3.5, 5.9); x.stroke();
  x.beginPath(); x.arc(-78, -16, 5, 0.4, 4.4); x.stroke();
  x.beginPath(); x.moveTo(24, -18); x.quadraticCurveTo(12, 2, 24, 20); x.stroke();
  x.restore();
}

// a curl of cloud
function cloud(x, cx, cy, s, slip, flip = 1) {
  x.save(); x.translate(cx, cy); x.scale(s * flip, s); x.strokeStyle = slip; x.lineCap = 'round'; x.lineWidth = 9;
  for (const [ox, r] of [[-24, 15], [4, 21], [32, 14]]) { x.beginPath(); for (let a = 0; a <= 4.6; a += 0.2) x.lineTo(ox + Math.cos(a + 2.6) * r * (1 - a / 6.4), Math.sin(a + 2.6) * r * (1 - a / 6.4)); x.stroke(); }
  x.lineWidth = 7; x.beginPath(); x.moveTo(-44, 15); x.quadraticCurveTo(10, 32, 78, 11); x.stroke();
  x.restore();
}

function pearl(x, cx, cy, slip, cut) {
  x.save(); x.translate(cx, cy); x.strokeStyle = x.fillStyle = slip; x.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const a = -2.9 + i * 0.44; x.lineWidth = 7; x.beginPath(); x.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); x.quadraticCurveTo(Math.cos(a) * 34, Math.sin(a) * 30, Math.cos(a + 0.3) * 44, Math.sin(a + 0.3) * 46); x.stroke(); }
  x.beginPath(); x.arc(0, 0, 20, 0, TAU); x.fill();
  x.strokeStyle = cut; x.lineWidth = 3; x.beginPath(); for (let a = 0; a < 9; a += 0.3) x.lineTo(Math.cos(a) * (13 - a * 1.2), Math.sin(a) * (13 - a * 1.2)); x.stroke();
  x.restore();
}

// all the slip work. y = 0 at the lip, H at the foot
function pattern(x, slip, cut) {
  const random = rng(41);
  const line = (y, w) => { x.fillStyle = slip; x.fillRect(0, y, W, w); };
  // mouth: a stencilled ring of flowers between lines
  line(205, 7); line(306, 7);
  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * (W / 16), cy = 259;
    x.fillStyle = slip;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * 21, cy + Math.sin(a) * 18, 15, 10, a, 0, TAU); x.fill(); }
    x.fillStyle = cut; x.beginPath(); x.arc(cx, cy, 8, 0, TAU); x.fill();
    x.strokeStyle = slip; x.lineWidth = 6; x.lineCap = 'round';
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + 46, cy + s * 4); x.quadraticCurveTo(cx + 64, cy + s * 34, cx + 82, cy + s * 8); x.stroke(); }
  }
  // belly: two dragons
  for (const o of [0, W / 2]) {
    x.save(); x.translate(o + 72, 322); x.scale(0.95, 1); dragon(x, slip, cut, random); x.restore();
    pearl(x, o + 46, 410, slip, cut);
    for (const [cx, cy, s, f] of [[330, 352, 0.95, 1], [565, 352, 0.8, -1], [740, 350, 0.9, 1], [915, 392, 0.95, -1], [60, 560, 0.95, 1], [120, 672, 1, -1], [300, 690, 0.9, 1], [480, 668, 1, -1], [690, 694, 0.95, 1], [880, 650, 1.05, -1], [985, 540, 0.75, 1]]) cloud(x, o + cx, cy, s, slip, f);
  }
  // base: waves, then a row of upright leaves
  line(738, 7); line(806, 6);
  x.strokeStyle = slip; x.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const cx = (i + 0.5) * (W / 24); x.lineWidth = 6;
    for (const r of [34, 20, 7]) { x.beginPath(); x.arc(cx, 798, r, Math.PI, TAU); x.stroke(); }
  }
  for (let i = 0; i < 28; i++) {
    const cx = (i + 0.5) * (W / 28); x.lineWidth = 5;
    x.beginPath(); x.moveTo(cx - 26, 822); x.quadraticCurveTo(cx - 20, 872, cx, 890); x.quadraticCurveTo(cx + 20, 872, cx + 26, 822); x.stroke();
    x.beginPath(); x.moveTo(cx, 830); x.lineTo(cx, 862); x.stroke();
  }
}

// dark 0..1: how much iron is in the glaze
function colorMap(dark, seed) {
  return canvasTexture(W, H, (x) => {
    const random = rng(seed);
    const g = x.createLinearGradient(0, 0, 0, H), mix = (a, b) => `#${new THREE.Color(a).lerp(new THREE.Color(b), dark).getHexString()}`;
    g.addColorStop(0, mix('#6b3414', '#43200e')); g.addColorStop(0.2, mix('#7d4018', '#4f2610')); g.addColorStop(0.55, mix('#6a3012', '#40200e')); g.addColorStop(0.88, mix('#51240f', '#331809')); g.addColorStop(0.965, mix('#431d0c', '#2b1408')); g.addColorStop(0.985, '#a7603c'); g.addColorStop(1, '#a7603c');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // the ash glaze runs: lighter and darker streaks
    for (let i = 0; i < 700; i++) {
      const u = random() * W, y = random() * H * 0.8, len = 60 + random() * 260, c = random() < 0.5 ? '214,140,60' : '48,20,8', s = x.createLinearGradient(0, y, 0, y + len);
      s.addColorStop(0, `rgba(${c},0)`); s.addColorStop(0.4, `rgba(${c},.13)`); s.addColorStop(1, `rgba(${c},0)`);
      x.strokeStyle = s; x.lineWidth = 2 + random() * 12; x.beginPath(); x.moveTo(u, y); x.lineTo(u + (random() - 0.5) * 8, y + len); x.stroke();
    }
    pattern(x, mix(SLIP, '#cf9d48'), CUT);
    // the glaze lies over the slip: a thin amber wash, thicker low down, and pin holes
    const w = x.createLinearGradient(0, 200, 0, H); w.addColorStop(0, 'rgba(176,98,30,.1)'); w.addColorStop(1, 'rgba(112,52,16,.34)');
    x.fillStyle = w; x.fillRect(0, 200, W, H * 0.97 - 200);
    for (let i = 0; i < 2600; i++) { x.fillStyle = random() < 0.6 ? 'rgba(44,18,6,.4)' : 'rgba(240,196,120,.28)'; x.beginPath(); x.arc(random() * W, random() * H, 0.6 + random() * 1.8, 0, TAU); x.fill(); }
  });
}
const reliefMap = () => canvasTexture(W, H, (x) => { x.fillStyle = '#404040'; x.fillRect(0, 0, W, H); x.filter = 'blur(1.5px)'; pattern(x, '#e0e0e0', '#808080'); }, { srgb: false });

// jars: [{ x, z, s, turn, dark }]
export function buildDragonJars(list) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(PROFILE.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  const geometry = new THREE.LatheGeometry(curve.getSpacedPoints(72).map((p) => new THREE.Vector2(p.x, p.y)), 72);
  const inside = new THREE.LatheGeometry([[0.222, 0.896], [0.2, 0.88], [0.196, 0.83], [0.24, 0.77], [0.33, 0.69]].map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const water = new THREE.CircleGeometry(0.3, 32).rotateX(-Math.PI / 2).translate(0, 0.72, 0);
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x4a2412, roughness: 0.5, clearcoat: 0.5, side: THREE.DoubleSide });
  const wet = new THREE.MeshPhysicalMaterial({ color: 0x1f3a3a, roughness: 0.05, clearcoat: 1 });
  const bumpMap = reliefMap(), mats = new Map();
  for (const j of list) {
    if (!mats.has(j.dark)) mats.set(j.dark, new THREE.MeshPhysicalMaterial({ map: colorMap(j.dark, 60 + mats.size), bumpMap, bumpScale: 2.2, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.14, envMapIntensity: 1.15 }));
    const one = new THREE.Group(), body = new THREE.Mesh(geometry, mats.get(j.dark));
    body.castShadow = body.receiveShadow = true;
    one.add(body, new THREE.Mesh(inside, dark), new THREE.Mesh(water, wet));
    one.position.set(j.x, 0, j.z); one.scale.setScalar(j.s); one.rotation.y = -Math.PI / 2 + j.turn;
    group.add(one);
  }
  return group;
}
