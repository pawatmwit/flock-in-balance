// Lecture shows: short demonstrations that play by themselves, with Pause and Next step.
// The first run of a show always uses the same birds, so a lecture can be rehearsed. "New flock" draws others.
import { h, clear, $, announce, plain } from '../ui/dom.js';
import { t, T, both } from '../strings.js';
import { state } from '../ui/store.js';
import { app, changed } from '../ui/app.js';
import { drawInto } from '../ui/datacard.js';
import { q, newQFlock, useQFlock, hatch, selectParents, addLine, setRank, setQFormation } from './qapp.js';
import { PedigreeFlock } from './qpedigree.js';

const tx = (en, th) => ({ en, th });
const f = (x, d = 0) => x.toFixed(d).replace('-', '\u2212');
const signed = (x, d = 0) => (x > 0 ? '+' : '') + f(x, d);
const now = () => q.flock.last, first = () => q.flock.history[0], before = () => q.flock.history[q.flock.history.length - 2];
const lineNow = k => q.lines.find(l => l.key === k).flock;
const demo = loci => ({ loci, demoSpan: 75, N: 40 });

// see: which graph belongs to the step. text may be a function, read after do() has run.
export const shows = [
  { id: 'bell', title: tx('The bell in five steps', 'กราฟระฆังคว่ำในห้าขั้น'), steps: [
    { see: 'dist', do: s => newQFlock(demo(1), s), text: tx('<b>One gene</b> for body weight, no environment. Three classes, like plumage color in Part 1.', 'น้ำหนักตัวที่มี<b>ยีนคู่เดียว</b> ไม่มีผลของสิ่งแวดล้อม ได้สามกลุ่ม เหมือนสีขนในภาค 1') },
    { see: 'dist', do: s => newQFlock(demo(2), s), text: tx('<b>Two genes.</b> Five classes. The middle is the most common, because there are more ways to get it.', '<b>ยีนสองคู่</b> ได้ห้ากลุ่ม กลุ่มกลางพบมากที่สุด เพราะเกิดได้หลายแบบ') },
    { see: 'dist', do: s => newQFlock(demo(5), s), text: tx('<b>Five genes.</b> Eleven classes are possible, and they stand closer together.', '<b>ยีนห้าคู่</b> เป็นไปได้ 11 กลุ่ม แต่ละกลุ่มอยู่ชิดกันมากขึ้น') },
    { see: 'dist', do: s => newQFlock({}, s), text: tx('<b>A hundred genes plus the environment.</b> The classes melt into one smooth curve: P = G + E.', '<b>ยีนร้อยคู่รวมกับสิ่งแวดล้อม</b> กลุ่มต่าง ๆ กลืนกันเป็นเส้นโค้งเดียว P = G + E') },
    { see: 'dist', text: () => tx(`The mean is ${f(now().meanP)} g and the SD is ${f(now().sdP)} g. In a normal curve about two birds in three stand within one SD of the mean.`, `ค่าเฉลี่ย ${f(now().meanP)} กรัม ส่วนเบี่ยงเบนมาตรฐาน ${f(now().sdP)} กรัม ในการแจกแจงปกติ ไก่ประมาณสองในสามอยู่ห่างจากค่าเฉลี่ยไม่เกินหนึ่งส่วนเบี่ยงเบนมาตรฐาน`) },
  ] },
  { id: 'tenth', title: tx('Keep the heaviest tenth', 'คัดไก่ที่หนักที่สุดหนึ่งในสิบ'), steps: [
    { see: 'dist', do: s => newQFlock({ h2: 0.4, keepM: 2, keepF: 2 }, s), text: () => tx(`Forty birds line up by weight. Mean ${f(now().meanP)} g, h² = 0.4.`, `ไก่ 40 ตัวเรียงตามน้ำหนัก ค่าเฉลี่ย ${f(now().meanP)} กรัม h² = 0.4`) },
    { see: 'dist', do: () => selectParents('phenotype'), text: () => tx(`Keep the heaviest tenth: 2 roosters and 2 hens. They average ${f(now().parentsMean)} g, so <b>S = ${signed(now().S)} g</b>.`, `คัดตัวที่หนักที่สุดหนึ่งในสิบ คือพ่อไก่ 2 ตัวและแม่ไก่ 2 ตัว เฉลี่ย ${f(now().parentsMean)} กรัม ดังนั้น <b>S = ${signed(now().S)} กรัม</b>`) },
    { see: 'dist', text: () => tx(`Before we hatch: how heavy will the chicks be? R = h² × S = 0.4 × ${f(now().S)} = <b>${f(0.4 * now().S)} g</b>. Ask the class first.`, `ก่อนฟักลูก ลองทายว่าลูกจะหนักเท่าไร R = h² × S = 0.4 × ${f(now().S)} = <b>${f(0.4 * now().S)} กรัม</b> ให้นักศึกษาทายก่อน`) },
    { see: 'dist', do: () => hatch(1, null, 'phenotype'), text: () => tx(`The chicks average ${f(now().meanP)} g, a response of <b>${signed(before().R)} g</b>. They stand above the old flock and below their parents. With 40 chicks, chance moves the result around the prediction.`, `ลูกหนักเฉลี่ย ${f(now().meanP)} กรัม การตอบสนอง <b>${signed(before().R)} กรัม</b> หนักกว่าฝูงเดิมแต่เบากว่าพ่อแม่ ลูกมีเพียง 40 ตัว ผลจึงแกว่งรอบค่าทำนายตามความบังเอิญ`) },
    { see: 'resp', do: () => hatch(5, 'quick', 'phenotype'), text: () => tx(`Five more generations: ${signed(now().meanP - first().meanP)} g in total. The dashed line is h² × S added up. With only 4 parents each time, variation runs out and the real line falls behind.`, `อีกห้ารุ่น รวมแล้ว ${signed(now().meanP - first().meanP)} กรัม เส้นประคือผลรวม h² × S เมื่อใช้พ่อแม่เพียง 4 ตัวทุกรุ่น ความแปรปรวนลดลงเร็ว เส้นจริงจึงมักต่ำกว่าเส้นทำนาย`) },
  ] },
  { id: 'lines', title: tx('Heavy line, light line', 'สายหนัก สายเบา'), steps: [
    { see: 'resp', async do(s) { await newQFlock({ h2: 0.4 }, s); q.label = both('ln_heavy'); await addLine('light', 'phenotype', s + ':light', { dir: -1, label: both('ln_light'), color: '#2e4f86', pair: true }); addLine('control', 'random', s + ':control', { label: both('ln_control') }); },
      text: tx('Two copies of the same flock stand in the yard. One becomes the <b>heavy line</b>, the other the <b>light line</b>. A third copy, the <b>control line</b>, is only on the graph.', 'ในลานมีไก่ชุดเดียวกันสองชุด ชุดหนึ่งเป็น<b>สายหนัก</b> อีกชุดเป็น<b>สายเบา</b> ชุดที่สามเป็น<b>สายควบคุม</b> แสดงเฉพาะบนกราฟ') },
    { see: 'resp', do: () => selectParents('phenotype'), text: tx('Each line keeps 4 roosters and 10 hens: the heaviest in one, the lightest in the other.', 'แต่ละสายคัดพ่อไก่ 4 ตัวและแม่ไก่ 10 ตัว สายหนึ่งคัดตัวหนักที่สุด อีกสายคัดตัวเบาที่สุด') },
    { see: 'resp', do: () => hatch(1, null, 'phenotype'), text: () => tx(`One generation: the lines are ${f(now().meanP - lineNow('light').last.meanP)} g apart. You still cannot tell most birds apart.`, `ผ่านไปหนึ่งรุ่น สองสายห่างกัน ${f(now().meanP - lineNow('light').last.meanP)} กรัม ยังแยกไก่ส่วนใหญ่ไม่ออกว่าอยู่สายไหน`) },
    { see: 'resp', do: () => hatch(4, 'quick', 'phenotype'), text: () => tx(`Five generations: ${f(now().meanP - lineNow('light').last.meanP)} g apart. The one hill is turning into two.`, `ห้ารุ่น ห่างกัน ${f(now().meanP - lineNow('light').last.meanP)} กรัม เนินเดียวเริ่มแยกเป็นสองเนิน`) },
    { see: 'resp', do: () => hatch(5, 'quick', 'phenotype'), text: () => tx(`Ten generations: heavy ${f(now().meanP)} g, light ${f(lineNow('light').last.meanP)} g, control ${f(lineNow('control').last.meanP)} g. The control moved by chance only, so the rest is selection.`, `สิบรุ่น สายหนัก ${f(now().meanP)} กรัม สายเบา ${f(lineNow('light').last.meanP)} กรัม สายควบคุม ${f(lineNow('control').last.meanP)} กรัม สายควบคุมเปลี่ยนตามความบังเอิญเท่านั้น ส่วนที่เหลือจึงมาจากการคัดเลือก`) },
    { see: 'resp', text: tx('This was done with real chickens. In Virginia, White Plymouth Rocks have been selected for high and low weight at 8 weeks. After 54 generations the high line was still responding, while the low line had reached a limit (Dunnington et al. 2013).', 'มีการทดลองแบบนี้กับไก่จริง ที่รัฐเวอร์จิเนีย ไก่ไวต์พลีมัทร็อกถูกคัดเลือกให้มีน้ำหนักสูงและต่ำเมื่ออายุ 8 สัปดาห์ หลัง 54 รุ่น สายหนักยังตอบสนองอยู่ ส่วนสายเบาถึงขีดจำกัดแล้ว (Dunnington และคณะ 2013)') },
  ] },
  { id: 'dna', title: tx('Records against DNA', 'บันทึกไข่เทียบกับดีเอ็นเอ'), steps: [
    { see: 'dist', async do(s) { await newQFlock({ trait: 'eggs', acc: 0.6 }, s); }, text: tx('Egg number, h² = 0.2. Hens line up by their records. Roosters do not lay, so they wait at the back.', 'จำนวนไข่ h² = 0.2 แม่ไก่เรียงตามบันทึกไข่ พ่อไก่ไม่ไข่ จึงรออยู่แถวหลัง') },
    { see: 'dist', do: () => setRank('gebv'), text: tx('Read their DNA. Now <b>every</b> bird has a genomic value (GEBV), roosters too. The accuracy is set to 0.6. One egg record has 0.45.', 'อ่านดีเอ็นเอ ตอนนี้ไก่<b>ทุกตัว</b>มีค่าการผสมพันธุ์จีโนม (GEBV) รวมทั้งพ่อไก่ ความแม่นยำตั้งไว้ที่ 0.6 ส่วนบันทึกไข่ครั้งเดียวได้ 0.45') },
    { see: 'resp', async do(s) { setRank('phenotype'); app.showGenetic = true; addLine('gebv', 'gebv', s + ':gebv'); await hatch(5, 'quick', 'phenotype'); },
      text: () => tx(`Two lines, 5 generations. Records: <b>${signed(now().meanA - first().meanA, 1)}</b> eggs. DNA: <b>${signed(lineNow('gebv').last.meanA - first().meanA, 1)}</b> eggs (true genetic means).`, `สองสาย 5 รุ่น คัดจากบันทึก <b>${signed(now().meanA - first().meanA, 1)}</b> ฟอง คัดจากดีเอ็นเอ <b>${signed(lineNow('gebv').last.meanA - first().meanA, 1)}</b> ฟอง (ค่าเฉลี่ยทางพันธุกรรมจริง)`) },
    { see: 'resp', text: tx('On average the DNA line gains about three and a half times as much here, mainly because roosters can be chosen too. But somebody still has to count eggs: the prediction needs a reference population with records.', 'โดยเฉลี่ยสายดีเอ็นเอเพิ่มขึ้นประมาณสามเท่าครึ่งในเกมนี้ เหตุผลหลักคือคัดพ่อไก่ได้ด้วย แต่ยังต้องมีคนนับไข่ เพราะการทำนายต้องใช้ประชากรอ้างอิงที่มีบันทึก') },
  ] },
  { id: 'roosters', title: tx('Too few roosters', 'พ่อไก่น้อยเกินไป'), steps: [
    { see: 'resp', async do(s) { const P = { trait: 'eggs', method: 'gebv', keepM: 1, keepF: 10, acc: 0.6, loss: 0.3 }; const one = new PedigreeFlock(P, s); await useQFlock(one); q.rank = 'gebv'; q.label = both('ln_one'); q.lines.push({ key: 'eight', flock: new PedigreeFlock({ ...P, keepM: 8 }, s + ':8', one.birds, one), label: both('ln_eight'), color: '#006e5f' }); changed(); },
      text: tx('Two flocks from the same birds, both selected for eggs on DNA. One keeps <b>1 rooster</b> each generation, the other keeps <b>8</b>. The yard shows the flock with 1.', 'สองฝูงจากไก่ชุดเดียวกัน คัดเลือกจำนวนไข่จากดีเอ็นเอเหมือนกัน ฝูงหนึ่งใช้<b>พ่อไก่ 1 ตัว</b>ทุกรุ่น อีกฝูงใช้ <b>8 ตัว</b> ลานไก่แสดงฝูงที่ใช้ 1 ตัว') },
    { see: 'resp', do: () => hatch(3, 'quick', 'gebv'), text: () => tx(`Three generations. Inbreeding F: 1 rooster <b>${f(now().F, 2)}</b>, 8 roosters <b>${f(lineNow('eight').last.F, 2)}</b>. Chicks of one rooster are all half or full sibs.`, `สามรุ่น ค่าเลือดชิด F พ่อไก่ 1 ตัว <b>${f(now().F, 2)}</b> พ่อไก่ 8 ตัว <b>${f(lineNow('eight').last.F, 2)}</b> ลูกของพ่อไก่ตัวเดียวเป็นพี่น้องกันทั้งหมด`) },
    { see: 'resp', do: () => hatch(7, 'quick', 'gebv'), text: () => tx(`Ten generations. F is <b>${f(now().F, 2)}</b> against <b>${f(lineNow('eight').last.F, 2)}</b>. Gain: ${signed(now().level - first().level, 1)} against ${signed(lineNow('eight').last.level - first().level, 1)} eggs.`, `สิบรุ่น ค่า F <b>${f(now().F, 2)}</b> เทียบกับ <b>${f(lineNow('eight').last.F, 2)}</b> ไข่เพิ่มขึ้น ${signed(now().level - first().level, 1)} เทียบกับ ${signed(lineNow('eight').last.level - first().level, 1)} ฟอง`) },
    { see: 'resp', text: tx('Over 200 runs the gain is 10.4 eggs with 1 rooster and 13.5 with 8. Inbreeding takes eggs away (0.3 % for each 1 % of F, close to a figure for White Leghorns, Flock et al. 1991), and variation runs out. Single runs differ.', 'เมื่อเล่นซ้ำ 200 ครั้ง พ่อไก่ 1 ตัวได้เพิ่ม 10.4 ฟอง พ่อไก่ 8 ตัวได้ 13.5 ฟอง เพราะเลือดชิดทำให้ไข่ลดลง (0.3% ต่อ F ทุก 1% ใกล้เคียงค่าในไก่เล็กฮอร์นขาว Flock และคณะ 1991) และความแปรปรวนลดลง แต่ละครั้งอาจได้ผลต่างกัน') },
  ] },
];

let S = null, nextShow = 'bell';
const show = () => S && shows.find(x => x.id === S.id);
export const presetShow = id => { if (shows.some(x => x.id === id)) nextShow = id; };
export const currentShow = () => S;
export function stopShow() { if (S) { clearTimeout(S.timer); S = null; } }

export async function startShow(id = nextShow, fresh = false) {
  stopShow();
  nextShow = id;
  app.quant = true; app.mask = new Set(); app.sheet = 'main'; app.formation = 'line'; app.showGenetic = false; app.tab = shows.find(x => x.id === id).steps[0].see;
  q.rank = 'phenotype';
  S = { id, i: -1, playing: true, busy: false, timer: 0, seed: fresh ? 'show:' + Math.random().toString(36).slice(2) : 'show:' + id };
  await to(0);
}
async function to(i) {
  const me = S, step = show().steps[i];
  if (!step) return;
  clearTimeout(me.timer);
  me.i = i; me.busy = true; me.text = typeof step.text === 'function' ? null : step.text;
  app.tab = step.see;
  renderShow();
  try { await step.do?.(me.seed + ':' + (step.newFlock ?? i)); if (i === 0 && me === S) await setQFormation('line'); } catch (e) { console.error('show', e); }
  if (me !== S) return;
  me.busy = false; me.text = typeof step.text === 'function' ? step.text() : step.text;
  changed(); renderShow(); announce(plain(T(me.text)));
  wait();
}
// time to read the caption before the next step
function wait() {
  const me = S;
  clearTimeout(me.timer);
  if (!me.playing || me.busy || me.i >= show().steps.length - 1) return;
  me.timer = setTimeout(() => { if (me === S) to(me.i + 1); }, 4000 + plain(me.text.en).length * 55);
}
export function renderShow() {
  if (app.mode !== 'show' || !S) return;
  const panel = $('#panel'), me = S, sh = show(), n = sh.steps.length, end = me.i >= n - 1;
  const focus = panel.contains(document.activeElement) ? document.activeElement.id : null;
  clear(panel); panel.dataset.at = 'show';
  const btn = (id, label, fn, cls = '', off = false) => h('button', { class: 'btn ' + cls, id: 'b-s' + id, onclick: fn, disabled: off }, label);
  panel.append(...[h('h2', { tabindex: -1 }, T(sh.title)),
    h('ol', { class: 'dots', 'aria-label': `${me.i + 1} / ${n}` }, sh.steps.map((_, i) => h('li', { class: i === me.i ? 'now' : i < me.i ? 'past' : '', 'aria-hidden': 'true' }))),
    h('div', { class: 'caption', html: me.text ? T(me.text) : '…' }),
    h('div', { class: 'row' },
      end ? btn('new', t('sNew'), () => startShow(me.id, true), 'main', me.busy) : btn('next', t('sNext'), () => to(me.i + 1), 'main', me.busy),
      end ? null : btn('pause', t(me.playing ? 'sPause' : 'sPlay'), () => { me.playing = !me.playing; renderShow(); wait(); }),
      btn('again', t('sAgain'), () => startShow(me.id), 'small')),
    h('div', { id: 'inline-chart' }),
    h('h3', { style: 'margin-top:18px' }, t('otherShows')),
    h('div', { class: 'opts' }, shows.filter(x => x.id !== me.id).map(x => h('button', { class: 'opt', id: 'b-show-' + x.id, onclick: () => startShow(x.id) }, T(x.title))))].filter(Boolean));
  drawShowChart();
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
// on a phone the graph sits under the caption
export function drawShowChart() {
  const el = $('#inline-chart');
  if (el && S && innerWidth < 900 && q.flock) drawInto(el, show().steps[S.i].see, true);
}
