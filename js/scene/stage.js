// The still world: paper backdrop, lights, the hand-thrown dish and the things standing on it.
import * as THREE from 'three';
import { RoomEnvironment } from '../../vendor/RoomEnvironment.js';
import { asset, canvasTexture, rng, TAU } from './util.js';
import { buildDish, buildProps } from './pottery.js';
import { buildDragonJars } from './ong.js';

export function buildStage(renderer, redraw) {
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.42;
  pm.dispose();

  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x9a7c60, 0.6));
  const key = new THREE.DirectionalLight(0xffe0b4, 2.15);
  key.position.set(-5, 8, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  const c = key.shadow.camera;
  c.left = -5.8; c.right = 5.2; c.top = 5.2; c.bottom = -6.4; c.near = 2; c.far = 22;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  scene.add(key);
  // a cool light from behind so that black birds keep their outline
  const rim = new THREE.DirectionalLight(0xcfe0ff, 0.9);
  rim.position.set(4, 3.5, -6);
  scene.add(rim);

  scene.add(buildDish());
  scene.add(buildProps());
  scene.add(buildDragonJars([
    { x: 2.74, z: -2.06, s: 0.66, turn: 0.6, dark: false, lid: true },
    { x: 3.2, z: -1.5, s: 0.54, turn: -1.35, dark: true },
    { x: 2.22, z: -2.52, s: 0.46, turn: 2.2, dark: true, lid: true },
  ], redraw));
  return { scene, key };
}

// Watercolour hills behind the dish, drawn in screen space with its own camera.
export function buildBackdrop(redraw) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  const loader = new THREE.TextureLoader();
  const plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const make = (file, opacity) => {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, toneMapped: false });
    const mesh = new THREE.Mesh(plane, mat);
    loader.load(asset(`bg/${file}.webp`), (loaded) => {
      const img = loaded.image;
      const t = canvasTexture(img.width, img.height, (x, w, h) => {
        x.drawImage(img, 0, 0);
        x.globalCompositeOperation = 'destination-in';
        const g = x.createLinearGradient(0, h * 0.62, 0, h * 0.99);
        g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
      });
      loaded.dispose();
      mat.map = t; mat.opacity = opacity; mat.needsUpdate = true;
      redraw();
    });
    scene.add(mesh);
    return mesh;
  };
  const f = make('phet_f', 0.85), l = make('phet_l', 0.6), r = make('phet_r', 0.6);
  return {
    scene, camera,
    // width, height of the canvas and the horizon line, all in CSS px from the top
    layout(w, h, horizon) {
      camera.right = w; camera.top = h; camera.updateProjectionMatrix();
      const y = h - horizon;
      const fw = Math.max(w, 900);
      f.scale.set(fw, fw / 4, 1); f.position.set(w / 2, y - fw * 0.075, 0);
      const sw = Math.max(w * 0.42, 300);
      l.scale.set(sw, sw / 1.9, 1); l.position.set(sw / 2, y - sw * 0.14, 0);
      r.scale.set(sw, sw / 1.9, 1); r.position.set(w - sw / 2, y - sw * 0.14, 0);
    },
  };
}

// soft round contact shadows, one instance per bird
export function buildBlobs(capacity) {
  const tex = canvasTexture(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(70,45,28,.62)');
    g.addColorStop(0.55, 'rgba(70,45,28,.3)');
    g.addColorStop(1, 'rgba(70,45,28,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  });
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }), capacity);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let n = 0;
  return {
    mesh,
    begin() { n = 0; },
    add(x, y, z, heading, w, d) {
      if (n >= capacity || w <= 0.001) return;
      M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, heading), S.set(w, 1, d));
      mesh.setMatrixAt(n++, M);
    },
    end() { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; },
  };
}

export { rng, TAU };
