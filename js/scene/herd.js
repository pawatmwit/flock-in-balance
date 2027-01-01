// Instanced birds: one draw per kind, every bird posed by its own instance attributes.
// Joint shader adapted from Chicken & Egg: pose values are attributes here, not uniforms.
import * as THREE from 'three';

const ADULT = { neck: [0.66, 0.17], from: 0.56, to: 0.8, back: [0.02, 0.13], hip: 0.2, hipTo: 0.36 };
const CHICK = { neck: [0.62, 0.1], from: 0.52, to: 0.76, back: [-9, -8], hip: 0.14, hipTo: 0.34 };

const HEAD = /* glsl */`
attribute vec4 aPose; // head yaw, head pitch, body bow, crouch
attribute vec4 aLegs; // stepL, liftL, stepR, liftR
attribute vec4 aMove; // wings, tail, neck reach, neck rise
uniform vec4 uNeck, uHip, uBody, uWing;
uniform vec2 uBack, uTail;
mat3 poseX(float a){ float s=sin(a), c=cos(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 poseY(float a){ float s=sin(a), c=cos(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 poseZ(float a){ float s=sin(a), c=cos(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
float poseWing(vec3 p){
  float side = smoothstep(.45 * uBody.w, .9 * uBody.w, abs(p.x));
  float inside = 1. - smoothstep(.55, 1.2, length(vec2((p.y - uWing.x) / uWing.z, (p.z - uWing.y) / uWing.w)));
  float back = mix(.45, 1., 1. - smoothstep(uWing.y - uWing.w * .6, uWing.y + uWing.w * .8, p.z));
  return side * inside * back;
}
float poseTail(vec3 p){
  float H = uBody.x;
  return (1. - smoothstep(uTail.y - .11 * H, uTail.y + .04 * H, p.z)) * smoothstep(uTail.x - .22 * H, uTail.x - .06 * H, p.y);
}
`;

const NORMAL = (limbs) => /* glsl */`
float poseH = smoothstep(uNeck.z, uNeck.w, position.y) * smoothstep(uBack.x, uBack.y, position.z);
float poseB = smoothstep(uHip.x, uHip.y, position.y);
mat3 poseHead = poseY(aPose.x * poseH) * poseX(aPose.y * poseH);
mat3 poseBody = poseX(aPose.z * poseB);
float poseSide = sign(position.x);
float poseW = ${limbs ? 'poseWing(position)' : '0.'}, poseT = ${limbs ? 'poseTail(position)' : '0.'};
mat3 poseArm = poseZ(.55 * aMove.x * poseW * poseSide);
mat3 poseEnd = poseX(.42 * aMove.y * poseT);
objectNormal = poseBody * poseHead * poseEnd * poseArm * objectNormal;
`;

const VERTEX = (limbs) => /* glsl */`
{
  float H = uBody.x, top = uBody.y;
  vec3 p = position;
  vec3 shoulder = vec3(poseSide * .5 * uBody.w, uWing.x + .5 * uWing.z, p.z);
  p = shoulder + poseArm * (p - shoulder);
  p.y += .035 * H * aMove.x * poseW;
  vec3 root = vec3(p.x, uTail.x, uTail.y);
  p = root + poseEnd * (p - root);
  vec3 n = vec3(0., uNeck.x, uNeck.y), h = vec3(0., uHip.z, 0.);
  vec3 q = n + poseHead * (p - n);
  q += vec3(0., aMove.w, aMove.z) * H * poseH;
  q = h + poseBody * (q - h);
  ${limbs ? `
  float low = 1. - smoothstep(top * .7, top * 1.25, position.y);
  float near = smoothstep(-.21 * H, -.12 * H, position.z) * (1. - smoothstep(.2 * H, .28 * H, position.z));
  float left = low * near * smoothstep(0., .06 * H, position.x), right = low * near * smoothstep(0., .06 * H, -position.x);
  float toes = 1. - smoothstep(.02 * H, top * 1.15, position.y);
  float up = 1. - smoothstep(top * .2, top * 1.25, position.y);
  q.z += H * (aLegs.x * left + aLegs.z * right) * mix(toes, 1., .12);
  q.y += H * (aLegs.y * left + aLegs.w * right) * up;
  q.y -= aPose.w * uBody.z * smoothstep(.035 * H, top, position.y);
  float knee = smoothstep(.04 * H, top * .75, position.y) * (1. - smoothstep(top * .75, top * 1.4, position.y));
  q.z -= aPose.w * .07 * H * knee * near;
  ` : `q.y -= aPose.w * .16 * H * smoothstep(0., top, position.y);`}
  transformed = q;
}
`;

// a little colour grading keeps the three genotypes apart at a distance; red comb and wattles are left alone
const GRADE = {
  // The painted marks are too fine to survive at a distance, so splashes are added on the body:
  // light silver white ground with blue black flecks. The legs (low down) keep their own colour.
  splash: `
    vec3 ground = min(c * .98, vec3(.72, .75, .79));
    float n = fleck(vBird * 27.) * .72 + fleck(vBird * 61. + 7.3) * .28;
    float mark = smoothstep(.615, .685, n) * smoothstep(.26, .33, vBird.y / uTall) * smoothstep(.12, .3, c.g);
    graded = mix(ground, vec3(.05, .09, .17), mark * .92);`,
  blue: 'graded = mix(c, vec3(.115, .2, .335) * clamp(dot(c, vec3(.333)) / .2, .2, 1.7), .48);',
  black: 'graded = c;',
};
const NOISE = /* glsl */`
varying vec3 vBird;
uniform float uTall;
float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float fleck(vec3 p){
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;
const FRAGMENT = (kind) => /* glsl */`
{
  vec3 c = diffuseColor.rgb, graded;
  ${GRADE[kind]}
  diffuseColor.rgb = mix(graded, c, smoothstep(.04, .16, c.r - max(c.g, c.b)));
}
`;
const SHEEN = /* glsl */`
{
  float edge = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
  outgoingLight += vec3(.002, .03, .022) * edge * edge * (1. - smoothstep(.03, .12, diffuseColor.r));
}
`;

function patch(material, shape, { chick = false, male = false, tone = null }) {
  const J = chick ? CHICK : ADULT, H = shape.height, limbs = !chick;
  const uniforms = {
    uNeck: { value: new THREE.Vector4(J.neck[0] * H, J.neck[1] * H, J.from * H, J.to * H) },
    uHip: { value: new THREE.Vector4(J.hip * H, J.hipTo * H, J.hip * 1.3 * H, 0) },
    uBack: { value: new THREE.Vector2(J.back[0] * H, J.back[1] * H) },
    uBody: { value: new THREE.Vector4(H, shape.legTop, shape.drop, shape.flank) },
    uWing: { value: new THREE.Vector4((male ? 0.53 : 0.58) * H, -0.05 * H, 0.17 * H, 0.26 * H) },
    uTail: { value: new THREE.Vector2((male ? 0.55 : 0.6) * H, (male ? -0.2 : -0.24) * H) },
  };
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + NORMAL(limbs))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERTEX(limbs));
    if (!tone) return;
    s.uniforms.uTall = { value: H };
    // the flecks stay on the feathers: they are placed by the position before posing
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBird;')
      .replace('#include <begin_vertex>', 'vBird = position;\n#include <begin_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE);
    // a sharper mip level: the feather marks of the small textures carry the genotype
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, -1.0);\n#include <after_map>');
    s.fragmentShader = s.fragmentShader.replace('#include <after_map>', FRAGMENT(tone));
    if (tone === 'black') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', SHEEN + '#include <opaque_fragment>');
  };
  material.customProgramCacheKey = () => (limbs ? 'flock-pose' : 'flock-pose-small') + (tone || '');
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();

// one instanced mesh for one model
export class Herd {
  constructor(geometry, material, shape, capacity, opts = {}) {
    const g = geometry.clone();
    this.attr = {};
    for (const k of ['aPose', 'aLegs', 'aMove']) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, (this.attr[k] = a));
    }
    patch(material, shape, opts);
    this.mesh = new THREE.InstancedMesh(g, material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, C.setScalar(1));
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.capacity = capacity;
    this.shape = shape;
    this.n = 0;
  }
  begin() { this.n = 0; }
  // b: bird record with x, y, z, heading, scale, grow, shade, pose
  add(b, grow = b.grow) {
    const i = this.n;
    if (i >= this.capacity || grow <= 0.001) return;
    const s = b.scale * grow;
    M.compose(P.set(b.x, b.y, b.z), Q.setFromAxisAngle(UP, b.heading), S.set(s, s, s));
    this.mesh.setMatrixAt(i, M);
    this.mesh.setColorAt(i, C.setScalar(b.shade));
    const p = b.pose;
    this.attr.aPose.setXYZW(i, p.yaw, p.pitch, p.bow, p.crouch);
    this.attr.aLegs.setXYZW(i, p.stepL, p.liftL, p.stepR, p.liftR);
    this.attr.aMove.setXYZW(i, p.wings, p.tail, p.reach, p.rise);
    this.n++;
  }
  end() {
    const m = this.mesh;
    m.count = this.n;
    m.visible = this.n > 0;
    if (!this.n) return;
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
    for (const k in this.attr) this.attr[k].needsUpdate = true;
  }
}

export const newPose = () => ({ yaw: 0, pitch: 0, bow: 0, crouch: 0, wings: 0, tail: 0, reach: 0, rise: 0, stepL: 0, liftL: 0, stepR: 0, liftR: 0 });
