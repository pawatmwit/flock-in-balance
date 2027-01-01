// Loads the glazed birds and eggs and bakes node transforms into plain float geometry.
// Bird space afterwards: metres, feet at y = 0, looking along +z.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/meshopt_decoder.module.js';
import { asset, clamp } from './util.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const COLORS = ['black', 'blue', 'splash'];

function floatAttr(a) {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.BufferAttribute(out, a.itemSize);
}

// [{geometry, material, name}] for one file
export async function loadParts(name) {
  const gltf = await loader.loadAsync(asset(`models/${name}.glb`));
  gltf.scene.updateMatrixWorld(true);
  const parts = [];
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.geometry;
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) if (src.attributes[k]) g.setAttribute(k, floatAttr(src.attributes[k]));
    g.setIndex(src.index);
    g.applyMatrix4(o.matrixWorld);
    parts.push({ geometry: g, material: o.material, name: o.name, node: o.parent?.name || o.name });
  });
  return parts;
}

// Chicks have separate eyes, beak and down: bake every colour map into vertex colours and merge to one mesh.
function pixels(tex) {
  const img = tex.image;
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  return { data: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
}
export function mergeToVertexColors(parts) {
  const pos = [], nor = [], col = [], idx = [];
  const c = new THREE.Color();
  let base = 0;
  for (const { geometry: g, material: m } of parts) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    const map = m.map && uv ? pixels(m.map) : null;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      if (map) {
        const u = uv.getX(i) - Math.floor(uv.getX(i)), v = uv.getY(i) - Math.floor(uv.getY(i));
        const o = (clamp(Math.floor(v * map.h), 0, map.h - 1) * map.w + clamp(Math.floor(u * map.w), 0, map.w - 1)) * 4;
        c.setRGB(map.data[o] / 255, map.data[o + 1] / 255, map.data[o + 2] / 255, THREE.SRGBColorSpace);
      } else c.copy(m.color);
      col.push(c.r, c.g, c.b);
    }
    const ix = g.index;
    for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i));
    base += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}

// measurements the joint shader needs (same rules as in Chicken & Egg)
export function shapeOf(geometry) {
  const p = geometry.attributes.position;
  geometry.computeBoundingBox();
  const H = geometry.boundingBox.max.y;
  let top = 0.3 * H, flank = 0.1 * H;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)), y = p.getY(i) / H, z = p.getZ(i) / H;
    if (z > -0.22 && z < -0.15 && x < 0.1 * H) top = Math.min(top, p.getY(i));
    if (y > 0.45 && y < 0.65 && z > -0.15 && z < 0.1) flank = Math.max(flank, x);
  }
  const legTop = clamp(top + 0.08 * H, 0.15 * H, 0.28 * H);
  return { height: H, legTop, drop: Math.min(0.13 * H, 0.6 * (legTop - 0.035 * H)), flank };
}
