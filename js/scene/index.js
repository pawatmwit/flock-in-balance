// The farmyard. See docs/BRIEF.md for the contract.
import * as THREE from 'three';
import { buildBridge, bridgeHeight } from './bridge.js';
import { loadParts, mergeToVertexColors, shapeOf, COLORS } from './models.js';
import { Herd, newPose } from './herd.js';
import { buildStage, buildBackdrop, buildBlobs } from './stage.js';
import { buildSquare, buildPens, buildEggs, buildEffects } from './furniture.js';
import { buildCamera } from './camera.js';
import { behave, separate, makeBird, walkTo, HEIGHT } from './behave.js';
import * as layout from './layout.js';
import * as shows from './shows.js';
import { sample } from './sample.js';
import { rng, hash, clamp, ease } from './util.js';

const KINDS = [];
for (const c of COLORS) for (const s of ['f', 'm']) KINDS.push(c + '_' + s);

export async function createScene({ canvas, onProgress, reducedMotion = false, quality = 'auto', manual = false } = {}) {
  const narrow = Math.min(window.innerWidth, window.screen?.width || 1e4) < 600;
  const low = quality === 'low' || (quality === 'auto' && narrow);
  const maxBirds = low ? 48 : 90;
  const penCount = low ? 8 : 12;
  let dpr = Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 2);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: manual });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.autoClear = false;
  renderer.info.autoReset = false;

  let dirty = true, disposed = false, paused = false;
  const invalidate = () => { dirty = true; };

  // ---- load -------------------------------------------------------------
  const names = [...KINDS.map((k) => k + '_s'), ...COLORS.map((c) => 'chick_' + c), 'egg_white', 'egg_white_open'];
  let done = 0;
  const loaded = {};
  await Promise.all(names.map(async (n) => {
    loaded[n] = await loadParts(n);
    onProgress?.(++done / (names.length + 1));
  }));

  const { scene, key } = buildStage(renderer, invalidate);
  const backdrop = buildBackdrop(invalidate);
  const blobs = buildBlobs(maxBirds * 2 + 40);
  const square = buildSquare();
  const pens = buildPens(12);
  const eggs = buildEggs(loaded.egg_white, loaded.egg_white_open, maxBirds + 10);
  const fx = buildEffects();
  const bridge = buildBridge();
  let bridgeOn = false;
  scene.add(bridge.group, blobs.mesh, square.group, pens.group, eggs.group, fx.group);

  const herds = {};
  const kinds = KINDS.slice();        // every herd drawn each frame, the other breeds are added when asked for
  for (const k of KINDS) {
    const part = loaded[k + '_s'][0];
    herds[k] = new Herd(part.geometry, part.material, shapeOf(part.geometry), maxBirds * 2 + 8, { male: k.endsWith('_m'), tone: k.split('_')[0] });
    scene.add(herds[k].mesh);
  }
  const chicks = COLORS.map((c) => {
    const geometry = mergeToVertexColors(loaded['chick_' + c]);
    const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.66, clearcoat: 0.3, clearcoatRoughness: 0.28, specularIntensity: 0.4 });
    const h = new Herd(geometry, material, shapeOf(geometry), maxBirds + 8, { chick: true });
    scene.add(h.mesh);
    return h;
  });
  key.shadow.needsUpdate = true;
  renderer.shadowMap.needsUpdate = true;

  // ---- state ------------------------------------------------------------
  const random = rng(20270101);
  let flock = [], total = 0;          // every bird the caller gave
  let shown = [];                     // bird records on the dish
  let ghosts = [];                    // records that are leaving
  const records = new Map();
  let formation = 'free', p = 0.5, drawnP = 0.5, squareAmount = 0, penAmount = 0, penSpots = [];
  let scale = 1.1, selected = null, show = null, covered = false, coverAmount = 0, heroes = null;
  let waiting = [];                   // promises of formations
  const listeners = { pick: [] };
  const chickBird = { pose: newPose(), shade: 1 };

  const cam = buildCamera(canvas, { onChange: invalidate, onTap: tap });

  const api = {
    chick(b, x, y, z, heading, s, nod) {
      const c = chickBird;
      c.x = x; c.y = y; c.z = z; c.heading = heading; c.scale = s; c.grow = 1; c.shade = 1;
      c.pose.pitch = Math.max(0, nod) * 0.35; c.pose.yaw = nod * 0.25;
      (chicks[b.data?.chick ?? b.g] || chicks[0]).add(c);
      blobs.add(x, 0.006, z, 0, 0.09 * s, 0.09 * s);
    },
    drop(b) { ghosts = ghosts.filter((o) => o !== b); },
    eggs, fx,
  };

  // ---- choosing who is on the dish: see sample.js ----------------------

  // pairs for the pens: by pen number if the flock has them, otherwise any rooster with any hen
  function families(list) {
    const byPen = new Map();
    for (const b of list) {
      if (b.pen === null || b.pen === undefined) continue;
      if (!byPen.has(b.pen)) byPen.set(b.pen, {});
      byPen.get(b.pen)[b.sex] ??= b;
    }
    let pairs = [...byPen.keys()].sort((a, b) => a - b).map((k) => byPen.get(k)).filter((f) => f.f && f.m).map((f) => [f.m, f.f]);
    if (!pairs.length) {
      const m = list.filter((b) => b.sex === 'm'), f = list.filter((b) => b.sex === 'f');
      pairs = m.slice(0, f.length).map((x, i) => [x, f[i]]);
    }
    return pairs.slice(0, penCount);
  }

  function choose() {
    return formation === 'pens' ? families(flock).flat() : sample(flock, maxBirds, (b) => records.has(b.id));
  }

  function record(data) {
    let r = records.get(data.id);
    let kind = (data.kind ? data.kind : COLORS[data.g]) + '_' + data.sex;
    if (!herds[kind]) kind = COLORS[0] + '_' + data.sex;
    if (!r) {
      r = makeBird(data, random);
      records.set(data.id, r);
      r.fresh = true;
    } else {
      // the same number in another flock is another bird
      if (r.data !== data) r.fresh = r.other = true;
      r.data = data; r.g = data.g; r.a = data.a; r.sex = data.sex; }
    r.kind = kind;
    looks(r);
    return r;
  }

  // size and shading that the caller asks for (quantitative traits: a heavier bird is drawn bigger, birds not kept are dimmed)
  function looks(r) {
    const d = r.data;
    r.base ??= r.shade;
    r.size0 ??= r.size;
    r.size = d.size ?? r.size0;
    r.shade = d.dim ? r.base * 0.52 : r.base;
  }

  // targets for a set of records in the present formation; also sets their scale
  function arrange(list) {
    let res;
    if (formation === 'line') res = layout.line(list, layout.baseScale(list.length));
    else if (formation === 'rows') res = layout.rows(list, layout.baseScale(list.length));
    else if (formation === 'square') res = layout.square(list, p, layout.baseScale(list.length));
    else if (formation === 'pens') {
      const ids = new Set(list.map((b) => b.id));
      res = layout.pens(families(list.map((b) => b.data)).map((f) => f.map((d) => records.get(d.id))).filter((f) => f.every((b) => b && ids.has(b.id))));
      penSpots = res.spots;
    } else {
      // free: birds already here keep their places
      const s = layout.baseScale(list.length);
      res = { places: new Map(), scale: s };
      const newcomers = [];
      for (const b of list) {
        // birds that stood in a formation are scattered again: no rows left over
        if (b.fresh || b.lined) newcomers.push(b);
        else res.places.set(b.id, { x: b.x, z: b.z, h: b.heading });
      }
      for (const [id, place] of layout.scatter(newcomers, s, random).places) res.places.set(id, place);
    }
    scale = res.scale;
    for (const b of list) b.lined = formation !== 'free';
    for (const b of list) b.scale = scale * b.size * (formation === 'pens' ? 1.08 : 1);
    return res.places;
  }

  function finishShow() {
    if (!show) return;
    clearTimeout(show.guard);
    const s = show;
    show = null;
    s.end();
    s.resolve();
    dirty = true;
  }
  function play(s) {
    return new Promise((resolve) => {
      s.t = 0; s.resolve = resolve; show = s;
      // rAF stops in a hidden or paused page: finish by the wall clock then
      if (!manual) s.guard = setTimeout(() => { if (show === s) { finishShow(); flushWaiting(); } }, s.dur * 1000 + 2500);
      dirty = true;
      startLoop();
    });
  }
  function flushWaiting() {
    const w = waiting;
    waiting = [];
    w.forEach((r) => r());
  }

  function place(list, places, duration) {
    for (const b of list) {
      const to = places.get(b.id);
      if (!to) continue;
      const here = duration > 0 && !b.fresh;
      walkTo(b, to, here ? duration * (0.75 + Math.min(1, Math.hypot(to.x - b.x, to.z - b.z) / 4) * 0.45) : 0, here ? (hash(b.id) % 100) / 600 : 0);
      b.fresh = false;
    }
  }

  function forget() {
    const keep = new Set(shown.map((b) => b.id));
    for (const g of ghosts) keep.add(g.id);
    for (const id of records.keys()) if (!keep.has(id)) records.delete(id);
  }

  // ---- drawing ------------------------------------------------------------
  const ringAt = new THREE.Vector3();
  function step(dt) {
    const calm = reducedMotion;
    if (show) {
      show.t += dt;
    }
    const aim = formation === 'square' ? 1 : 0;
    squareAmount = calm ? aim : clamp(squareAmount + (aim ? dt : -dt) * 2.2, 0, 1);
    penAmount = calm ? (formation === 'pens' ? 1 : 0) : clamp(penAmount + (formation === 'pens' ? dt : -dt) * 2.2, 0, 1);
    drawnP += (p - drawnP) * (calm ? 1 : 1 - Math.exp(-dt * 4));
    square.update(drawnP, ease(squareAmount), size.h / (0.4987 * cam.camera.position.length()));
    pens.update(penSpots, ease(penAmount));
    coverAmount = calm ? (covered ? 1 : 0) : clamp(coverAmount + (covered ? dt : -dt) * 1.1, 0, 1);
    cam.state.cover = ease(coverAmount);
    cam.tilt(formation, calm ? 1 : 1 - Math.exp(-dt * 3.2));

    if (bridge.update(bridgeOn || !!show?.bridge, dt, calm)) { renderer.shadowMap.needsUpdate = true; key.shadow.needsUpdate = true; }
    cam.state.wide = ease(bridge.amount);

    const world = { free: formation === 'free', calm, camera: cam.camera, selected, random };
    const everyone = ghosts.length ? shown.concat(ghosts) : shown;
    for (const b of everyone) behave(b, dt, world);
    if (formation === 'free' && !show && !calm) separate(shown, dt);

    for (const k of kinds) herds[k].begin();
    chicks.forEach((c) => c.begin());
    blobs.begin();
    eggs.begin();
    if (show) {
      show.update(Math.min(show.t, show.dur), dt);
      if (show.t >= show.dur) {
        finishShow();
        return step(0);
      }
    }
    const onSquare = squareAmount * 0.032;
    for (const b of everyone) {
      if (b.grow <= 0.001) continue;
      let floor = onSquare && Math.abs(b.x - layout.SQUARE.x) < layout.SQUARE.side / 2 && Math.abs(b.z - layout.SQUARE.z) < layout.SQUARE.side / 2 ? onSquare : 0;
      // on the title page the crowd stands back from the five birds in front
      let grow = b.grow;
      if (heroes && coverAmount > 0) {
        grow *= 1 - ease(coverAmount) * clamp((b.z + 0.1) * 2, 0, 1);
        if (grow < 0.6) grow = 0;
      }
      if (b.path?.pts) floor += bridgeHeight(b.x, b.z);
      const y = b.y;
      b.y = y + floor;
      herds[b.kind].add(b, grow);
      b.y = y;
      const s = b.scale * grow * (b.sex === 'm' ? 1.12 : 1);
      if (grow > 0.05) blobs.add(b.x, floor + 0.007, b.z, b.heading, 0.36 * s, 0.5 * s);
    }
    if (heroes) {
      heroes.herds.forEach((h) => h.begin());
      if (coverAmount > 0.001) {
        for (const h of heroes.birds) {
          const b = h.bird;
          behave(b, dt, { ...world, free: false });
          b.grow = ease(coverAmount);
          h.herd.add(b);
          blobs.add(b.x, 0.008, b.z, b.heading, 0.42 * b.scale * b.grow, 0.56 * b.scale * b.grow);
        }
      }
      heroes.herds.forEach((h) => h.end());
    }
    for (const k of kinds) herds[k].end();
    chicks.forEach((c) => c.end());
    blobs.end();
    eggs.end();

    const sel = selected !== null ? records.get(selected) : null;
    fx.ring.visible = !!sel && shown.includes(sel);
    if (fx.ring.visible) {
      fx.ring.position.copy(ringAt.set(sel.x, 0.045, sel.z));
      fx.ring.scale.setScalar(sel.scale * (sel.sex === 'm' ? 1.12 : 1));
    }

    cam.update(dt, calm);
    if (waiting.length && !show && shown.every((b) => !b.path)) flushWaiting();
  }

  let size = { w: 0, h: 0 };
  function resize() {
    const w = Math.max(1, Math.round(canvas.clientWidth || canvas.width)), h = Math.max(1, Math.round(canvas.clientHeight || canvas.height));
    size = { w, h };
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    cam.state.w = w; cam.state.h = h;
    dirty = true;
  }
  const observer = window.ResizeObserver ? new ResizeObserver(() => resize()) : null;
  observer?.observe(canvas);
  resize();

  function render() {
    renderer.info.reset();
    renderer.clear();
    backdrop.layout(size.w, size.h, cam.horizon());
    renderer.render(backdrop.scene, backdrop.camera);
    renderer.clearDepth();
    renderer.render(scene, cam.camera);
    dirty = false;
  }

  let raf = 0, last = 0, slow = 0, count = 0;
  function frame(now) {
    raf = 0;
    if (disposed || paused) return;
    raf = requestAnimationFrame(frame);
    const passed = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(passed, 1 / 15);
    const still = reducedMotion && !show && !dirty && !waiting.length && shown.every((b) => !b.path);
    if (still) return;
    step(dt);
    render();
    // drop the resolution if frames stay slow
    if (passed < 0.5) { slow += passed; count++; }
    if (count >= 60) {
      // resizing clears the canvas, so draw again at once
      if (quality === 'auto' && slow / count > 0.036 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.8); resize(); render(); }
      slow = 0; count = 0;
    }
  }
  function startLoop() {
    if (!manual && !raf && !paused && !disposed) { last = 0; raf = requestAnimationFrame(frame); }
  }

  // ---- picking --------------------------------------------------------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), sphere = new THREE.Sphere(), hit = new THREE.Vector3();
  function tap(x, y) {
    ray.setFromCamera(ndc.set((x / size.w) * 2 - 1, -(y / size.h) * 2 + 1), cam.camera);
    let best = null, bd = 1e9;
    for (const b of shown) {
      if (b.grow < 0.5) continue;
      const H = HEIGHT[b.sex] * b.scale;
      for (const [hy, r] of [[0.4, 0.34], [0.74, 0.22]]) {
        sphere.center.set(b.x, H * hy, b.z); sphere.radius = H * r;
        if (ray.ray.intersectSphere(sphere, hit)) {
          const d = hit.distanceTo(ray.ray.origin);
          if (d < bd) { bd = d; best = b; }
        }
      }
    }
    select(best ? best.id : null);
    listeners.pick.forEach((cb) => cb(best ? best.data : null));
  }
  function select(id) {
    selected = id ?? null;
    dirty = true;
    startLoop();
  }

  // ---- title page -------------------------------------------------------
  let heroLoading = null;
  function loadHeroes() {
    heroLoading ??= (async () => {
      const cast = [
        { kind: 'blue_m', g: 1, sex: 'm', x: -0.22, z: 2.55, h: 0.75, s: 1.34 },
        { kind: 'splash_f', g: 2, sex: 'f', x: 0.68, z: 2.85, h: -0.8, s: 1.24 },
        { kind: 'black_f', g: 0, sex: 'f', x: -1.04, z: 2.75, h: 1.1, s: 1.22 },
        { kind: 'black_m', g: 0, sex: 'm', x: 1.45, z: 1.85, h: -0.75, s: 1.12 },
        { kind: 'blue_f', g: 1, sex: 'f', x: -1.55, z: 1.75, h: 0.5, s: 1.18 },
        { kind: 'splash_f', g: 2, sex: 'f', x: 0.42, z: 1.4, h: -0.45, s: 1.14 },
      ];
      const parts = new Map(await Promise.all([...new Set(cast.map((c) => c.kind))].map(async (k) => [k, await loadParts(k)])));
      if (disposed) return;
      const made = new Map();
      const birds = cast.map((c, i) => {
        let herd = made.get(c.kind);
        if (!herd) {
          const part = parts.get(c.kind)[0];
          herd = new Herd(part.geometry, part.material, shapeOf(part.geometry), 2, { male: c.sex === 'm', tone: COLORS[c.g] });
          scene.add(herd.mesh);
          made.set(c.kind, herd);
        }
        const bird = makeBird({ id: 'hero' + i, g: c.g, sex: c.sex, a: [0, 0] }, random);
        Object.assign(bird, { x: c.x, z: c.z, heading: c.h, scale: c.s, size: 1, shade: 1, kind: c.kind, t: i * 0.6 });
        return { herd, bird };
      });
      heroes = { birds, herds: [...made.values()] };
      dirty = true;
    })();
    return heroLoading;
  }

  // ---- other breeds ------------------------------------------------------
  const breeds = {};
  function useBreed(name) {
    breeds[name] ??= (async () => {
      const [f, m, c] = await Promise.all([loadParts(name + '_f_s'), loadParts(name + '_m_s'), loadParts('chick_' + name).catch(() => null)]);
      if (disposed) return;
      for (const [sex, parts] of [['f', f], ['m', m]]) {
        const part = parts[0], k = name + '_' + sex;
        herds[k] = new Herd(part.geometry, part.material, shapeOf(part.geometry), maxBirds * 2 + 8, { male: sex === 'm', tone: null });
        scene.add(herds[k].mesh);
        kinds.push(k);
      }
      if (c) {
        const geometry = mergeToVertexColors(c);
        const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.66, clearcoat: 0.3, clearcoatRoughness: 0.28, specularIntensity: 0.4 });
        const h = new Herd(geometry, material, shapeOf(geometry), maxBirds + 8, { chick: true });
        scene.add(h.mesh);
        chicks.push(h);
        breeds[name + ':chick'] = chicks.length - 1;
      }
      key.shadow.needsUpdate = true;
      renderer.shadowMap.needsUpdate = true;
      dirty = true;
    })();
    return breeds[name].then(() => breeds[name + ':chick'] ?? 0);
  }

  // ---- public -------------------------------------------------------------
  const api2 = {
    maxBirds,
    useBreed,

    // the caller changed size, dimming or line values of the birds: look again, and walk to new places in a line
    refresh() {
      for (const b of shown) looks(b);
      if (formation === 'line') place(shown, arrange(shown), reducedMotion ? 0 : 1.1);
      else for (const b of shown) b.scale = scale * b.size;
      dirty = true;
      startLoop();
    },

    setBirds(birds, { total: n } = {}) {
      finishShow();
      flock = birds; total = n ?? birds.length;
      ghosts = [];
      records.forEach((r) => (r.other = false));
      const picked = choose();
      shown = picked.map(record);
      forget();
      const places = arrange(shown);
      place(shown, places, 0);
      shown.forEach((b) => { b.grow = 1; b.held = false; b.crouchT = 0; b.y = 0; });
      if (selected !== null && !records.has(selected)) selected = null;
      dirty = true;
      startLoop();
      return { shown: shown.length, total };
    },

    nextGeneration(birds, { total: n, speed = 'full', migrants, mutants } = {}) {
      finishShow();
      flock = birds; total = n ?? birds.length;
      const old = shown;
      selected = null;
      const oldIds = new Set(old.map((b) => b.id));
      const picked = choose();
      shown = picked.map(record);
      shown.forEach((b) => oldIds.has(b.id) && (b.fresh = false));
      const stay = new Set(shown.map((b) => b.id));
      ghosts = old.filter((b) => !stay.has(b.id));
      const fresh = shown.filter((b) => !oldIds.has(b.id));
      const places = arrange(shown);
      const kept = shown.filter((b) => oldIds.has(b.id));
      place(kept, places, speed === 'jump' ? 0 : 1.2);
      fresh.forEach((b) => (b.fresh = false));
      const walkers = new Set(fresh.filter((b) => b.data.migrant || (Array.isArray(migrants) && migrants.some((m) => (m?.id ?? m) === b.id))).map((b) => b.id));
      const info = { shown: shown.length, total };
      if (speed === 'jump') {
        ghosts = [];
        place(fresh.map((b) => ((b.fresh = true), b)), places, 0);
        forget();
        dirty = true;
        startLoop();
        return Promise.resolve(info);
      }
      const s = speed === 'quick' || reducedMotion ? shows.swap(api, ghosts.slice(), fresh, places, reducedMotion ? undefined : walkers) : shows.hatching(api, ghosts.slice(), fresh, places, walkers);
      const end = s.end;
      s.end = () => { end(); ghosts = []; forget(); };
      const done = play(s);
      const glints = Array.isArray(mutants) ? mutants.map((m) => m?.id ?? m) : shown.filter((b) => b.data.mutant && !oldIds.has(b.id)).map((b) => b.id);
      return done.then(() => {
        const b = glints.length && !show ? records.get(glints[0]) : null;
        if (b) play(shows.glint(api, b));
        return info;
      });
    },

    setFormation(name, opts = {}) {
      finishShow();
      flushWaiting();
      const changed = name !== formation;
      formation = name;
      if (changed) cam.level();
      if (opts.p !== undefined && opts.p !== null) {
        p = clamp(opts.p, 0, 1);
        if (changed && squareAmount === 0) drawnP = p;
      } else if (changed && name === 'square' && flock.length) {
        p = flock.reduce((s, b) => s + b.a[0] + b.a[1], 0) / (2 * flock.length);
        drawnP = p;
      }
      // pens show their own sample
      const picked = choose();
      const before = new Set(shown.map((b) => b.id));
      shown = picked.map(record);
      forget();
      const lined = new Set(shown.filter((b) => b.lined));
      for (const b of shown) if (!before.has(b.id)) { b.fresh = true; b.grow = 1; b.held = false; }
      const places = arrange(shown);
      if (name === 'free') {
        for (const b of shown) {
          b.home = null; b.path = null; b.state = 'idle'; b.t = random() * 1.5;
          if (b.fresh || lined.has(b)) { walkTo(b, places.get(b.id), b.fresh || reducedMotion ? 0 : 1.35); b.fresh = false; }
        }
      } else place(shown, places, reducedMotion ? 0 : 1.35);
      dirty = true;
      startLoop();
      return new Promise((resolve) => {
        waiting.push(resolve);
        if (!manual) setTimeout(resolve, 4000);
      });
    },

    event(name, data = {}) {
      finishShow();
      let s = null;
      if (name === 'flood') {
        const keep = new Set(data.keep || []);
        s = reducedMotion ? shows.swap(api, shown.filter((b) => !keep.has(b.id)), [], new Map()) : shows.flood(api, shown.slice(), keep);
        const end = s.end;
        s.end = () => {
          end();
          shown = shown.filter((b) => keep.has(b.id));
          flock = flock.filter((b) => keep.has(b.id));
          forget();
        };
      } else if (name === 'hawk') {
        s = reducedMotion ? shows.hawkStill(api) : shows.hawk(api, shown);
      } else if (name === 'arrival' || name === 'truck') {
        let coming = [], leaving = [];
        if (data.birds) {
          // the flock after the neighbour's birds have joined it
          const before = new Set(shown.map((b) => b.id));
          flock = data.birds; total = data.total ?? flock.length;
          const old = shown;
          shown = choose().map(record);
          const stay = new Set(shown.map((b) => b.id));
          leaving = old.filter((b) => !stay.has(b.id));
          coming = shown.filter((b) => !before.has(b.id));
          ghosts = leaving.slice();
        } else {
          const ids = new Set(data.ids || []);
          coming = shown.filter((b) => (ids.size ? ids.has(b.id) : b.data.migrant));
        }
        const places = arrange(shown);
        coming.forEach((b) => (b.fresh = false));
        place(shown.filter((b) => !coming.includes(b)), places, 1.2);
        if (coming.length || leaving.length) s = (reducedMotion ? shows.swap(api, leaving, coming, places) : shows.arrival(api, coming, leaving, places));
        if (s && reducedMotion) { const end = s.end; s.end = () => { end(); ghosts = []; forget(); }; }
      } else if (name === 'mutation') {
        const b = records.get(data.id);
        if (b) s = shows.glint(api, b);
      }
      dirty = true;
      if (!s) return Promise.resolve();
      return play(s);
    },

    // the neighbor's yard and the bridge stay while gene flow is on
    bridge(on) { if (bridgeOn === !!on) return; bridgeOn = !!on; dirty = true; startLoop(); },

    select,
    on(name, cb) {
      (listeners[name] ||= []).push(cb);
      return () => { listeners[name] = listeners[name].filter((f) => f !== cb); };
    },
    screenOf(id) {
      const b = records.get(id);
      if (!b || !shown.includes(b)) return null;
      const v = new THREE.Vector3(b.x, HEIGHT[b.sex] * b.scale * 0.85, b.z).project(cam.camera);
      return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h };
    },
    setInsets({ top = 0, right = 0, bottom = 0, left = 0 } = {}) {
      cam.state.insets = { top, right, bottom, left };
      dirty = true;
      startLoop();
    },
    cover(on) {
      covered = !!on;
      dirty = true;
      startLoop();
      return on ? loadHeroes() : Promise.resolve();
    },
    pause() { paused = true; if (raf) cancelAnimationFrame(raf); raf = 0; },
    resume() { paused = false; dirty = true; startLoop(); },
    resize() { resize(); startLoop(); },
    dispose() {
      disposed = true;
      finishShow(); flushWaiting();
      if (raf) cancelAnimationFrame(raf);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', visible);
      cam.dispose(); square.dispose();
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose(); }); });
      renderer.dispose();
    },
    stats() {
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, shown: shown.length, total, formation, pixelRatio: dpr, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, busy: !!show };
    },
  };

  // for dev/scene.html: advance a fixed clock and draw once
  if (manual) {
    api2.step = (seconds = 1 / 30) => {
      for (let t = 0; t < seconds - 1e-6; t += 1 / 30) step(Math.min(1 / 30, seconds - t));
      render();
    };
  }

  const visible = () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; } else startLoop(); };
  document.addEventListener('visibilitychange', visible);
  onProgress?.(1);
  startLoop();
  return api2;
}
