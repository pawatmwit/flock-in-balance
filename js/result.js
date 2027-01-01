// The result file: what the student did, as a page on screen, as text and as a PDF.
import { state, missionPoints } from './ui/store.js';
import { t } from './strings.js';
import { maxPoints, pointsOf, GRADED } from './ui/runner.js';
import { plain } from './ui/dom.js';

const pad = n => String(n).padStart(2, '0');
const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// A short hash of the content. It only catches casual edits of a file or a pasted text:
// anyone who reads this code can recompute it, so it is no proof of honest work.
export function checkCode(str) {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b) ^ (a >>> 13);
  }
  return ((a >>> 0).toString(36) + (b >>> 0).toString(36)).toUpperCase().slice(0, 8);
}

// A list of blocks: {kind:'title'|'h'|'p'|'small', text}
export function buildResult(missions) {
  const lang = state.lang, L = o => (o ? plain(o[lang] ?? o.en ?? '') : '');
  const now = new Date();
  const seed = state.seed || state.id?.id || '';
  const blocks = [];
  const add = (kind, text) => blocks.push({ kind, text });
  add('title', `${t('title')}. ${t('result')}`);
  add('p', `${t('name')}: ${state.id?.name || '…'}`);
  add('p', `${t('sid')}: ${state.id?.id || '…'}    ${t('group')}: ${state.id?.group || '…'}`);
  add('p', `${t('date')}: ${localDate(now)} ${pad(now.getHours())}:${pad(now.getMinutes())}    ${t('seed')}: ${seed || '…'}`);
  if (seed) add('small', t('repeat', { seed }));
  const total = missions.reduce((a, m) => a + missionPoints(m.id), 0), max = missions.reduce((a, m) => a + maxPoints(m), 0);
  add('p', `${t('score')}: ${total} / ${max}`);
  missions.forEach((m, i) => {
    const rec = state.missions[m.id], started = rec && Object.keys(rec.steps).length;
    add('h', `${i + 1}. ${L(m.title)}    ${missionPoints(m.id)} / ${maxPoints(m)}${started || rec?.done ? '' : '    ' + t('notStarted')}`);
    if (!started) return;
    m.steps.forEach((step, k) => {
      const r = rec.steps[step.id || `${step.type}-${k}`];
      if (!r) return;
      add('p', `${k + 1}. ${(L(r.q) || '').replace(/\n/g, ' ')}`);
      const given = r.given.map(g => L(g)).join('  →  ');
      if (step.type === 'predict') add('small', `${t('prediction')}: ${given}`);
      else add('small', `${t('yourAnswer')}: ${given}    (${t('tries', { n: r.tries })})    ${r.points} / ${pointsOf(step)} ${t('points')}` +
        (GRADED.includes(step.type) && r.done && r.answer ? `\n${t('correct')}: ${L(r.answer)}` : ''));
    });
  });
  const code = checkCode(JSON.stringify(blocks));
  add('p', `${t('checkCode')}: ${code}`);
  return { blocks, code, date: localDate(now), fileName: `flock-in-balance_${(state.id?.id || seed || 'student').replace(/[^\w฀-๿-]+/g, '_')}_${localDate(now)}.pdf` };
}

export const asText = res => res.blocks.map(b => (b.kind === 'h' || b.kind === 'title' ? '\n' : '') + b.text).join('\n').trim();

/* ---------- PDF: A4 pages drawn on canvas, wrapped as JPEGs ---------- */
const W = 1240, H = 1754, M = 96;
const STYLE = {
  title: { font: '500 44px "EB Garamond", Trirong, serif', lh: 70, gap: 14, color: '#006e5f' },
  h: { font: '500 31px "EB Garamond", Trirong, serif', lh: 52, gap: 20, color: '#1d2a27', rule: true },
  p: { font: '400 23px "IBM Plex Sans Thai", sans-serif', lh: 39, gap: 6, color: '#1d2a27' },
  small: { font: '400 21px "IBM Plex Sans Thai", sans-serif', lh: 35, gap: 4, color: '#55625d', indent: 34 },
};
function wrap(g, text, width) {
  const seg = window.Intl?.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const out = [];
  for (const para of text.split('\n')) {
    const words = seg ? Array.from(seg.segment(para), s => s.segment) : para.split(/(\s+)/);
    let line = '';
    for (const word of words) {
      // punctuation stays with the word before it
      if (line && g.measureText(line + word).width > width && !/^[.,:;)\]?!%]+$/.test(word)) { out.push(line.trimEnd()); line = word.trimStart(); }
      else line += word;
    }
    out.push(line.trimEnd());
  }
  return out;
}
export async function drawPages(res) {
  await Promise.all(Object.values(STYLE).map(s => document.fonts.load(s.font, 'Aa ฝูงไก่')));
  await document.fonts.ready;
  const pages = [];
  let canvas, g, y;
  const page = () => {
    canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    g = canvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic';
    pages.push(canvas); y = M;
  };
  page();
  for (const [i, b] of res.blocks.entries()) {
    const s = STYLE[b.kind], x = M + (s.indent || 0), next = res.blocks[i + 1];
    g.font = s.font;
    const lines = wrap(g, b.text, W - M - x);
    // keep a heading together with what follows
    let below = b.kind === 'h' ? 130 : 0;
    // and a question on the same page as its answer
    if (b.kind === 'p' && next?.kind === 'small') {
      const n = STYLE.small;
      g.font = n.font;
      below = n.gap + wrap(g, next.text, W - 2 * M - n.indent).length * n.lh;
      g.font = s.font;
    }
    if (y + s.gap + lines.length * s.lh + below > H - M - 20) { page(); g.font = s.font; }
    y += s.gap;
    if (s.rule) { g.fillStyle = '#b9c6bf'; g.fillRect(M, y - 8, W - 2 * M, 1.5); }
    for (const line of lines) {
      if (y + s.lh > H - M - 20) { page(); g.font = s.font; }
      g.fillStyle = s.color;
      g.fillText(line, x, y + s.lh * .72);
      y += s.lh;
    }
  }
  pages.forEach((c, i) => {
    const cg = c.getContext('2d'); cg.font = STYLE.small.font; cg.fillStyle = '#55625d';
    cg.textAlign = 'right'; cg.fillText(`${i + 1} / ${pages.length}    ${res.code}`, W - M, H - 50);
  });
  return pages;
}
// A small PDF: catalog, page tree, and for each page one JPEG filling an A4 sheet.
export function jpegsToPdf(jpegs) {
  const enc = new TextEncoder();
  const parts = [], offsets = [];
  let length = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); length += b.length; };
  const obj = (n, ...body) => { offsets[n] = length; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const n = jpegs.length;
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${n} /Kids [${jpegs.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}] >>`);
  jpegs.forEach(({ data, w, h }, i) => {
    const page = 3 + i * 3, content = page + 1, image = page + 2;
    obj(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /I ${image} 0 R >> >> /Contents ${content} 0 R >>`);
    const draw = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(content, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    obj(image, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>\nstream\n`, data, '\nendstream');
  });
  const xref = length, size = 3 + n * 3;
  put(`xref\n0 ${size}\n0000000000 65535 f \n`);
  for (let i = 1; i < size; i++) put(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
export async function makePdf(res) {
  const pages = await drawPages(res);
  return jpegsToPdf(pages.map(c => {
    const bin = atob(c.toDataURL('image/jpeg', .9).split(',')[1]);
    return { data: Uint8Array.from(bin, ch => ch.charCodeAt(0)), w: c.width, h: c.height };
  }));
}
// Claude artifacts have their own download call. Elsewhere a normal download link.
export async function saveFile(blob, filename) {
  if (window.claude?.use) {
    const d = await window.claude.use('downloads');
    if (!d) throw new Error('downloads not available');
    await d.save({ filename, data: blob });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
