// "Go deeper": optional parts shown after a mission of part 2 is finished. No points, never in the result file.
// { title, text, button, do(ctx, api), after(ctx), see: 'dist'|'resp'|'po' } or { title, text, calc: true }
import { QFlock, intensity } from './qsim.js';
const t = (en, th) => ({ en, th });
const f = (x, d = 0) => x.toFixed(d).replace('-', '\u2212');
const rows = (head, list) => `<table><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr>${list.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
const kept = [1, 2, 4, 10, 20].map(k => [k, f(intensity(k, 20), 2), f(intensity(k, 20) * 180), f(0.4 * intensity(k, 20) * 180)]);

export const deeper = {
  qgenes: [{
    title: t('How many birds fall in each class?', 'แต่ละกลุ่มมีไก่กี่ตัว'),
    text: t('<p>With every allele at frequency 0.5, one gene gives 1:2:1 and two genes give 1:4:6:4:1. In general, <i>n</i> genes give 2<i>n</i> + 1 classes in the proportions of the binomial (½ + ½)<sup>2<i>n</i></sup>. With 5 genes, an extreme class holds only 1 bird in 1,024.</p>',
      '<p>เมื่อทุกแอลลีลมีความถี่ 0.5 ยีน 1 คู่ให้สัดส่วน 1:2:1 ยีน 2 คู่ให้ 1:4:6:4:1 โดยทั่วไปยีน <i>n</i> คู่ให้ 2<i>n</i> + 1 กลุ่ม ตามสัดส่วนทวินาม (½ + ½)<sup>2<i>n</i></sup> ถ้ามียีน 5 คู่ กลุ่มปลายสุดแต่ละข้างมีไก่เพียง 1 ใน 1,024 ตัว</p>'),
    button: t('Show a flock with 5 genes', 'ดูฝูงที่มียีน 5 คู่'), see: 'dist',
    async do(ctx, api) { await api.newFlock({ loci: 5, demoSpan: 75, N: 40 }); api.view('dist'); await api.formation('line'); },
    after: () => t('<p>Eleven classes are possible, but 40 birds rarely fill the outer ones.</p>', '<p>เป็นไปได้ 11 กลุ่ม แต่ไก่ 40 ตัวมักไม่มีตัวที่อยู่ในกลุ่มริมสุด</p>'),
  }],
  qh2: [{
    title: t('Why was your slope not exactly h²?', 'ทำไมความชันของคุณไม่เท่ากับ h² พอดี'),
    text: t('<p>The slope is an estimate from 120 chicks, so chance moves it. In this game its standard error is about 0.14: with h² = 0.4, about 95 % of flocks give a slope between 0.13 and 0.66. Breeders use thousands of birds, and all relatives at once, to get a narrow estimate.</p>',
      '<p>ความชันเป็นค่าประมาณจากลูกไก่ 120 ตัว จึงแกว่งตามความบังเอิญ ในเกมนี้มีความคลาดเคลื่อนมาตรฐานประมาณ 0.14 ถ้า h² = 0.4 ฝูงราว 95% จะได้ความชันระหว่าง 0.13 ถึง 0.66 งานจริงจึงใช้ไก่หลายพันตัวและใช้ข้อมูลของญาติทุกตัวพร้อมกัน เพื่อให้ค่าประมาณแคบลง</p>'),
    button: t('Repeat the test with 10 new flocks', 'ทำซ้ำกับฝูงใหม่ 10 ฝูง'),
    do(ctx) {
      ctx.vars.tries = (ctx.vars.tries || 0) + 1;
      ctx.vars.slopes = Array.from({ length: 10 }, (_, k) => {
        const x = new QFlock({ h2: 0.4, N: 120, keepM: 60, keepF: 60 }, `slopes:${ctx.vars.tries}:${k}:${ctx.rng()}`);
        x.select('random'); x.step();
        return x.parentChick().slope;
      });
    },
    after: ctx => { const s = ctx.vars.slopes, m = s.reduce((a, b) => a + b, 0) / s.length, list = s.map(x => f(x, 2)).join(', ');
      return t(`<p>Ten flocks, all with h² = 0.4. Slopes: ${list}. Their average is <b>${f(m, 2)}</b>.</p>`, `<p>ฝูง 10 ฝูงที่มี h² = 0.4 เท่ากันหมด ได้ความชัน ${list} เฉลี่ย <b>${f(m, 2)}</b></p>`); },
  }],
  qbreeder: [{
    title: t('Selection intensity: S without weighing the parents', 'ความเข้มข้นการคัดเลือก: หา S โดยไม่ต้องชั่งพ่อแม่'),
    text: t(`<p>The share you keep fixes the <b>selection intensity</b> <i>i</i>, the superiority of the parents in SD units. Then S = <i>i</i> × σ<sub>P</sub>, and R = <i>i</i> × h² × σ<sub>P</sub>. For 20 birds of one sex, with σ<sub>P</sub> = 180 g and h² = 0.4, if both sexes are chosen this way:</p>${rows(['kept of 20', '<i>i</i>', 'S (g)', 'R (g)'], kept)}<p>You kept 4 roosters and 10 hens, so your <i>i</i> is the average of the two, about 1.05.</p>`,
      `<p>สัดส่วนที่คัดไว้เป็นตัวกำหนด<b>ความเข้มข้นการคัดเลือก</b> <i>i</i> คือพ่อแม่เหนือกว่าค่าเฉลี่ยฝูงกี่เท่าของส่วนเบี่ยงเบนมาตรฐาน ดังนั้น S = <i>i</i> × σ<sub>P</sub> และ R = <i>i</i> × h² × σ<sub>P</sub> ถ้ามีไก่เพศละ 20 ตัว σ<sub>P</sub> = 180 กรัม h² = 0.4 และคัดทั้งสองเพศแบบเดียวกัน จะได้</p>${rows(['คัดจาก 20', '<i>i</i>', 'S (กรัม)', 'R (กรัม)'], kept)}<p>คุณคัดพ่อไก่ 4 ตัวและแม่ไก่ 10 ตัว ค่า <i>i</i> จึงเป็นค่าเฉลี่ยของสองเพศ ประมาณ 1.05</p>`),
  }],
  qgens: [{
    title: t('Where did the genetic variance go?', 'ความแปรปรวนทางพันธุกรรมหายไปไหน'),
    text: t('<p>R = h² S uses the h² of that generation. As V<sub>A</sub> falls, h² falls, and the real line bends below the prediction. Over many runs of this game V<sub>A</sub> is down to about 55 % after 8 generations. Part of the loss is the Bulmer effect, which shows from the first generation and recovers when selection stops. The rest is drift and inbreeding, which does not come back by itself.</p>',
      '<p>R = h² S ใช้ค่า h² ของรุ่นนั้น เมื่อ V<sub>A</sub> ลดลง h² ก็ลดลง เส้นจริงจึงโค้งต่ำกว่าเส้นทำนาย เมื่อเล่นเกมนี้ซ้ำหลายครั้ง หลังคัดเลือก 8 รุ่น V<sub>A</sub> เหลือประมาณ 55% ส่วนหนึ่งคือปรากฏการณ์บูลเมอร์ ซึ่งเห็นได้ตั้งแต่รุ่นแรกและกลับคืนมาได้เมื่อหยุดคัดเลือก ที่เหลือมาจากดริฟต์และเลือดชิด ซึ่งไม่กลับคืนมาเอง</p>'),
    button: t('Show V<sub>A</sub> in my selected line', 'ดู V<sub>A</sub> ในสายคัดเลือกของฉัน'),
    do() {},
    after: ctx => { const list = ctx.flock.history.filter(e => e.gen % 2 === 0).map(e => [e.gen, f(e.varA), f(e.varA / (e.varA + 19440), 2)]);
      return t(`${rows(['generation', 'V<sub>A</sub> (g²)', 'h² now'], list)}<p>Worked out from the true breeding values of 40 birds, so it jumps about. V<sub>E</sub> stays at 19,440 g².</p>`, `${rows(['รุ่น', 'V<sub>A</sub> (กรัม²)', 'h² ตอนนี้'], list)}<p>คำนวณจากค่าการผสมพันธุ์จริงของไก่ 40 ตัว ตัวเลขจึงแกว่ง ส่วน V<sub>E</sub> คงที่ที่ 19,440 กรัม²</p>`); },
  }],
  qgenomic: [{
    title: t('Gain per year: ΔG = i × r × σ<sub>A</sub> ÷ L', 'ความก้าวหน้าต่อปี ΔG = i × r × σ<sub>A</sub> ÷ L'),
    text: t('<p>Four things set the speed of a breeding program: selection intensity <i>i</i>, accuracy <i>r</i>, the genetic SD σ<sub>A</sub>, and the generation interval L. Here <i>i</i> = 1.05 and σ<sub>A</sub> = 4.0 eggs. Halving L does as much as doubling the accuracy. That is why reading DNA in young animals changed dairy breeding so much.</p>',
      '<p>ความเร็วของการปรับปรุงพันธุ์ขึ้นกับสี่อย่าง คือความเข้มข้นการคัดเลือก <i>i</i> ความแม่นยำ <i>r</i> ส่วนเบี่ยงเบนมาตรฐานทางพันธุกรรม σ<sub>A</sub> และช่วงชั่วอายุ L ในที่นี้ <i>i</i> = 1.05 และ σ<sub>A</sub> = 4.0 ฟอง การลด L ลงครึ่งหนึ่งให้ผลเท่ากับเพิ่มความแม่นยำเป็นสองเท่า การอ่านดีเอ็นเอในสัตว์อายุน้อยจึงเปลี่ยนการปรับปรุงพันธุ์โคนมไปมาก</p>'),
    calc: true,
  }],
};
export const gainPerGeneration = r => 1.05 * r * 9 * Math.sqrt(0.2);
