// Flat stand-in for the 3D scene: each bird is a small drawn hen or rooster.
const NS = 'http://www.w3.org/2000/svg';
const FILL = ['#2b2f33', '#6f87a3', '#eef0f0'];
const el = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };

export function flatScene(host) {
  const svg = el('svg', { role: 'img', 'aria-label': 'flock' });
  host.replaceChildren(svg);
  let birds = [], total = 0, formation = 'free', p = .5, insets = { top: 0, right: 0, bottom: 0, left: 0 }, selected = null, onPick = () => {};
  const nodes = new Map(), at = new Map();
  const rnd = (id, k) => { const x = Math.sin(id * 91.7 + k * 13.1) * 43758.5453; return x - Math.floor(x); };
  const maxBirds = innerWidth < 900 ? 48 : 90;

  function sample(list) {
    if (list.length <= maxBirds) return list;
    const by = [0, 1, 2].map(g => list.filter(b => b.g === g));
    const share = by.map(a => (a.length * maxBirds) / list.length), n = share.map(Math.floor);
    let left = maxBirds - n[0] - n[1] - n[2];
    [0, 1, 2].sort((a, b) => (share[b] % 1) - (share[a] % 1)).forEach(i => { if (left-- > 0) n[i]++; });
    return by.flatMap((a, g) => a.slice(0, n[g]));
  }
  function draw() {
    const W = host.clientWidth || 800, H = host.clientHeight || 500;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const w = Math.max(100, W - insets.left - insets.right), h = Math.max(100, H - insets.top - insets.bottom);
    const cx = insets.left + w / 2, cy = insets.top + h / 2, R = Math.min(w, h * 1.4) * .46;
    at.clear();
    const s = Math.max(.6, Math.min(1.3, R / 220));
    if (formation === 'square') {
      const side = Math.min(w, h) * .82, x0 = cx - side / 2, y0 = cy - side / 2, a = p * side;
      const tiles = [[x0, y0, a, a, 2], [x0 + a, y0, side - a, a, 1], [x0, y0 + a, a, side - a, 1], [x0 + a, y0 + a, side - a, side - a, 0]];
      // columns: allele from the dam, rows: allele from the sire (Bl left and top)
      [[1, 1], [0, 1], [1, 0], [0, 0]].forEach(([dam, sire], i) => {
        const [x, y, tw, th] = tiles[i];
        const list = birds.filter(b => b.a[0] === dam && b.a[1] === sire);
        const cols = Math.max(1, Math.round(Math.sqrt(list.length * tw / Math.max(th, 1))));
        const rows = Math.max(1, Math.ceil(list.length / cols));
        list.forEach((b, k) => at.set(b.id, [x + ((k % cols) + .5) * tw / cols, y + (Math.floor(k / cols) + .5) * th / rows]));
      });
      drawTiles(tiles);
    } else {
      drawTiles(null);
      if (formation === 'rows') {
        const dx = Math.min(22 * s, w / 40);
        [0, 1, 2].forEach(g => birds.filter(b => b.g === g).forEach((b, k) =>
          at.set(b.id, [cx + (g - 1) * w * .3 + (k % 5 - 2) * dx, cy + h * .32 - Math.floor(k / 5) * 24 * s])));
      } else birds.forEach(b => {
        const r = Math.sqrt(rnd(b.id, 1)) * R, t = rnd(b.id, 2) * Math.PI * 2;
        at.set(b.id, [cx + r * Math.cos(t), cy + r * Math.sin(t) * .65]);
      });
    }
    // a new flock numbers its birds from 1 again, so a drawing is kept only while the bird looks the same
    const keep = new Map(birds.map(b => [b.id, b.g + b.sex]));
    for (const [id, node] of nodes) if (keep.get(id) !== node.dataset.look) { node.remove(); nodes.delete(id); }
    for (const b of birds) {
      let node = nodes.get(b.id);
      if (!node) {
        node = el('g', { class: 'bird' });
        node.dataset.look = b.g + b.sex;
        node.addEventListener('click', e => { e.stopPropagation(); onPick(birds.find(x => x.id === b.id)); });
        const stroke = b.g === 2 ? '#6f87a3' : FILL[b.g];
        node.append(
          el('circle', { class: 'ring', r: 17, fill: 'none', stroke: '#006e5f', 'stroke-width': 2.5, opacity: 0 }),
          el('path', { d: 'M-11-2C-11 9 7 11 10 1C12-4 9-11 5-8C3-2-3-7-11-2Z', fill: FILL[b.g], stroke, 'stroke-width': 1.2 }),
          el('circle', { cx: 8, cy: -9, r: 4.4, fill: FILL[b.g], stroke }),
          el('path', { d: b.sex === 'm' ? 'M6-13l1-5 2 3 2-3 1 5Z' : 'M7-13l2-3 2 3Z', fill: '#a8412c' }),
          el('path', { d: 'M12-9l5 2-5 1Z', fill: '#c99a3f' }));
        if (b.g === 2) node.append(el('circle', { cx: -3, cy: 1, r: 1.4, fill: '#6f87a3' }), el('circle', { cx: 3, cy: 3, r: 1.2, fill: '#6f87a3' }));
        svg.append(node);
        nodes.set(b.id, node);
      }
      const [x, y] = at.get(b.id);
      node.style.transform = `translate(${x}px,${y}px) scale(${s})`;
      node.querySelector('.ring').setAttribute('opacity', b.id === selected ? 1 : 0);
    }
  }
  function drawTiles(tiles) {
    svg.querySelectorAll('.tile').forEach(t => t.remove());
    for (const [x, y, w, h, g] of (tiles || []).slice().reverse())
      svg.prepend(el('rect', { class: 'tile', x, y, width: w, height: h, fill: FILL[g], 'fill-opacity': g === 2 ? 1 : .16, stroke: '#1d2a27', 'stroke-width': 1 }));
  }
  svg.addEventListener('click', () => onPick(null));
  addEventListener('resize', draw);
  const done = () => new Promise(r => setTimeout(r, 450));
  return {
    maxBirds,
    setBirds(list) { total = list.length; birds = sample(list); draw(); return { shown: birds.length, total }; },
    nextGeneration(list, { speed } = {}) { this.setBirds(list); return speed === 'jump' ? Promise.resolve() : done(); },
    setFormation(name, o = {}) { formation = name === 'pens' ? 'free' : name; if (o.p !== undefined) p = o.p; draw(); return done(); },
    event(name, data = {}) {
      if (name === 'flood' && data.keep) { const k = new Set(data.keep); birds = birds.filter(b => k.has(b.id)); draw(); }
      return done();
    },
    select(id) { selected = id; draw(); },
    on(name, cb) { if (name === 'pick') onPick = cb; },
    screenOf(id) { const a = at.get(id); return a ? { x: a[0], y: a[1] } : null; },
    setInsets(i) { insets = i; draw(); },
    cover() { draw(); },
    pause() {}, resume() { draw(); }, resize: draw, dispose() { host.replaceChildren(); },
  };
}
