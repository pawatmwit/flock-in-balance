// The picture of the flock: the 3D scene, or a flat SVG view when 3D cannot start.
import { $, reduced } from './dom.js';
import { flatScene } from './flat.js';

let markReady;
const whenReady = new Promise(r => { markReady = r; }); // resolves when the 3D (or flat) picture can be used
let scene = null, pick = () => {}, birds = [], insets = null, formationNow = ['free', {}], cover = false, selected = null, bridgeWanted = false;

export const stage = {
  flat: false,
  whenReady,
  get ready() { return !!scene; },
  get scene() { return scene; },
  async init(onProgress) {
    const canvas = $('#c');
    let made = null;
    try {
      const probe = document.createElement('canvas');
      if (!probe.getContext('webgl2') && !probe.getContext('webgl')) throw new Error('no WebGL');
      const mod = await import('../scene/index.js');
      made = await mod.createScene({ canvas, onProgress, reducedMotion: reduced(), quality: 'auto' });
    } catch (e) {
      console.info('flat view:', e.message);
      stage.flat = true;
      canvas.hidden = true;
      $('#flat').hidden = false;
      made = flatScene($('#flat'));
    }
    scene = made;
    scene.on('pick', b => pick(b));
    if (insets) scene.setInsets(insets);
    if (birds.length) scene.setBirds(birds, { total: birds.length });
    scene.cover(cover);
    scene.bridge?.(bridgeWanted);
    scene.setFormation(...formationNow);
    onProgress?.(1);
    markReady();
  },
  onPick(cb) { pick = cb; },
  setBirds(list) { birds = list; scene?.setBirds(list, { total: list.length }); },
  async generation(list, opts) { birds = list; await scene?.nextGeneration(list, opts); },
  async formation(name, o) { formationNow = [name, o]; await scene?.setFormation(name, o); },
  async event(name, data) { await scene?.event(name, data); },
  bridge(on) { bridgeWanted = on; scene?.bridge?.(on); },
  select(id) { selected = id; scene?.select(id); },
  get selected() { return selected; },
  screenOf(id) { return scene?.screenOf(id) ?? null; },
  setInsets(i) { insets = i; scene?.setInsets(i); },
  cover(on) { cover = on; scene?.cover(on); },
  pause() { scene?.pause(); },
  resume() { scene?.resume(); },
  resize() { scene?.resize(); },
  // how many birds are on the dish (a fair sample of large flocks)
  shown(total) { return Math.min(total, scene?.maxBirds ?? total); },
};
