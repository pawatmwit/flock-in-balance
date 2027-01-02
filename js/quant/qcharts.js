// The three data views of the quantitative part: Flock (histogram and selection), Response (means over
// generations), Parents and chicks (scatter with the regression line). Plain SVG, drawn at the width of the box.
import { h, clear } from '../ui/dom.js';
import { t, T as say } from '../strings.js';
import * as stats from '../stats.js';
import { q, valueOf } from './qapp.js';

const NS = 'http://www.w3.org/2000/svg';
const GOLD = '#c08a2b', PALE = '#d9ddd6', INK = '#1d2a27', GREEN = '#006e5f', BROWN = '#7b3a24', COBALT = '#2e4f86';
const LINE_COL = { random: '#8a9791', phenotype: GREEN, gebv: COBALT };
function svg(tag, attrs, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  el.append(...kids.filter(Boolean));
  return el;
}
const text = (x, y, str, attrs = {}) => { const e = svg('text', { x, y, ...attrs }); e.append(str); return e; };
const yours = () => h('span', { class: 'yours' }, t('yourTurn'));
const keyBox = (color, label, dash) => h('span', {}, h('span', { class: 'key', style: dash ? `height:0;border-width:2px 0 0;border-style:${dash};border-color:${color};vertical-align:4px` : `background:${color};border-color:${color}` }), label);

export const unitOf = P => t(P.trait === 'weight' ? 'u_g' : 'u_eggs');
// grams as whole numbers, eggs to one decimal
export const num = (x, P, extra = 0) => stats.fmt(x, (P.trait === 'weight' ? 0 : 1) + extra);
const signed = (x, P) => (x > 0 ? '+' : '') + num(x, P);

/* ---------- Flock: the histogram of this generation ---------- */
export function drawDist(el, { flock, mask, rank }) {
  clear(el);
  const P = flock.params, e = flock.last;
  const gebv = rank === 'gebv';
  const birds = flock.birds.filter(b => valueOf(b, rank) !== null);
  const vals = birds.map(b => valueOf(b, rank));
  const W = Math.max(240, el.clientWidth || 320), H = 190, L = 12, R = 12, T = 22, B = 40;
  const unit = unitOf(P);
  if (!vals.length) { el.append(h('p', {}, t('noRecord'))); return; }
  // classes: half an SD of the founders (or one per gene step in the gene demonstration)
  const w = P.demoSpan ? flock.a : (gebv ? Math.sqrt(flock.VA0) * P.acc : P.sd) * 0.5;
  let lo = Math.floor(Math.min(...vals) / w - (P.demoSpan ? 0.5 : 0)) * w, hi = Math.ceil(Math.max(...vals) / w + (P.demoSpan ? 0.5 : 0)) * w;
  if (P.demoSpan) { lo = P.mean - P.demoSpan - w / 2; hi = P.mean + P.demoSpan + w / 2; }
  if (hi - lo < 6 * w) { const c = (hi + lo) / 2; lo = c - 3 * w; hi = c + 3 * w; }
  const nb = Math.round((hi - lo) / w);
  const counts = Array.from({ length: nb }, () => ({ kept: 0, other: 0 }));
  birds.forEach((b, i) => { const k = Math.max(0, Math.min(nb - 1, Math.floor((vals[i] - lo) / w))); counts[k][b.kept ? 'kept' : 'other']++; });
  const maxC = Math.max(2, ...counts.map(c => c.kept + c.other));
  const X = v => L + ((v - lo) / (hi - lo)) * (W - L - R), Y = c => T + (1 - c / maxC) * (H - T - B);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': t('histAlt') });
  counts.forEach((c, k) => {
    const x0 = X(lo + k * w) + 1, x1 = X(lo + (k + 1) * w) - 1;
    if (c.other) s.append(svg('rect', { x: x0, y: Y(c.other), width: Math.max(1, x1 - x0), height: Y(0) - Y(c.other), fill: PALE }));
    if (c.kept) s.append(svg('rect', { x: x0, y: Y(c.other + c.kept), width: Math.max(1, x1 - x0), height: Y(c.other) - Y(c.other + c.kept), fill: GOLD }));
  });
  s.append(svg('line', { x1: L, x2: W - R, y1: Y(0), y2: Y(0), stroke: '#b9c6bf' }));
  // axis labels: a few round values
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(k => (hi - lo) / k <= 6) || 1000;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) s.append(text(X(v), H - 24, gebv && v > 0 ? '+' + v : String(v).replace('-', '\u2212'), { 'text-anchor': 'middle', class: 'soft' }));
  s.append(text((L + W - R) / 2, H - 5, (gebv ? t('gebvWord') : t('tr_' + P.trait)) + ` (${unit})`, { 'text-anchor': 'middle', class: 'soft' }));
  const m = vals.reduce((a, b) => a + b, 0) / vals.length;
  const mark = (v, color, label, dash, up) => {
    s.append(svg('line', { x1: X(v), x2: X(v), y1: T - 4, y2: Y(0), stroke: color, 'stroke-width': 2, ...(dash ? { 'stroke-dasharray': dash } : {}) }));
    s.append(text(X(v), up ? 12 : T - 8 + 14, label, { 'text-anchor': 'middle', style: `fill:${color};font-weight:500;font-size:12px` }));
  };
  const showMean = !mask.has('mean') && !gebv;
  if (showMean) mark(m, INK, '', null);
  const anyKept = flock.birds.some(b => b.kept);
  if (anyKept && !gebv && !mask.has('parents') && e.parentsMean !== null && e.parentsMean !== undefined) {
    mark(e.parentsMean, GOLD, '', '4 3');
    // for eggs the gold line is the hens' mean only, and S is half its distance (roosters add nothing), so no arrow
    if (showMean && !P.sexLimited && !mask.has('S') && Math.abs(X(e.parentsMean) - X(m)) > 18) {
      const y = T + 2, a = X(m), b = X(e.parentsMean), dir = Math.sign(b - a);
      s.append(svg('path', { d: `M${a} ${y}H${b - dir * 6}`, stroke: BROWN, 'stroke-width': 1.6, fill: 'none' }));
      s.append(svg('path', { d: `M${b} ${y}l${-dir * 7} -4v8z`, fill: BROWN }));
      s.append(text((a + b) / 2, y - 6, 'S', { 'text-anchor': 'middle', style: `fill:${BROWN};font-style:italic;font-weight:500` }));
    }
  }
  const legend = h('div', { class: 'legend' }, keyBox(PALE, anyKept ? t('otherKey') : t('tr_' + P.trait)), anyKept && keyBox(GOLD, t('keptKey')),
    showMean && keyBox(INK, t('flockMean'), 'solid'), anyKept && !gebv && !mask.has('parents') && keyBox(GOLD, P.sexLimited ? t('keptF') : t('parentsMean'), 'dashed'));
  el.append(h('div', { class: 'chart' }, legend, s));

  // the numbers
  const row = (label, value, hidden) => h('tr', {}, h('td', { html: label }), h('td', {}, hidden ? yours() : value));
  const rows = [];
  rows.push(h('tr', {}, h('td', { colspan: 2, class: 'small' }, t('genShort', { g: flock.gen }) + '. ' + t('tr_' + P.trait) + (P.sexLimited ? '. ' + t('noRecordM') : ''))));
  rows.push(row(t('flockMean'), `${num(e.meanP, P)} ${unit}`, mask.has('mean')));
  if (!P.demoSpan) rows.push(row(t('sdWord'), `${num(e.sdP, P)} ${unit}`, mask.has('sd')));
  if (!P.demoSpan) rows.push(row(t(flock.gen > 0 ? 'h2start' : 'h2word'), stats.fmt(P.h2, 2), mask.has('h2')));
  if (anyKept) {
    const hideP = mask.has('parents');
    if (!P.sexLimited) rows.push(row(t('keptM') + ` (${e.nKeptM})`, `${num(e.meanKeptM, P)} ${unit}`, hideP));
    rows.push(row(t('keptF') + ` (${e.nKeptF})`, `${num(e.meanKeptF, P)} ${unit}`, hideP));
    if (!P.sexLimited) rows.push(row(t('parentsMean'), `${num(e.parentsMean, P)} ${unit}`, hideP || mask.has('pmean')));
    if (e.method !== 'gebv' && flock.keep.method !== 'gebv') {
      rows.push(row(t('Sword'), `${signed(e.S, P)} ${unit}`, mask.has('S')));
      rows.push(row(t('predR'), `${signed(e.pred, P)} ${unit}`, mask.has('pred') || mask.has('S')));
    }
  } else if (flock.gen < 200 && !P.demoSpan) rows.push(h('tr', {}, h('td', { colspan: 2, class: 'small' }, t('noneKept'))));
  el.append(h('table', { class: 'data' }, h('tbody', {}, rows)));
  if (anyKept && !P.sexLimited && !mask.has('parents')) el.append(h('p', { class: 'small', style: 'margin-top:6px' }, t('parentsRule')));
}

/* ---------- Response: the mean of each generation ---------- */
export function drawResp(el, { flock, lines = [], mask, genetic }) {
  const focused = el.contains(document.activeElement);
  clear(el);
  const P = flock.params, unit = unitOf(P);
  if (mask.has('mean') || mask.has('R')) { el.append(h('div', { class: 'covered' }, h('p', { class: 'yours' }, t('covered')))); return; }
  const W = Math.max(240, el.clientWidth || 320), H = 220, L = 46, R = 10, T = 10, B = 40;
  const hist = flock.history;
  // a flock with a pedigree (challenge, too few roosters) is shown at its true level: genes minus inbreeding loss
  const level = flock.loss !== undefined;
  const key = level ? 'level' : genetic ? 'meanA' : 'meanP';
  const nameOf = (method, dir) => t(dir === -1 && method !== 'random' ? 'ln_down' : 'ln_' + method);
  const series = [{ pts: hist.map(e => [e.gen, e[key]]), color: BROWN, width: 2.6, label: q.label ? say(q.label) : lines.length || P.dir === -1 ? nameOf(hist.find(e => e.method)?.method || P.method, P.dir) : t('thisLine') }];
  for (const l of lines) series.push({ pts: l.flock.history.map(e => [e.gen, e[key]]), color: l.color || LINE_COL[l.flock.params.method] || '#8a9791', width: 1.8, label: l.label ? say(l.label) : nameOf(l.flock.params.method, l.flock.params.dir) });
  // predicted path: start plus h2 S of each generation so far (selection on records only)
  let pred = null;
  if (!level && !genetic && !P.sexLimited && hist.some(e => e.S !== null && e.method !== 'gebv')) {
    let v = hist[0].meanP; pred = [[0, v]];
    for (const e of hist) { if (e.R === null) break; v += e.method === 'gebv' || e.S === null ? e.R : P.h2 * e.S; pred.push([e.gen + 1, v]); }
  }
  const all = series.flatMap(s => s.pts.map(p => p[1])).concat(pred ? pred.map(p => p[1]) : []);
  let lo = Math.min(...all), hi = Math.max(...all);
  const pad = Math.max((hi - lo) * 0.12, P.sd * 0.25);
  lo -= pad; hi += pad;
  const maxG = Math.max(5, ...series.map(s => s.pts[s.pts.length - 1][0]));
  const X = g => L + (g / maxG) * (W - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', tabindex: 0, 'aria-label': t('respAlt') });
  const vstep = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find(k => (hi - lo) / k <= 5) || 1000;
  for (let v = Math.ceil(lo / vstep) * vstep; v <= hi; v += vstep) {
    s.append(svg('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: '#dde3de' }));
    s.append(text(L - 6, Y(v) + 4, String(v), { 'text-anchor': 'end', class: 'soft' }));
  }
  const gstep = [1, 2, 5, 10, 20, 50].find(k => maxG / k <= 8) || 100;
  for (let g = 0; g <= maxG; g += gstep) s.append(text(X(g), H - 24, String(g), { 'text-anchor': 'middle', class: 'soft' }));
  s.append(text((L + W - R) / 2, H - 5, t('generation') + `  ·  ${level ? t('levelWord') : genetic ? t('geneticMean') : t('meanCol')} (${unit})`, { 'text-anchor': 'middle', class: 'soft' }));
  const path = (pts, attrs) => s.append(svg('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(''), fill: 'none', 'stroke-linejoin': 'round', ...attrs }));
  if (pred && !mask.has('pred')) path(pred, { stroke: BROWN, 'stroke-width': 1.4, 'stroke-dasharray': '5 4', opacity: 0.8 });
  for (const sr of series.slice(1)) path(sr.pts, { stroke: sr.color, 'stroke-width': sr.width });
  path(series[0].pts, { stroke: BROWN, 'stroke-width': 2.6 });
  for (const sr of series) { const p = sr.pts[sr.pts.length - 1]; s.append(svg('circle', { cx: X(p[0]), cy: Y(p[1]), r: 3.5, fill: sr.color })); }
  const legend = h('div', { class: 'legend' }, ...series.map(sr => keyBox(sr.color, sr.label, 'solid')), pred && !mask.has('pred') ? keyBox(BROWN, t('predLine'), 'dashed') : null);
  el.append(h('div', { class: 'chart' }, legend, s));
  if (focused) s.focus();

  if (level) {
    const head = [q.label ? say(q.label) : t('thisLine'), ...lines.map(l => (l.label ? say(l.label) : ''))];
    el.append(h('div', { style: 'max-height:210px;overflow:auto' }, h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, h('th', {}, t('genCol')), head.flatMap(n => [h('th', {}, lines.length ? n : t('levelCol')), h('th', {}, t('Fcol'))]))),
      h('tbody', {}, hist.map((e, i) => h('tr', {}, h('td', {}, String(e.gen)), [e, ...lines.map(l => l.flock.history[i])].flatMap(x => [h('td', {}, x ? num(x.level, P) : ''), h('td', {}, x ? stats.fmt(x.F, 2) : '')])))))),
      h('p', { class: 'small', style: 'margin-top:8px' }, t('levelNote')));
    return;
  }

  // table of the generations, most recent last
  const rows = hist.map(e => h('tr', {}, h('td', {}, String(e.gen)), h('td', {}, num(genetic ? e.meanA : e.meanP, P)),
    h('td', {}, e.S === null || e.method === 'gebv' ? '' : mask.has('S') ? '?' : signed(e.S, P)),
    h('td', {}, e.R === null ? '' : mask.has('R') ? '?' : signed(genetic ? e.RA : e.R, P))));
  const tot = flock.totals();
  const table = h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', {}, t('genCol')), h('th', {}, t('meanCol')), h('th', {}, t('Scol')), h('th', {}, t('Rcol')))),
    h('tbody', {}, rows));
  el.append(h('div', { style: 'max-height:190px;overflow:auto' }, table));
  if (tot.gens && !P.sexLimited && !hist.some(e => e.method === 'gebv')) {
    el.append(h('table', { class: 'data', style: 'margin-top:8px' }, h('tbody', {},
      h('tr', {}, h('td', {}, t('totalS')), h('td', {}, mask.has('S') ? yours() : `${signed(tot.S, P)} ${unit}`)),
      h('tr', {}, h('td', {}, t('totalR')), h('td', {}, mask.has('totR') ? yours() : `${signed(tot.R, P)} ${unit}`)),
      h('tr', {}, h('td', {}, t('realised')), h('td', {}, mask.has('rh2') || mask.has('totR') ? yours() : stats.fmt(tot.h2, 2))))));
  }
}

/* ---------- Parents and chicks ---------- */
export function drawPO(el, { flock, mask }) {
  clear(el);
  const P = flock.params, unit = unitOf(P);
  if (P.sexLimited) { el.append(h('p', { class: 'small' }, t('poEggs'))); return; }
  const po = flock.parentChick();
  if (!po.pts.length) { el.append(h('p', { class: 'small' }, t('poFirst'))); return; }
  const W = Math.max(240, el.clientWidth || 320), H = 240, L = 56, R = 12, T = 10, B = 40;
  const xs = po.pts.map(p => p.x), ys = po.pts.map(p => p.y);
  const lo = Math.min(...xs, ...ys) - P.sd * 0.2, hi = Math.max(...xs, ...ys) + P.sd * 0.2;
  const X = v => L + ((v - lo) / (hi - lo)) * (W - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': t('poAlt') });
  const step = [10, 20, 50, 100, 200, 250, 500].find(k => (hi - lo) / k <= 5) || 1000;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    s.append(svg('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: '#eef1ee' }), svg('line', { x1: X(v), x2: X(v), y1: T, y2: H - B, stroke: '#eef1ee' }));
    s.append(text(L - 6, Y(v) + 4, String(v), { 'text-anchor': 'end', class: 'soft' }), text(X(v), H - 24, String(v), { 'text-anchor': 'middle', class: 'soft' }));
  }
  for (const p of po.pts) s.append(svg('circle', { cx: X(p.x), cy: Y(p.y), r: 4, fill: GOLD, opacity: 0.8, stroke: '#fff', 'stroke-width': 0.8 }));
  if (!mask.has('slope')) {
    const x0 = Math.min(...xs), x1 = Math.max(...xs), f = x => po.intercept + po.slope * x;
    s.append(svg('path', { d: `M${X(x0)} ${Y(f(x0))}L${X(x1)} ${Y(f(x1))}`, stroke: BROWN, 'stroke-width': 2.2 }));
  }
  s.append(text((L + W - R) / 2, H - 5, `${t('parentsAxis')} (${unit})`, { 'text-anchor': 'middle', class: 'soft' }));
  s.append(text(11, T + (H - T - B) / 2, `${t("chickAxis")} (${unit})`, { 'text-anchor': 'middle', class: 'soft', transform: `rotate(-90 12 ${T + (H - T - B) / 2})` }));
  el.append(h('div', { class: 'chart' }, s));
  el.append(h('table', { class: 'data' }, h('tbody', {},
    h('tr', {}, h('td', {}, t('slopeWord')), h('td', {}, mask.has('slope') ? yours() : h('b', {}, stats.fmt(po.slope, 2)))),
    h('tr', {}, h('td', {}, t('h2word')), h('td', {}, mask.has('h2') ? yours() : stats.fmt(P.h2, 2))))));
  el.append(h('p', { class: 'small', style: 'margin-top:6px' }, t('poNote')));
}
