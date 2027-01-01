// Things that appear only now and then: Hardy-Weinberg tiles, family pens, eggs, water, shadows, glints.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { canvasTexture, rng, TAU, clamp } from './util.js';
import { tiles, SQUARE } from './layout.js';
import { glaze, nestGeometry } from './pottery.js';

// ---- the unit square ------------------------------------------------------

const TILE = [
  { base: '#b7a797', speck: 'rgba(70,52,40,.25)', edge: '#2b2f33' }, // black: pale clay, dark glazed border
  { base: '#b4cbe2', speck: 'rgba(70,100,140,.25)', edge: '#4f6f97' }, // blue
  { base: '#d0d6d1', speck: 'rgba(66,92,130,.75)', edge: '#8196b2' }, // splash: pale with specks
];

function tileTexture(g) {
  const t = TILE[g], random = rng(20 + g);
  return canvasTexture(512, 512, (x) => {
    x.fillStyle = t.base; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      const cx = random() * 512, cy = random() * 512, r = 20 + random() * 90;
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      const c = random() < 0.5 ? '255,255,255' : '30,40,60';
      gr.addColorStop(0, `rgba(${c},.07)`); gr.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = gr; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    x.fillStyle = t.speck;
    for (let i = 0; i < (g === 2 ? 150 : 260); i++) {
      x.beginPath();
      x.ellipse(random() * 512, random() * 512, 1 + random() * (g === 2 ? 5 : 2), 1 + random() * (g === 2 ? 4 : 2), random() * 3, 0, TAU);
      x.fill();
    }
  });
}

// a small cream plaque with the gamete carved into it
function labelTexture(allele, letter, sex) {
  return canvasTexture(512, 192, (x, w, h) => {
    const plaque = (inset, r) => {
      x.beginPath();
      if (x.roundRect) x.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, r);
      else x.rect(inset, inset, w - 2 * inset, h - 2 * inset);
    };
    plaque(5, 60); x.fillStyle = '#fffaea'; x.fill();
    x.lineWidth = 10; x.strokeStyle = '#7b3a24'; x.stroke();
    x.textBaseline = 'middle';
    const parts = [[sex + ' ', '500 92px "IBM Plex Sans Thai", sans-serif', '#7b3a24', 0]];
    parts.push([allele, 'italic 700 132px "EB Garamond", Georgia, serif', '#1d120b', 0]);
    if (allele === 'bl') parts.push(['+', '700 84px "EB Garamond", Georgia, serif', '#1d120b', -40]);
    parts.push([' ' + letter, 'italic 700 150px "EB Garamond", Georgia, serif', letter === 'p' ? '#2e4f86' : '#7b3a24', -8]);
    let width = 0;
    for (const p of parts) { x.font = p[1]; width += x.measureText(p[0]).width; }
    const k = Math.min(1, (w - 44) / width);
    x.translate(w / 2, h / 2 + 8); x.scale(k, k);
    let at = -width / 2;
    for (const p of parts) {
      x.font = p[1];
      x.fillStyle = p[2]; x.fillText(p[0], at, p[3]);
      at += x.measureText(p[0]).width;
    }
  });
}

export function buildSquare() {
  const group = new THREE.Group();
  group.visible = false;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const mats = TILE.map((t, g) => glaze({ map: tileTexture(g), roughness: 0.6, clearcoat: 0.35 }));
  const edges = TILE.map((t) => glaze({ color: t.edge, roughness: 0.4 }));
  const cells = tiles(0.5).map((t) => {
    const cell = new THREE.Group();
    const rim = new THREE.Mesh(box, edges[t.g]);
    const face = new THREE.Mesh(box, mats[t.g]);
    rim.receiveShadow = face.receiveShadow = true;
    cell.add(rim, face);
    group.add(cell);
    return { cell, rim, face };
  });

  // labels stand upright towards the viewer and are never hidden by a bird
  const label = () => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    m.renderOrder = 5;
    group.add(m);
    return m;
  };
  const labels = { colBl: label(), colWt: label(), rowBl: label(), rowWt: label() };
  function paint() {
    const set = (m, t) => { m.material.map?.dispose(); m.material.map = t; m.material.needsUpdate = true; };
    set(labels.colBl, labelTexture('Bl', 'p', '♀'));
    set(labels.colWt, labelTexture('bl', 'q', '♀'));
    set(labels.rowBl, labelTexture('Bl', 'p', '♂'));
    set(labels.rowWt, labelTexture('bl', 'q', '♂'));
  }
  paint();
  document.fonts?.load('italic 500 40px "EB Garamond"').then(paint, () => {});

  let shown = 0;
  return {
    group,
    // p: where the cut is now, amount: 0 hidden .. 1 laid down
    // ppm: screen pixels per metre near the middle of the dish, so labels never get too small to read
    update(p, amount, ppm = 100) {
      shown = amount;
      group.visible = amount > 0.01;
      if (!group.visible) return;
      const a = clamp(amount, 0, 1);
      tiles(p).forEach((t, i) => {
        const { cell, rim, face } = cells[i];
        cell.visible = t.w > 0.03 && t.d > 0.03;
        if (!cell.visible) return;
        const w = Math.max(0.02, t.w - 0.055), d = Math.max(0.02, t.d - 0.055), e = Math.min(0.14, w * 0.3, d * 0.3);
        cell.position.set(t.x, 0, t.z);
        cell.scale.setScalar(0.85 + 0.15 * a);
        rim.scale.set(w, 0.026 * a + 0.001, d); rim.position.y = 0.013 * a;
        face.scale.set(Math.max(0.005, w - e), 0.03 * a + 0.001, Math.max(0.005, d - e)); face.position.y = 0.017 * a;
      });
      const h = SQUARE.side / 2, cut = p * SQUARE.side;
      const lw = clamp(96 / ppm, 1.14, 1.62), lh = lw * 0.375;
      const place = (m, x, z) => { m.position.set(x, 0.12, z); m.scale.set(lw * a + 0.001, lh * a + 0.001, 1); };
      // keep the two labels from running into each other when one side is very narrow
      const xb = clamp(-h + cut / 2, -h + 0.3, h - lw - 0.35), xw = clamp(-h + cut + (SQUARE.side - cut) / 2, xb + lw + 0.08, h - 0.3);
      place(labels.colBl, SQUARE.x + xb, SQUARE.z - h - 0.36);
      place(labels.colWt, SQUARE.x + xw, SQUARE.z - h - 0.36);
      const zb = clamp(-h + cut / 2, -h + 0.25, h - 1.25), zw = clamp(-h + cut + (SQUARE.side - cut) / 2, zb + lh * 1.6, h - 0.25);
      const left = SQUARE.x - h - lw / 2 - 0.08;
      place(labels.rowBl, left, SQUARE.z + zb);
      place(labels.rowWt, left, SQUARE.z + zw);
    },
    get amount() { return shown; },
    dispose() { Object.values(labels).forEach((m) => m.material.map?.dispose()); },
  };
}

// ---- family pens ----------------------------------------------------------

function penGeometry() {
  const parts = [];
  const R = 0.66;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    parts.push(new THREE.CylinderGeometry(0.014, 0.017, 0.19, 5).translate(Math.cos(a) * R, 0.095, Math.sin(a) * R));
  }
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU, r = R + ((i + k) % 2 ? 0.02 : -0.02);
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.04 + k * 0.058, Math.sin(a) * r));
    }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 108, 0.014, 5, true));
  }
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()), false);
  parts.forEach((p) => p.dispose());
  return g;
}

export function buildPens(capacity = 12) {
  const ring = new THREE.InstancedMesh(penGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xa97e46, roughness: 0.65, clearcoat: 0.3 }), capacity);
  const floor = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.65, 40).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: 0xc7a96e, roughness: 0.9 }), capacity,
  );
  floor.receiveShadow = true;
  ring.frustumCulled = floor.frustumCulled = false;
  const group = new THREE.Group();
  group.add(floor, ring);
  group.visible = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  return {
    group,
    update(spots, amount) {
      group.visible = amount > 0.01 && spots.length > 0;
      if (!group.visible) return;
      ring.count = floor.count = Math.min(spots.length, capacity);
      for (let i = 0; i < ring.count; i++) {
        M.compose(P.set(spots[i].x, 0.004, spots[i].z), Q.identity(), S.set(amount, amount, amount));
        ring.setMatrixAt(i, M); floor.setMatrixAt(i, M);
      }
      ring.instanceMatrix.needsUpdate = floor.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---- eggs and nests -------------------------------------------------------

export function buildEggs(eggParts, halfParts, capacity) {
  const group = new THREE.Group();
  const make = (geometry, material, n) => {
    const m = new THREE.InstancedMesh(geometry, material, n);
    m.frustumCulled = false; m.count = 0; m.visible = false;
    group.add(m);
    return m;
  };
  // halves are placed side by side in the file: centre each on its own origin
  const halves = halfParts.map((p) => {
    const g = p.geometry.clone();
    g.computeBoundingBox();
    const b = g.boundingBox;
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    return make(g, p.material, capacity);
  });
  const whole = make(eggParts[0].geometry, eggParts[0].material, capacity);
  const nests = make(nestGeometry(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 6);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const put = (m, x, y, z, s, rx = 0, ry = 0, rz = 0) => {
    if (s <= 0.001 || m.count >= m.instanceMatrix.count) return;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(s, s, s));
    m.setMatrixAt(m.count++, M);
  };
  const all = [whole, nests, ...halves];
  return {
    group, put, whole, nests, halves,
    begin() { all.forEach((m) => (m.count = 0)); },
    end() { all.forEach((m) => { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }); },
  };
}

// ---- events ---------------------------------------------------------------

export function buildEffects() {
  const group = new THREE.Group();
  // glassy water held by the dish
  const ripples = canvasTexture(512, 512, (x) => {
    const random = rng(8);
    x.fillStyle = '#7fa9a6'; x.fillRect(0, 0, 512, 512);
    x.lineCap = 'round';
    for (let i = 0; i < 340; i++) {
      x.strokeStyle = random() < 0.5 ? 'rgba(232,246,240,.45)' : 'rgba(46,96,100,.25)';
      x.lineWidth = 1 + random() * 4;
      const cx = random() * 512, cy = random() * 512, r = 8 + random() * 30;
      x.beginPath(); x.arc(cx, cy, r, 3.5, 3.5 + random() * 1.6); x.stroke();
    }
  });
  ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
  ripples.repeat.set(1.5, 1.5);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(3.74, 96).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ map: ripples, transparent: true, opacity: 0.62, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.06, depthWrite: false }),
  );
  water.visible = false;
  water.renderOrder = 3;

  // the shadow of a hawk: wings, fanned tail, head
  const hawkTex = canvasTexture(512, 320, (x) => {
    x.filter = 'blur(9px)';
    x.fillStyle = 'rgba(40,26,20,.9)';
    x.beginPath();
    x.moveTo(256, 60);
    x.bezierCurveTo(285, 75, 280, 110, 300, 118);
    x.bezierCurveTo(370, 85, 440, 92, 500, 128);
    const finger = (px, py) => x.lineTo(px, py);
    [[462, 136], [494, 156], [446, 158], [470, 184], [420, 174]].forEach((p) => finger(...p));
    x.bezierCurveTo(360, 165, 320, 180, 290, 195);
    x.lineTo(318, 275); x.quadraticCurveTo(256, 298, 194, 275); x.lineTo(222, 195);
    x.bezierCurveTo(192, 180, 152, 165, 92, 174);
    [[42, 184], [66, 158], [18, 156], [50, 136], [12, 128]].forEach((p) => finger(...p));
    x.bezierCurveTo(72, 92, 142, 85, 212, 118);
    x.bezierCurveTo(232, 110, 227, 75, 256, 60);
    x.fill();
  }, { srgb: true });
  const hawk = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.62).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: hawkTex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, opacity: 0.3 }),
  );
  hawk.visible = false;
  hawk.renderOrder = 4;

  const star = canvasTexture(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 40);
    g.addColorStop(0, 'rgba(255,250,222,1)'); g.addColorStop(0.35, 'rgba(255,214,110,.75)'); g.addColorStop(1, 'rgba(255,196,80,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#fff3c4'; x.strokeStyle = '#d99a2b'; x.lineWidth = 2;
    x.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, r = i % 2 ? 9 : 60;
      x[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    x.closePath(); x.fill(); x.stroke();
  });
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, depthTest: false, transparent: true, toneMapped: false }));
  glint.visible = false;
  glint.renderOrder = 6;

  // stepping stones for birds that come from the neighbour
  const path = new THREE.Group();
  const stone = new THREE.CylinderGeometry(0.17, 0.19, 0.035, 14);
  const stoneMat = glaze({ color: 0xb59572, roughness: 0.6 });
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(stone, stoneMat);
    s.position.set(-3.75 + i * 0.22, 0.24 * Math.max(0, 1 - i / 2.5) + 0.012, 1.15 + Math.sin(i * 1.9) * 0.14 - i * 0.04);
    s.scale.setScalar(0.65 + ((i * 7) % 5) * 0.08);
    path.add(s);
  }
  path.visible = false;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.017, 10, 64).rotateX(Math.PI / 2), glaze({ color: 0xd8a441, roughness: 0.25 }));
  ring.visible = false;

  group.add(water, hawk, glint, path, ring);
  return { group, water, ripples, hawk, glint, path, ring };
}
