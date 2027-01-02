// โอ่งมังกรราชบุรี, the Ratchaburi dragon jar: narrow flat foot, wide belly, small mouth with a thick rolled rim,
// glossy reddish-brown ash glaze over a yellow slip (ดินติดดอก). Pattern bands at the mouth and the base, and on the
// belly two dragons in clouds, each after a pearl. Scales are combed in, whiskers and claws drawn with a fine stick
// (technique and zones after Pokaisawan and Jawaut 2023). The painting was drawn for this game.
import * as THREE from 'three';
import { lerp } from './util.js';

// painted by tools/ong-paint.js
const load = (name, srgb, done) => {
  const t = new THREE.TextureLoader().load(new URL(`../../assets/${name}.webp`, import.meta.url).href, () => done?.());
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// foot to lip, then a little way down inside
const PROFILE = [[0.22, 0], [0.232, 0.012], [0.262, 0.08], [0.325, 0.2], [0.388, 0.33], [0.428, 0.46], [0.436, 0.56], [0.412, 0.66], [0.348, 0.745], [0.268, 0.795], [0.236, 0.812], [0.23, 0.83], [0.244, 0.846], [0.268, 0.856], [0.274, 0.876], [0.256, 0.893], [0.222, 0.896]];

// a round wooden lid of planks with a handle across it, a little wider than the lip
function buildLid() {
  const lid = new THREE.Group(), R = 0.31, n = 5, w = (R * 2) / n;
  const wood = ['#a87a4e', '#b98b5c', '#9c6e44'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 }));
  for (let i = 0; i < n; i++) {
    const a = -R + i * w + 0.003, b = a + w - 0.006, s = new THREE.Shape();
    for (let k = 0; k <= 8; k++) { const x = lerp(a, b, k / 8); s.lineTo(x, Math.sqrt(Math.max(0, R * R - x * x))); }
    for (let k = 8; k >= 0; k--) { const x = lerp(a, b, k / 8); s.lineTo(x, -Math.sqrt(Math.max(0, R * R - x * x))); }
    lid.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: false }).rotateX(-Math.PI / 2), wood[(i * 2) % 3]));
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.06), wood[2]), grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.06, 16), wood[0]);
  bar.position.y = 0.045; grip.position.y = 0.09;
  lid.add(bar, grip);
  lid.position.y = 0.896; lid.rotation.y = 0.5;
  lid.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return lid;
}

// jars: [{ x, z, s, turn, dark, lid }], dark: more iron in the glaze
export function buildDragonJars(list, redraw) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(PROFILE.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  const geometry = new THREE.LatheGeometry(curve.getSpacedPoints(72).map((p) => new THREE.Vector2(p.x, p.y)), 72);
  const inside = new THREE.LatheGeometry([[0.222, 0.896], [0.2, 0.88], [0.196, 0.83], [0.24, 0.77], [0.33, 0.69]].map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const water = new THREE.CircleGeometry(0.3, 32).rotateX(-Math.PI / 2).translate(0, 0.72, 0);
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x4a2412, roughness: 0.5, clearcoat: 0.5, side: THREE.DoubleSide });
  const wet = new THREE.MeshPhysicalMaterial({ color: 0x1f3a3a, roughness: 0.05, clearcoat: 1 });
  const bumpMap = load('ong_relief', false, redraw), mats = new Map();
  for (const j of list) {
    if (!mats.has(j.dark)) mats.set(j.dark, new THREE.MeshPhysicalMaterial({ map: load(j.dark ? 'ong_dark' : 'ong_light', true, redraw), bumpMap, bumpScale: 2.2, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.14, envMapIntensity: 1.15 }));
    const one = new THREE.Group(), body = new THREE.Mesh(geometry, mats.get(j.dark));
    body.castShadow = body.receiveShadow = true;
    one.add(body);
    if (j.lid) one.add(buildLid()); else one.add(new THREE.Mesh(inside, dark), new THREE.Mesh(water, wet));
    one.position.set(j.x, 0, j.z); one.scale.setScalar(j.s); one.rotation.y = -Math.PI / 2 + j.turn;
    group.add(one);
  }
  return group;
}
