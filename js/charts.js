// The four data views. Plain SVG and tables, drawn at the width of their box.
import { h, clear } from './ui/dom.js';
import { t, genoHTML, geno } from './strings.js';
import * as stats from './stats.js';
import { tileValues } from './ui/tiles.js';

const NS = 'http://www.w3.org/2000/svg';
const COL = ['#2b2f33', '#6f87a3', '#e9ecec'];
const f = stats.fmt;
const count = x => (Number.isInteger(x) ? String(x) : f(x, 1));

function svg(tag, attrs, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  el.append(...kids.filter(Boolean));
  return el;
}
const text = (x, y, str, attrs = {}) => { const e = svg('text', { x, y, ...attrs }); e.append(str); return e; };
function specks(id) {
  return svg('defs', {}, svg('pattern', { id, width: 9, height: 9, patternUnits: 'userSpaceOnUse' },
    svg('rect', { width: 9, height: 9, fill: COL[2] }),
    svg('circle', { cx: 2.5, cy: 3, r: 1, fill: COL[1] }), svg('circle', { cx: 7, cy: 7, r: .8, fill: COL[1] })));
}
const yours = () => h('span', { class: 'yours' }, t('yourTurn'));
const key = kind => h('span', { class: 'key ' + kind, 'aria-hidden': 'true' });
const keyItem = (kind, label) => h('span', {}, key(kind), label);
export const covered = () => h('div', { class: 'covered' }, h('p', { class: 'yours' }, t('covered')));

// mask: Set of hidden things. Hiding counts hides all that follows from them.
export function expandMask(list) {
  const m = new Set(list || []);
  if (m.has('counts')) { m.add('p'); m.add('F'); }
  if (m.has('p')) m.add('expected');
  if (m.has('expected')) m.add('chi2');
  return m;
}

/* ---------- square ---------- */
export function drawSquare(el, { counts, mask }) {
  clear(el);
  const W = Math.max(240, el.clientWidth || 320);
  const n = counts[0] + counts[1] + counts[2];
  const p = mask.has('p') ? 0.5 : stats.alleleP(counts), q = 1 - p;
  const exp = stats.hwCounts(counts);
  const side = Math.min(170, Math.round(W * 0.47));
  const left = 50, top = 24, H = top + side + 26;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': t('squareAlt') }, specks('sp1'));
  const a = p * side, b = side - a;
  const tiles = tileValues(counts);
  const cell = (x, y, w, hh, g, label) => {
    if (w < 0.5 || hh < 0.5) return;
    s.append(svg('rect', { x, y, width: w, height: hh, fill: g === 2 ? 'url(#sp1)' : COL[g], stroke: '#fffdf7', 'stroke-width': 1 }));
    if (g === 2) s.append(svg('rect', { x: x + .5, y: y + .5, width: Math.max(0, w - 1), height: Math.max(0, hh - 1), fill: 'none', stroke: COL[1] }));
    if (w >= 34 && hh >= 36) {
      const ink = g === 2 ? '#1d2a27' : '#fff';
      s.append(svg('rect', { x: x + w / 2 - 20, y: y + hh / 2 - 17, width: 40, height: 35, rx: 6, fill: COL[g], opacity: g === 2 ? .92 : 1 }));
      s.append(text(x + w / 2, y + hh / 2 - 2, label, { 'text-anchor': 'middle', style: `fill:${ink}` }));
      s.append(text(x + w / 2, y + hh / 2 + 14, mask.has('expected') ? '?' : f([tiles.black, tiles.pq, tiles.splash][g], 1), { 'text-anchor': 'middle', style: `fill:${ink};font-weight:500` }));
    }
  };
  const x0 = left, y0 = top;
  cell(x0, y0, a, a, 2, 'p²'); cell(x0 + a, y0, b, a, 1, 'pq'); cell(x0, y0 + a, a, b, 1, 'pq'); cell(x0 + a, y0 + a, b, b, 0, 'q²');
  s.append(svg('rect', { x: x0, y: y0, width: side, height: side, fill: 'none', stroke: '#1d2a27' }));
  const pl = '♀ ' + (mask.has('p') ? 'p' : 'p = ' + f(p, 2)), ql = '♀ ' + (mask.has('p') ? 'q' : 'q = ' + f(q, 2));
  s.append(text(x0 + Math.max(a / 2, 22), 14, pl, { 'text-anchor': 'middle', style: 'fill:#2e4f86;font-weight:500' }));
  s.append(text(x0 + Math.min(a + b / 2, side - 22), H - 8, ql, { 'text-anchor': 'middle' }));
  s.append(text(x0 - 6, y0 + Math.max(a / 2, 9) + 4, '♂ p', { 'text-anchor': 'end', style: 'fill:#2e4f86;font-weight:500' }));
  s.append(text(x0 - 6, y0 + Math.min(a + b / 2, side - 9) + 4, '♂ q', { 'text-anchor': 'end' }));

  // observed against expected, three colours
  const bx = x0 + side + 18, bw = W - bx - 2;
  if (bw > 70) {
    const base = y0 + side, maxV = Math.max(1, ...counts, ...(mask.has('expected') ? [] : exp));
    const slot = bw / 3, w1 = Math.min(18, slot / 2 - 3);
    for (let g = 0; g < 3; g++) {
      const cx = bx + slot * g + slot / 2;
      if (!mask.has('counts')) {
        const hh = (counts[g] / maxV) * (side - 18);
        s.append(svg('rect', { x: cx - w1 - 1, y: base - hh, width: w1, height: hh, fill: g === 2 ? 'url(#sp1)' : COL[g], stroke: g === 2 ? COL[1] : COL[g] }));
      }
      if (!mask.has('expected')) {
        const hh = (exp[g] / maxV) * (side - 18);
        s.append(svg('rect', { x: cx + 1, y: base - hh, width: w1, height: hh, fill: 'none', stroke: '#1d2a27', 'stroke-dasharray': '3 2' }));
      }
      s.append(svg('rect', { x: cx - 8, y: H - 18, width: 16, height: 10, fill: g === 2 ? 'url(#sp1)' : COL[g], stroke: g === 2 ? COL[1] : COL[g] }));
    }
    s.append(svg('line', { x1: bx, x2: W, y1: base, y2: base, stroke: '#b9c6bf' }));
  }
  el.append(h('div', { class: 'chart' }, s));

  const rows = [2, 1, 0].map(g => h('tr', {},
    h('td', {}, key(['black', 'blue', 'splash'][g]), geno(g), ' ', h('span', { class: 'small', html: ['q²', '2pq', 'p²'][g] })),
    h('td', {}, mask.has('counts') ? yours() : String(counts[g])),
    h('td', {}, mask.has('expected') ? yours() : f(exp[g], 1))));
  el.append(h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', {}, t('colour')), h('th', {}, t('observed')), h('th', {}, t('expected')))),
    h('tbody', {}, rows,
      h('tr', {}, h('td', {}, t('total')), h('td', {}, mask.has('counts') ? yours() : String(n)), h('td', {}, mask.has('expected') ? '' : f(n, 1))))));
}

/* ---------- graph ---------- */
export function drawGraph(el, { history, ghosts, ghostFrom = 0, theory, theoryFrom = 0, shares, mask }) {
  const focused = el.contains(document.activeElement);
  clear(el);
  if (mask.has('p')) { el.append(covered()); return; }
  const W = Math.max(240, el.clientWidth || 320), H = 224;
  const L = 30, R = 10, T = 8, B = 40;
  const last = history[history.length - 1].gen;
  const ghostLen = ghosts?.length ? ghostFrom + ghosts[0].p.length - 1 : 0;
  const maxG = Math.max(10, last, ghostLen);
  const X = g => L + (g / maxG) * (W - L - R), Y = v => T + (1 - v) * (H - T - B);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', tabindex: 0, 'aria-label': t('graphAlt') });
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    s.append(svg('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: '#dde3de' }));
    if (v !== 0.25 && v !== 0.75) s.append(text(L - 6, Y(v) + 4, String(v), { 'text-anchor': 'end', class: 'soft' }));
  }
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(k => maxG / k <= 6) || 2000;
  for (let g = 0; g <= maxG; g += step) s.append(text(X(g), H - 24, String(g), { 'text-anchor': 'middle', class: 'soft' }));
  s.append(text((L + W - R) / 2, H - 5, t("generation"), { 'text-anchor': 'middle', class: 'soft' }));
  // very long runs are thinned to about one point per pixel
  const path = (pts, attrs) => {
    const skip = Math.max(1, Math.floor(pts.length / W));
    let d = '';
    for (let i = 0; i < pts.length; i += skip) d += (d ? 'L' : 'M') + X(pts[i][0]).toFixed(1) + ' ' + Y(pts[i][1]).toFixed(1);
    const e = pts[pts.length - 1];
    if (e) d += 'L' + X(e[0]).toFixed(1) + ' ' + Y(e[1]).toFixed(1);
    s.append(svg('path', { d: d || 'M0 0', fill: 'none', ...attrs }));
  };
  for (const gh of ghosts || []) path(gh.p.map((v, i) => [ghostFrom + i, v]), { stroke: '#8a9791', 'stroke-width': 1, opacity: .75 });
  if (theory) path(theory.map((r, i) => [theoryFrom + i, r.p]).filter(q => q[0] <= maxG), { stroke: '#7b3a24', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' });
  if (shares) {
    const line = (g, attrs) => path(history.map(e => [e.gen, e.counts[g] / e.N]), attrs);
    line(0, { stroke: COL[0], 'stroke-width': 1.3 });
    line(1, { stroke: COL[1], 'stroke-width': 1.3 });
    line(2, { stroke: COL[1], 'stroke-width': 1.3, 'stroke-dasharray': '1.5 3' });
  }
  path(history.map(e => [e.gen, e.p]), { stroke: '#2e4f86', 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
  const end = history[history.length - 1];
  s.append(svg('circle', { cx: X(end.gen), cy: Y(end.p), r: 3.5, fill: '#2e4f86' }));
  for (const e of history) if (e.event) {
    s.append(svg('line', { x1: X(e.gen), x2: X(e.gen), y1: T, y2: H - B, stroke: '#7b3a24', 'stroke-dasharray': '2 3' }));
    s.append(svg('path', { d: `M${X(e.gen) - 5} ${T - 6}h10l-5 8z`, fill: '#7b3a24' }));
  }
  const cursor = svg('line', { y1: T, y2: H - B, stroke: '#55625d', opacity: 0 });
  s.append(cursor);
  const readout = h('div', { class: 'readout', 'aria-live': 'polite' });
  let at = last;
  const show = g => {
    at = Math.max(0, Math.min(last, g));
    const e = history.reduce((best, x) => (Math.abs(x.gen - at) < Math.abs(best.gen - at) ? x : best));
    cursor.setAttribute('x1', X(e.gen)); cursor.setAttribute('x2', X(e.gen)); cursor.setAttribute('opacity', .8);
    readout.textContent = `${t('genShort', { g: e.gen })}:  p = ${f(e.p, 3)}` +
      (shares ? `   ${geno(0)} ${f(e.counts[0] / e.N, 2)}, ${geno(1)} ${f(e.counts[1] / e.N, 2)}, ${geno(2)} ${f(e.counts[2] / e.N, 2)}` : '');
  };
  const move = ev => { const r = s.getBoundingClientRect(); show(Math.round((((ev.clientX - r.left) / r.width) * W - L) / (W - L - R) * maxG)); };
  s.addEventListener('pointermove', move);
  s.addEventListener('pointerdown', move);
  s.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); ev.stopPropagation(); show(at + (ev.key === 'ArrowLeft' ? -1 : 1)); }
  });
  readout.textContent = `${t('genShort', { g: end.gen })}:  p = ${f(end.p, 3)}`;
  const legend = h('div', { class: 'legend' }, keyItem('line', t('freqP')),
    shares && [keyItem('black', geno(0)), keyItem('blue', geno(1)), keyItem('splash', geno(2))],
    theory ? keyItem('dash', t('theory')) : null, ghosts?.length ? keyItem('ghost', t('ghosts')) : null);
  el.append(h('div', { class: 'chart' }, legend, s, readout));
  if (focused) s.focus();
}

/* ---------- chi-square test ---------- */
export function drawTest(el, { counts, mask }) {
  clear(el);
  const r = stats.chiSquare(counts);
  const hideO = mask.has('counts'), hideE = mask.has('expected'), hideX = mask.has('chi2');
  const fixed = r.reason === 'fixed';
  const rows = [0, 1, 2].map(g => h('tr', {},
    h('td', {}, h('span', { html: genoHTML(g) }), h('div', { class: 'small' }, geno(g))),
    h('td', {}, hideO ? yours() : String(counts[g])),
    h('td', {}, hideE ? yours() : f(r.expected[g], 1)),
    h('td', {}, hideX ? '?' : fixed ? '' : f(r.parts[g], 2))));
  el.append(h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', {}, t('genotype')), h('th', {}, t('obsShort')), h('th', {}, t('expShort')), h('th', {}, '(O − E)² / E'))),
    h('tbody', {}, rows, h('tr', {}, h('td', {}, t('total')), h('td', {}, hideO ? '' : String(counts[0] + counts[1] + counts[2])), h('td', {}, ''),
      h('td', {}, h('b', {}, 'χ² = '), hideX ? yours() : fixed ? '?' : f(r.chi2, 2))))));
  el.append(h('p', { class: 'small', style: 'margin:8px 0 0' }, `${t('df')} 1.  ${t('crit')} ${f(stats.CHI_CRIT, 2)}.  ${t('pvalue')} `,
    hideX || fixed || r.reason === 'small' ? '?' : r.pValue < 0.001 ? '< 0.001' : f(r.pValue, 3), '.'));
  if (!hideX) {
    if (fixed) el.append(h('p', { class: 'warn' }, t('fixedWarn')));
    else if (r.reason === 'small') el.append(h('p', { class: 'warn' }, t('smallWarn')));
    else el.append(h('p', { class: 'verdict' }, r.chi2 > stats.CHI_CRIT ? t('rejected') : t('notRejected')));
  }
  el.append(h('p', { class: 'small' }, t('testNote') + ' ' + t('pHat')));
}

/* ---------- F and Ne ---------- */
export function drawFNe(el, { entry, males, females, mask, family }) {
  clear(el);
  const p = entry.p, hexp = 2 * p * (1 - p);
  const line = (label, value) => h('tr', {}, h('td', {}, label), h('td', {}, value));
  const F = stats.fStat(entry.counts);
  el.append(h('table', { class: 'data' }, h('tbody', {},
    line(t('hobs'), mask.has('counts') || mask.has('F') ? yours() : f(entry.Hobs, 3)),
    line(t('hexp'), mask.has('p') || mask.has('F') || mask.has('expected') ? yours() : f(hexp, 3)),
    line(t('fcolour'), mask.has('F') ? yours() : F === null ? '?' : f(F, 3)),
    line(t('fped'), mask.has('F') ? yours() : entry.Fped === null ? h('span', { class: 'small' }, t('fpedNone')) : f(entry.Fped, 3)))));
  if (family) { el.append(h('p', { class: 'small', style: 'margin-top:12px' }, t('neFamily'))); return; }
  const ne = stats.Ne(males, females);
  el.append(h('h3', { style: 'margin-top:14px' }, t('neTitle')),
    h('p', { class: 'small' }, t('roostersHens', { m: males, f: females })),
    h('p', { class: 'formula' }, `Ne = 4 × Nm × Nf / (Nm + Nf) = 4 × ${males} × ${females} / (${males} + ${females}) = `,
      mask.has('ne') ? yours() : h('b', {}, f(ne, ne < 100 ? 2 : 0))),
    h('p', { class: 'small' }, t('dfTitle')),
    h('p', { class: 'formula' }, 'ΔF = 1 / (2Ne) = ', mask.has('ne') ? yours() : h('b', {}, ne ? f(stats.dF(ne), ne > 500 ? 4 : 3) : '?')),
    h('p', { class: 'small' }, t('neNote')));
}
export { count };
