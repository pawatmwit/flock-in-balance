// The ten missions. Words and answers only; the runner (js/ui/runner.js) shows the steps.
// Genotype arrays are [black, blue, splash]. Every answer is worked out from ctx at the moment it is shown.
// Text functions in 'scene' steps never read what their own do() makes.

// the Thai word for allele must not be split across lines
const whole = s => s.replace(/แอลลีล(?!<\/span>)/g, '<span style="white-space:nowrap">แอลลีล</span>');
const t = (en, th) => ({ en, th: whole(th) });

// numbers as text, with a true minus sign
const f = (x, d = 2) => (x == null || !Number.isFinite(x)) ? '?' : x.toFixed(d).replace('-', '\u2212');
const chiF = x => f(x, x >= 100 ? 0 : 2);

const BL = '<i>Bl</i>';
const WT = '<i>bl</i><sup>+</sup>';
const P = '<i>p</i>';
const Q = '<i>q</i>';
const CHI = '<i>\u03c7</i><sup>2</sup>';
const NE = '<i>N</i><sub>e</sub>';
const DF = '\u0394<i>F</i>';

const rand = ctx => typeof ctx.rng === 'function' ? ctx.rng() : ctx.rng.next();
const between = (ctx, lo, hi) => lo + Math.floor(rand(ctx) * (hi - lo + 1));

// what is on screen now
function see(ctx) {
  const c = [0, 0, 0];
  for (const b of ctx.flock.birds) c[b.g]++;
  const n = c[0] + c[1] + c[2];
  const p = (c[1] + 2 * c[2]) / (2 * n);
  return { c, black: c[0], blue: c[1], splash: c[2], n, p, q: 1 - p };
}
const expectedOf = s => [s.q * s.q * s.n, 2 * s.p * s.q * s.n, s.p * s.p * s.n];
const chiOf = counts => {
  const n = counts[0] + counts[1] + counts[2];
  const p = (counts[1] + 2 * counts[2]) / (2 * n), q = 1 - p;
  if (p <= 0 || q <= 0) return null;                       // one allele missing: nothing to test
  const e = [q * q * n, 2 * p * q * n, p * p * n];
  if (Math.min(...e) < 5 - 1e-9) return null;              // too few expected: the test is not valid
  return counts.reduce((sum, o, i) => sum + (o - e[i]) ** 2 / e[i], 0);
};
const fOf = s => (s.p <= 0 || s.p >= 1) ? null : 1 - (s.blue / s.n) / (2 * s.p * s.q);
export function shownPQ(p, d = 3) {
  const a = Number(p.toFixed(d)), b = Number((1 - a).toFixed(d));
  return { p: f(a, d), q: f(b, d), het: 2 * a * b };
}
const last = ctx => ctx.flock.history[ctx.flock.history.length - 1];

// founder counts in exact Hardy-Weinberg proportions
function hwFounders(p, N) {
  const splash = Math.round(p * p * N), blue = Math.round(2 * p * (1 - p) * N);
  return [N - splash - blue, blue, splash];
}
const flockOf = (counts, extra = {}) => {
  const N = counts[0] + counts[1] + counts[2];
  return { counts, N, roosters: Math.floor(N / 2), w: [1, 1, 1], u: 0, v: 0, m: 0, mating: 'random', ...extra };
};
const drawnFlock = (N, roosters, p0, extra = {}) =>
  ({ N, roosters, p0, counts: null, w: [1, 1, 1], u: 0, v: 0, m: 0, mating: 'random', ...extra });

/* 1. Count the flock */

// About 24 birds, every color at least 3. Redrawn until the square root shortcut gives a clearly
// different (wrong) p, so that the last question is honest.
export function countDraw(ctx) {
  if (ctx.vars.draw) return ctx.vars.draw;
  let black, blue, splash, tries = 0;
  do {
    black = between(ctx, 4, 11);
    splash = between(ctx, 3, 8);
    blue = 24 - black - splash;
  } while ((blue < 3 || Math.abs(Math.sqrt(splash / 24) - (blue + 2 * splash) / 48) < 0.04) && ++tries < 200);
  if (tries >= 200) [black, blue, splash] = [9, 9, 6];
  return (ctx.vars.draw = [black, blue, splash]);
}

const count = {
  id: 'count', core: true, minutes: 4,
  title: t('Count the flock', 'นับฝูงไก่'),
  goal: t('Find the two allele frequencies by counting alleles.', 'หาความถี่แอลลีลทั้งสองด้วยการนับแอลลีล'),
  steps: [
    {
      type: 'scene',
      text: t(`This is your flock. Every bird carries two alleles of one gene. Black is ${WT}${WT}, blue is ${BL}${WT}, splash is ${BL}${BL}.`,
        `นี่คือฝูงไก่ของคุณ ไก่ทุกตัวมีแอลลีลของยีนนี้สองแอลลีล สีดำคือ ${WT}${WT} สีเทาฟ้า (blue) คือ ${BL}${WT} สีสแปลช (splash) คือ ${BL}${BL}`),
      do: async (ctx, api) => { await api.newFlock(flockOf(countDraw(ctx))); await api.formation('free'); },
    },
    {
      type: 'predict', id: 'guess', hide: ['p', 'counts', 'expected', 'F'],
      text: t(`Just by looking, how common is the ${BL} allele in this flock?`,
        `ลองดูด้วยตา แอลลีล ${BL} ในฝูงนี้มีมากแค่ไหน`),
      options: [t('Less than half', 'น้อยกว่าครึ่ง'), t('About half', 'ประมาณครึ่งหนึ่ง'), t('More than half', 'มากกว่าครึ่ง')],
      then: t('Keep your guess. Now we count.', 'จำคำตอบไว้ แล้วมานับกัน'),
    },
    {
      type: 'scene',
      text: t('Ask the birds to gather in three groups, one for each color.', 'ให้ไก่แยกเป็นสามกลุ่ม กลุ่มละสี'),
      do: (ctx, api) => api.formation('rows'),
    },
    {
      type: 'numbers', id: 'tally', points: 2, hide: ['counts', 'p', 'expected', 'F', 'chi2'],
      text: t('Count the birds in each group.', 'นับจำนวนไก่ในแต่ละกลุ่ม'),
      fields: [
        { id: 'black', label: t('Black', 'ดำ'), answer: ctx => see(ctx).black, tol: 0 },
        { id: 'blue', label: t('Blue', 'เทาฟ้า'), answer: ctx => see(ctx).blue, tol: 0 },
        { id: 'splash', label: t('Splash', 'สแปลช'), answer: ctx => see(ctx).splash, tol: 0 },
      ],
      hints: [
        t('Count one group at a time. Turn the view if birds hide each other.', 'นับทีละกลุ่ม ถ้าไก่บังกันให้หมุนมุมมอง'),
        ctx => { const s = see(ctx); return t(`The three numbers must add up to ${s.n} birds.`, `ตัวเลขทั้งสามรวมกันต้องได้ ${s.n} ตัว`); },
      ],
      explain: ctx => { const s = see(ctx); return t(
        `${s.black} black + ${s.blue} blue + ${s.splash} splash = ${s.n} birds. These are genotype counts.`,
        `ดำ ${s.black} + เทาฟ้า ${s.blue} + สแปลช ${s.splash} = ${s.n} ตัว นี่คือจำนวนของแต่ละจีโนไทป์`); },
    },
    {
      type: 'number', id: 'copies', points: 2, hide: ['p', 'expected'],
      text: t(`How many copies of ${BL} are in the whole flock?`, `ทั้งฝูงมีแอลลีล ${BL} กี่ชุด`),
      answer: ctx => { const s = see(ctx); return 2 * s.splash + s.blue; }, tol: 0,
      hints: [
        t(`A splash bird carries two copies of ${BL}. A blue bird carries one.`, `ไก่สแปลชมี ${BL} สองชุด ไก่เทาฟ้ามีหนึ่งชุด`),
        ctx => { const s = see(ctx); return t(`Copies = 2 × ${s.splash} + ${s.blue}.`, `จำนวน ${BL} = 2 × ${s.splash} + ${s.blue}`); },
      ],
      explain: ctx => { const s = see(ctx); return t(
        `2 × ${s.splash} splash + ${s.blue} blue = ${2 * s.splash + s.blue} copies. Black birds add none.`,
        `สแปลช 2 × ${s.splash} + เทาฟ้า ${s.blue} = ${2 * s.splash + s.blue} ชุด ไก่ดำไม่มี ${BL}`); },
    },
    {
      type: 'number', id: 'p', points: 2, hide: ['p', 'expected', 'F'],
      text: t(`${P} is the frequency of ${BL} among all allele copies. Find ${P}. Give two decimals.`,
        `${P} คือความถี่ของ ${BL} จากแอลลีลทั้งหมดในฝูง หาค่า ${P} ตอบทศนิยมสองตำแหน่ง`),
      answer: ctx => see(ctx).p, tol: 0.006,
      hints: [
        t('Each bird has two copies, so the flock has twice as many copies as birds.', 'ไก่หนึ่งตัวมีสองชุด ทั้งฝูงจึงมีแอลลีลเป็นสองเท่าของจำนวนไก่'),
        ctx => { const s = see(ctx); return t(`${P} = ${2 * s.splash + s.blue} / (2 × ${s.n}).`, `${P} = ${2 * s.splash + s.blue} / (2 × ${s.n})`); },
      ],
      explain: ctx => { const s = see(ctx); return t(
        `${P} = ${2 * s.splash + s.blue} / ${2 * s.n} = ${f(s.p)}. We counted alleles, not birds.`,
        `${P} = ${2 * s.splash + s.blue} / ${2 * s.n} = ${f(s.p)} เรานับแอลลีล ไม่ได้นับตัวไก่`); },
    },
    {
      type: 'number', id: 'q', points: 2, hide: ['expected'],
      text: t(`Now ${Q}, the frequency of ${WT}. Give two decimals.`, `ต่อไปหา ${Q} ความถี่ของ ${WT} ตอบทศนิยมสองตำแหน่ง`),
      answer: ctx => see(ctx).q, tol: 0.006,
      hints: [
        t('There are only two alleles, so their frequencies add up to 1.', 'มีแอลลีลแค่สองแบบ ความถี่รวมกันจึงเท่ากับ 1'),
        ctx => { const v = shownPQ(see(ctx).p, 2); return t(`${Q} = 1 \u2212 ${v.p}.`, `${Q} = 1 \u2212 ${v.p}`); },
      ],
      explain: ctx => { const s = see(ctx), v = shownPQ(s.p, 2); return t(
        `${Q} = 1 \u2212 ${v.p} = ${v.q}. Counting (2 × ${s.black} + ${s.blue}) / ${2 * s.n} gives the same.`,
        `${Q} = 1 \u2212 ${v.p} = ${v.q} นับตรง ๆ จาก (2 × ${s.black} + ${s.blue}) / ${2 * s.n} ก็ได้ค่าเดียวกัน`); },
    },
    {
      type: 'choice', id: 'root', points: 1, shuffle: true,
      text: t(`A friend says: "${P} is just the square root of the share of splash birds." What do you answer?`,
        `เพื่อนบอกว่า "${P} ก็คือรากที่สองของสัดส่วนไก่สแปลช" คุณจะตอบว่าอย่างไร`),
      options: [
        t('Safe only if the flock is already in Hardy-Weinberg proportions', 'ใช้ได้เมื่อฝูงอยู่ในสัดส่วนฮาร์ดี-ไวน์เบิร์กแล้วเท่านั้น'),
        t('Always right, because splash birds are p²', 'ถูกเสมอ เพราะไก่สแปลชคือ p²'),
        t('Always wrong, because blue birds must be counted twice', 'ผิดเสมอ เพราะต้องนับไก่เทาฟ้าสองครั้ง'),
      ],
      answer: 0,
      hints: [
        t('Compare the shortcut with the value you counted.', 'ลองเทียบวิธีลัดกับค่าที่คุณนับได้'),
        ctx => { const s = see(ctx); return t(`\u221a(${s.splash} / ${s.n}) = ${f(Math.sqrt(s.splash / s.n))}, but counting gave ${f(s.p)}.`,
          `\u221a(${s.splash} / ${s.n}) = ${f(Math.sqrt(s.splash / s.n))} แต่การนับได้ ${f(s.p)}`); },
      ],
      explain: ctx => { const s = see(ctx); return t(
        `The shortcut gives ${f(Math.sqrt(s.splash / s.n))}, counting gives ${f(s.p)}. "Splash = ${P}\u00b2" is tempting, but it is true only in Hardy-Weinberg proportions. Counting always works.`,
        `วิธีลัดได้ ${f(Math.sqrt(s.splash / s.n))} แต่การนับได้ ${f(s.p)} สูตร สแปลช = ${P}\u00b2 ฟังดูน่าใช้ แต่จริงเมื่อฝูงอยู่ในสัดส่วนฮาร์ดี-ไวน์เบิร์กเท่านั้น การนับแอลลีลใช้ได้เสมอ`); },
    },
  ],
  why: t(`<p>Allele frequency is a share of <b>alleles</b>. Genotype frequency is a share of <b>birds</b>. With incomplete dominance the color shows the genotype, so we can count directly.</p>`,
    `<p>ความถี่แอลลีลคือสัดส่วนของ<b>แอลลีล</b> ความถี่จีโนไทป์คือสัดส่วนของ<b>ตัวไก่</b> ยีนนี้ข่มแบบไม่สมบูรณ์ สีขนจึงบอกจีโนไทป์ได้ เราจึงนับได้ตรง ๆ</p>`),
  takeaway: t(`${P} = (2 × splash + blue) / (2 × birds).`, `${P} = (2 × สแปลช + เทาฟ้า) / (2 × จำนวนไก่)`),
};

/* 2. Half and half */

const truckExpected = i => ctx => { const s = see(ctx); return expectedOf(s)[i]; };

const balance = {
  id: 'balance', core: true, minutes: 7,
  title: t('Half and half', 'ครึ่งต่อครึ่ง'),
  goal: t('See what one round of random mating does, then test it.', 'ดูว่าการผสมพันธุ์แบบสุ่มหนึ่งรุ่นทำอะไร แล้วทดสอบด้วยสถิติ'),
  steps: [
    {
      type: 'scene',
      text: t('A truck brings 200 black and 200 splash birds, half roosters and half hens. There is not one blue bird.',
        'รถบรรทุกส่งไก่ดำ 200 ตัว กับไก่สแปลช 200 ตัว เป็นพ่อไก่ครึ่งหนึ่ง แม่ไก่ครึ่งหนึ่ง ไม่มีไก่เทาฟ้าเลย'),
      do: async (ctx, api) => { await api.newFlock(flockOf([200, 0, 200])); await api.view('square'); await api.formation('square'); },
    },
    {
      type: 'predict', id: 'bluechicks',
      text: t(`Here ${P} = ${Q} = 0.5. They now mate at random. What share of the chicks will be blue?`,
        `ฝูงนี้ ${P} = ${Q} = 0.5 เมื่อไก่ผสมพันธุ์แบบสุ่ม ลูกไก่สีเทาฟ้าจะมีสัดส่วนเท่าไร`),
      options: [t('None', 'ไม่มีเลย'), t('About a quarter', 'ประมาณหนึ่งในสี่'), t('About half', 'ประมาณครึ่งหนึ่ง'), t('All of them', 'ทุกตัว')],
      then: t('Keep your guess.', 'จำคำตอบไว้'),
    },
    {
      type: 'numbers', id: 'exp0', points: 2, hide: ['expected', 'chi2'],
      text: t(`The blue tile is empty. How many birds of each color would 400 birds with ${P} = 0.5 have in Hardy-Weinberg proportions?`,
        `ช่องของไก่เทาฟ้าว่างอยู่ ถ้าไก่ 400 ตัวที่ ${P} = 0.5 อยู่ในสัดส่วนฮาร์ดี-ไวน์เบิร์ก ควรมีไก่แต่ละสีกี่ตัว`),
      fields: [
        { id: 'black', label: t('Black', 'ดำ'), answer: truckExpected(0), tol: 0.5 },
        { id: 'blue', label: t('Blue', 'เทาฟ้า'), answer: truckExpected(1), tol: 0.5 },
        { id: 'splash', label: t('Splash', 'สแปลช'), answer: truckExpected(2), tol: 0.5 },
      ],
      hints: [
        t(`Expected shares are ${Q}\u00b2, 2${P}${Q} and ${P}\u00b2. Then multiply by the number of birds.`, `สัดส่วนที่คาดหวังคือ ${Q}\u00b2, 2${P}${Q} และ ${P}\u00b2 แล้วคูณด้วยจำนวนไก่`),
        t('Black 0.5 × 0.5 × 400. Blue 2 × 0.5 × 0.5 × 400. Splash 0.5 × 0.5 × 400.', 'ดำ 0.5 × 0.5 × 400 เทาฟ้า 2 × 0.5 × 0.5 × 400 สแปลช 0.5 × 0.5 × 400'),
      ],
      explain: t('Black 100, blue 200, splash 100. The truck birds are 200, 0, 200. Same alleles, very different genotypes.',
        'ควรมีดำ 100 เทาฟ้า 200 สแปลช 100 แต่ไก่จากรถคือ 200, 0, 200 แอลลีลเท่ากัน แต่จีโนไทป์ต่างกันมาก'),
    },
    {
      type: 'number', id: 'chi0', points: 2, hide: ['chi2'],
      text: t(`${CHI} adds (observed \u2212 expected)\u00b2 / expected over the three colors. Work it out for the truck birds.`,
        `${CHI} คือผลรวมของ (สังเกต \u2212 คาดหวัง)\u00b2 / คาดหวัง ของทั้งสามสี คำนวณค่าของไก่ฝูงจากรถ`),
      answer: ctx => chiOf(see(ctx).c), tol: 0.5,
      hints: [
        t('Do one color at a time: observed 200, 0, 200 and expected 100, 200, 100.', 'ทำทีละสี ค่าสังเกตคือ 200, 0, 200 ค่าคาดหวังคือ 100, 200, 100'),
        t(`${CHI} = (200 \u2212 100)\u00b2/100 + (0 \u2212 200)\u00b2/200 + (200 \u2212 100)\u00b2/100`, `${CHI} = (200 \u2212 100)\u00b2/100 + (0 \u2212 200)\u00b2/200 + (200 \u2212 100)\u00b2/100`),
      ],
      explain: t(`100 + 200 + 100 = 400. There are 3 classes, minus 1, minus 1 for estimating ${P}: df = 1. The critical value at 0.05 is 3.84. This flock is far from Hardy-Weinberg.`,
        `100 + 200 + 100 = 400 มี 3 กลุ่ม ลบ 1 และลบอีก 1 เพราะประมาณ ${P} จากข้อมูล จึงได้ df = 1 ค่าวิกฤตที่ 0.05 คือ 3.84 ฝูงนี้ห่างจากสมดุลฮาร์ดี-ไวน์เบิร์กมาก`),
    },
    {
      type: 'run', gens: 1, speed: 'full',
      text: t('Now let them mate at random for one generation. Watch the chicks hatch.', 'ให้ไก่ผสมพันธุ์แบบสุ่มหนึ่งรุ่น ดูลูกไก่ฟัก'),
      button: t('Mate and hatch', 'ผสมพันธุ์และฟักไข่'),
      after: ctx => { const s = see(ctx); return t(
        `New flock: ${s.black} black, ${s.blue} blue, ${s.splash} splash. Look at the square.`,
        `ฝูงใหม่มีดำ ${s.black} เทาฟ้า ${s.blue} สแปลช ${s.splash} ตัว ดูที่ตารางสี่เหลี่ยม`); },
    },
    {
      type: 'number', id: 'chi1', points: 2, hide: ['expected', 'chi2'],
      text: ctx => { const s = see(ctx); return t(
        `New flock: ${s.black}, ${s.blue}, ${s.splash} (black, blue, splash). Find its own ${P}, the expected counts, then ${CHI}. Keep one decimal in expected counts. Answer with two.`,
        `ฝูงใหม่ ดำ ${s.black} เทาฟ้า ${s.blue} สแปลช ${s.splash} หา ${P} ของฝูงนี้ หาจำนวนคาดหวังโดยเก็บทศนิยมหนึ่งตำแหน่ง แล้วหา ${CHI} ตอบทศนิยมสองตำแหน่ง`); },
      answer: ctx => chiOf(see(ctx).c) ?? 0, tol: 0.25,
      hints: [
        ctx => { const s = see(ctx); return t(`Start with ${P} = (2 × ${s.splash} + ${s.blue}) / ${2 * s.n}. Do not reuse 0.5.`,
          `เริ่มจาก ${P} = (2 × ${s.splash} + ${s.blue}) / ${2 * s.n} อย่าใช้ 0.5 เดิม`); },
        ctx => { const s = see(ctx), e = expectedOf(s); return t(
          `${CHI} = (${s.black} \u2212 ${f(e[0], 1)})\u00b2/${f(e[0], 1)} + (${s.blue} \u2212 ${f(e[1], 1)})\u00b2/${f(e[1], 1)} + (${s.splash} \u2212 ${f(e[2], 1)})\u00b2/${f(e[2], 1)}`,
          `${CHI} = (${s.black} \u2212 ${f(e[0], 1)})\u00b2/${f(e[0], 1)} + (${s.blue} \u2212 ${f(e[1], 1)})\u00b2/${f(e[1], 1)} + (${s.splash} \u2212 ${f(e[2], 1)})\u00b2/${f(e[2], 1)}`); },
      ],
      explain: ctx => { const s = see(ctx), e = expectedOf(s); return t(
        `${P} = ${f(s.p, 3)}. Expected ${f(e[0], 1)}, ${f(e[1], 1)}, ${f(e[2], 1)}. Observed ${s.black}, ${s.blue}, ${s.splash}. So ${CHI} = ${chiF(chiOf(s.c) ?? 0)}.`,
        `${P} = ${f(s.p, 3)} ค่าคาดหวัง ${f(e[0], 1)}, ${f(e[1], 1)}, ${f(e[2], 1)} ค่าสังเกต ${s.black}, ${s.blue}, ${s.splash} ได้ ${CHI} = ${chiF(chiOf(s.c) ?? 0)}`); },
    },
    {
      type: 'choice', id: 'verdict', points: 1, shuffle: true,
      text: ctx => { const x = chiOf(see(ctx).c) ?? 0; return t(
        `Your ${CHI} is ${chiF(x)}. The critical value is 3.84 (df = 1). What is the right conclusion?`,
        `${CHI} ของคุณคือ ${chiF(x)} ค่าวิกฤตคือ 3.84 (df = 1) ข้อสรุปใดถูกต้อง`); },
      options: [
        t('Do not reject Hardy-Weinberg proportions', 'ไม่ปฏิเสธว่าฝูงอยู่ในสัดส่วนฮาร์ดี-ไวน์เบิร์ก'),
        t('Reject Hardy-Weinberg proportions', 'ปฏิเสธว่าฝูงอยู่ในสัดส่วนฮาร์ดี-ไวน์เบิร์ก'),
        t('It is proved that the flock is in equilibrium', 'พิสูจน์แล้วว่าฝูงอยู่ในสมดุล'),
      ],
      answer: ctx => (chiOf(see(ctx).c) ?? 0) > 3.841 ? 1 : 0,
      hints: [
        t('Is your value bigger or smaller than 3.84? A test never proves a hypothesis.', 'ค่าของคุณมากกว่าหรือน้อยกว่า 3.84 และการทดสอบไม่เคยพิสูจน์สมมติฐานว่าจริง'),
        ctx => { const x = chiOf(see(ctx).c) ?? 0; return t(`Compare ${chiF(x)} with 3.84. Only a bigger value rejects.`, `เทียบ ${chiF(x)} กับ 3.84 จะปฏิเสธเมื่อค่ามากกว่าเท่านั้น`); },
      ],
      explain: ctx => { const x = chiOf(see(ctx).c) ?? 0; return x > 3.841
        ? t(`${chiF(x)} is above 3.84, so we reject. This happens by chance in about 1 of 20 flocks that really mated at random. You got one of them.`,
          `${chiF(x)} มากกว่า 3.84 จึงปฏิเสธ ฝูงที่ผสมแบบสุ่มจริงก็เกิดแบบนี้ได้โดยบังเอิญ ประมาณ 1 ใน 20 ฝูง คุณได้ฝูงแบบนั้นพอดี`)
        : t(`${chiF(x)} is not above 3.84, so we do not reject. The data fit. That is not proof: other situations can give the same counts.`,
          `${chiF(x)} ไม่เกิน 3.84 จึงไม่ปฏิเสธ ข้อมูลเข้ากันได้กับสมดุล แต่ไม่ใช่การพิสูจน์ เพราะสถานการณ์อื่นก็ให้จำนวนแบบนี้ได้`); },
    },
    {
      type: 'run', gens: 5, speed: 'quick',
      text: t('Run five more generations. Do the genotype proportions keep moving far?', 'ผสมต่ออีกห้ารุ่น สัดส่วนจีโนไทป์ยังเปลี่ยนไปมากไหม'),
      button: t('Run 5 generations', 'ผสมต่อ 5 รุ่น'),
      after: ctx => { const s = see(ctx); return t(
        `Now ${P} = ${f(s.p)} with ${s.black} black, ${s.blue} blue, ${s.splash} splash. ${P} drifts a little by chance, and the proportions follow it.`,
        `ตอนนี้ ${P} = ${f(s.p)} มีดำ ${s.black} เทาฟ้า ${s.blue} สแปลช ${s.splash} ตัว ${P} ขยับเล็กน้อยตามความบังเอิญ และสัดส่วนก็ปรับตาม`); },
    },
    {
      type: 'choice', id: 'onegen', points: 1, shuffle: true,
      text: t('The truck flock was far from equilibrium. How long did random mating need to restore the proportions?',
        'ฝูงจากรถอยู่ห่างจากสมดุลมาก การผสมแบบสุ่มใช้เวลานานแค่ไหนจึงคืนสัดส่วนได้'),
      options: [
        t('One generation', 'หนึ่งรุ่น'),
        t('Many generations, a little at a time', 'หลายรุ่น ค่อย ๆ เข้าใกล้ทีละน้อย'),
        t('Never, because there were no blue parents', 'ไม่มีทาง เพราะไม่มีพ่อแม่สีเทาฟ้า'),
      ],
      answer: 0,
      hints: [
        t('Think about the square right after the first hatch.', 'นึกถึงตารางสี่เหลี่ยมหลังฟักไข่รุ่นแรก'),
        t('Each chick takes one allele from a random hen and one from a random rooster: 0.5 × 0.5 for each pairing.', 'ลูกไก่ได้แอลลีลหนึ่งจากแม่ และหนึ่งจากพ่อแบบสุ่ม แต่ละคู่จึงมีโอกาส 0.5 × 0.5'),
      ],
      explain: t(`One generation, because this gene is on an autosome and both sexes had the same ${P}. "Slowly, step by step" feels natural, but alleles are paired afresh in every hatch. Blue parents are not needed.`,
        `หนึ่งรุ่นก็พอ เพราะยีนนี้อยู่บนออโตโซม และทั้งสองเพศมี ${P} เท่ากัน หลายคนคิดว่าต้องค่อย ๆ ปรับ แต่แอลลีลถูกจับคู่ใหม่ทุกครั้งที่เกิดลูกไก่ และไม่จำเป็นต้องมีพ่อแม่สีเทาฟ้า`),
    },
  ],
  why: t(`<p>Random mating pairs alleles by chance, so genotypes come out near ${Q}\u00b2, 2${P}${Q}, ${P}\u00b2. The ${CHI} test asks whether the gap is bigger than chance usually gives.</p>`,
    `<p>การผสมแบบสุ่มจับคู่แอลลีลตามโอกาส จีโนไทป์จึงออกมาใกล้ ${Q}\u00b2, 2${P}${Q}, ${P}\u00b2 การทดสอบ ${CHI} ถามว่าความต่างมากกว่าที่ความบังเอิญมักให้หรือไม่</p>`),
  takeaway: t('One round of random mating restores the proportions. "Not rejected" is not "proved".', 'ผสมแบบสุ่มรุ่นเดียวก็คืนสัดส่วนได้ และ "ไม่ปฏิเสธ" ไม่ได้แปลว่า "พิสูจน์แล้ว"'),
};

/* 3. The flood */

// exact founders, so that every line starts at p = 0.5 with the same p in both sexes
const small = flockOf([2, 4, 2]);
const large = flockOf([50, 100, 50]);

const flood = {
  id: 'flood', core: true, minutes: 6,
  title: t('The flood', 'น้ำท่วมฟาร์ม'),
  goal: t('See how chance changes allele frequencies in small flocks.', 'ดูว่าความบังเอิญเปลี่ยนความถี่แอลลีลในฝูงเล็กได้อย่างไร'),
  steps: [
    {
      type: 'scene',
      text: t('A flock of 200 birds lives near the river. Both alleles are about equally common.', 'ฝูงไก่ 200 ตัวอยู่ใกล้แม่น้ำ แอลลีลทั้งสองมีพอ ๆ กัน'),
      do: async (ctx, api) => { await api.newFlock(drawnFlock(200, 100, 0.5)); await api.view('graph'); await api.formation('free'); },
    },
    {
      type: 'predict', id: 'floodp',
      text: t(`The water rises. Only 8 birds survive, picked by luck, not by color. What will happen to ${P}?`,
        `น้ำกำลังขึ้น จะรอดเพียง 8 ตัว รอดเพราะโชค ไม่เกี่ยวกับสี ${P} จะเป็นอย่างไร`),
      options: [
        t('Stay the same, because color does not matter', 'เท่าเดิม เพราะสีไม่มีผล'),
        t('Rise for sure', 'เพิ่มขึ้นแน่นอน'),
        t('Change, but nobody can say which way', 'เปลี่ยน แต่บอกล่วงหน้าไม่ได้ว่าทางไหน'),
      ],
      then: t('Let us see.', 'มาดูกัน'),
    },
    {
      type: 'scene',
      text: t('The flood comes. Watch which birds are left.', 'น้ำท่วมมาแล้ว ดูว่าเหลือไก่ตัวไหน'),
      do: async (ctx, api) => {
        if (ctx.vars.before == null) ctx.vars.before = see(ctx).p;
        if (ctx.flock.birds.length > 8) await api.bottleneck(8);
        ctx.vars.after = see(ctx).p;
        await api.formation('rows');
      },
    },
    {
      type: 'number', id: 'pafter', points: 2, hide: ['p'],
      text: ctx => { const s = see(ctx); return t(
        `${s.n} survivors: ${s.black} black, ${s.blue} blue, ${s.splash} splash. Find the new ${P}. Two decimals.`,
        `เหลือรอด ${s.n} ตัว ดำ ${s.black} เทาฟ้า ${s.blue} สแปลช ${s.splash} หา ${P} ใหม่ ตอบทศนิยมสองตำแหน่ง`); },
      answer: ctx => see(ctx).p, tol: 0.006,
      hints: [
        t('Use the same counting as before, with the survivors only.', 'นับแบบเดิม แต่นับเฉพาะตัวที่รอด'),
        ctx => { const s = see(ctx); return t(`${P} = (2 × ${s.splash} + ${s.blue}) / ${2 * s.n}.`, `${P} = (2 × ${s.splash} + ${s.blue}) / ${2 * s.n}`); },
      ],
      explain: ctx => {
        const s = see(ctx), was = ctx.vars.before ?? s.p, d = Math.abs(s.p - was);
        const head = `${P} = ${f(s.p)}. `, headTh = `${P} = ${f(s.p)} `;
        if (s.p === 0 || s.p === 1) return t(head + 'One allele is gone from this flock. Luck alone did that.', headTh + 'แอลลีลหนึ่งหายไปจากฝูง เป็นผลจากโชคล้วน ๆ');
        if (d < 0.03) return t(head + `Before it was ${f(was)}. This time luck moved it very little. It could easily have moved much more.`, headTh + `ก่อนน้ำท่วมคือ ${f(was)} ครั้งนี้โชคทำให้เปลี่ยนน้อยมาก แต่อาจเปลี่ยนมากกว่านี้ได้ง่าย ๆ`);
        return t(head + `Before it was ${f(was)}. No color was favored. A small sample of birds carried a different mix of alleles.`, headTh + `ก่อนน้ำท่วมคือ ${f(was)} ไม่มีสีใดได้เปรียบ ไก่กลุ่มเล็กแค่ติดแอลลีลมาในสัดส่วนที่ต่างไป`);
      },
    },
    {
      type: 'replicates', flocks: 10, gens: 30, params: small,
      text: t('Now ten flocks, each of only 8 birds, each starting at 0.5. Follow them for 30 generations.',
        'ต่อไปเป็นไก่สิบฝูง ฝูงละ 8 ตัว เริ่มที่ 0.5 ติดตามไป 30 รุ่น'),
      button: t('Run 10 small flocks', 'ทดลองไก่สิบฝูงเล็ก'),
      after: t('Each faint line is one flock. A line that reaches 0 or 1 stays there: fixation.', 'เส้นจางแต่ละเส้นคือหนึ่งฝูง เส้นที่ถึง 0 หรือ 1 จะค้างอยู่ตรงนั้น เรียกว่าแอลลีลถูกตรึง (fixation)'),
    },
    {
      type: 'choice', id: 'direction', points: 1, shuffle: true,
      text: t('What do the ten lines tell you about genetic drift?', 'เส้นทั้งสิบบอกอะไรเกี่ยวกับการเปลี่ยนความถี่ยีนแบบสุ่ม (genetic drift)'),
      options: [
        t('Its direction is random and differs between flocks', 'ทิศทางเป็นแบบสุ่ม แต่ละฝูงไปไม่เหมือนกัน'),
        t('It pushes every flock toward the same allele', 'ดันทุกฝูงไปหาแอลลีลเดียวกัน'),
        t('It always pushes the frequency back to 0.5', 'ดึงความถี่กลับมาที่ 0.5 เสมอ'),
      ],
      answer: 0,
      hints: [
        t('Compare where the lines go.', 'เทียบว่าเส้นต่าง ๆ ไปทางไหน'),
        t('Every flock started at 0.5 under the same rules. Only luck differed.', 'ทุกฝูงเริ่มที่ 0.5 ภายใต้กติกาเดียวกัน ต่างกันแค่โชค'),
      ],
      explain: t(`Drift has no direction. Averaged over very many flocks, ${P} stays near its start. "Back to 0.5" is tempting, but the flock has no memory of where it began.`,
        `ดริฟต์ไม่มีทิศทาง ถ้าเฉลี่ยจากหลายฝูงมาก ๆ ${P} จะอยู่ใกล้ค่าเริ่มต้น หลายคนคิดว่าจะกลับมาที่ 0.5 แต่ฝูงไก่จำไม่ได้ว่าเริ่มจากตรงไหน`),
    },
    {
      type: 'replicates', flocks: 10, gens: 30, params: large,
      text: t('Now the same test with ten flocks of 200 birds, again starting at 0.5.', 'ทดลองแบบเดิมกับไก่สิบฝูง ฝูงละ 200 ตัว เริ่มที่ 0.5 เช่นกัน'),
      button: t('Run 10 large flocks', 'ทดลองไก่สิบฝูงใหญ่'),
      after: t('Large flocks drift too, but usually much more slowly.', 'ฝูงใหญ่ก็เกิดดริฟต์ แต่โดยทั่วไปช้ากว่ามาก'),
    },
    {
      type: 'number', id: 'fix', points: 2,
      text: ctx => { const p = ctx.vars.after ?? see(ctx).p; return t(
        `A flock starts at ${P} = ${f(p)} in both sexes, with no other force. What is the chance that ${BL} ends up fixed? Two decimals.`,
        `ฝูงหนึ่งเริ่มที่ ${P} = ${f(p)} ทั้งในพ่อไก่และแม่ไก่ และไม่มีปัจจัยอื่น โอกาสที่ ${BL} จะถูกตรึงในที่สุดคือเท่าไร ตอบทศนิยมสองตำแหน่ง`); },
      answer: ctx => ctx.vars.after ?? see(ctx).p, tol: 0.006, pct: true,
      hints: [
        t('In the end one allele copy from today is the ancestor of all copies. Every copy has the same chance.', 'ในที่สุดแอลลีลทุกชุดจะสืบมาจากชุดเดียวในวันนี้ และทุกชุดมีโอกาสเท่ากัน'),
        ctx => { const p = ctx.vars.after ?? see(ctx).p; return t(`The chance equals the share of ${BL} copies now, which is ${f(p)}.`, `โอกาสเท่ากับสัดส่วนของ ${BL} ตอนนี้ คือ ${f(p)}`); },
      ],
      explain: ctx => { const p = ctx.vars.after ?? see(ctx).p; return t(
        `The chance is ${P} itself: ${f(p)}. A neutral allele takes over as often as it is common now.`,
        `โอกาสเท่ากับ ${P} คือ ${f(p)} แอลลีลที่เป็นกลางจะถูกตรึงในฝูงด้วยโอกาสเท่ากับความถี่ของมันตอนนี้`); },
    },
    {
      type: 'run', gens: 3, speed: 'quick',
      text: t('Back to your own farm. Let the survivors breed until the flock is large again.', 'กลับมาที่ฟาร์มของคุณ ให้ไก่ที่รอดผสมพันธุ์จนฝูงกลับมาใหญ่'),
      button: t('Breed 3 generations', 'ผสมต่อ 3 รุ่น'),
      after: ctx => { const s = see(ctx); return t(
        `${s.n} birds again: ${s.black} black, ${s.blue} blue, ${s.splash} splash.`,
        `กลับมาเป็น ${s.n} ตัว ดำ ${s.black} เทาฟ้า ${s.blue} สแปลช ${s.splash}`); },
    },
    {
      type: 'choice', id: 'chidrift', points: 1, shuffle: true,
      text: ctx => { const s = see(ctx), was = ctx.vars.before ?? s.p; return t(
        `${P} was ${f(was)} before the flood and is ${f(s.p)} now. Can a ${CHI} test on today's ${s.n} birds reveal that drift happened?`,
        `ก่อนน้ำท่วม ${P} = ${f(was)} ตอนนี้ ${f(s.p)} การทดสอบ ${CHI} กับไก่ ${s.n} ตัววันนี้จะบอกได้ไหมว่าเคยเกิดดริฟต์`); },
      options: [
        t('Usually not: genotypes come back close to the new p', 'มักบอกไม่ได้ เพราะจีโนไทป์กลับมาใกล้สัดส่วนของ p ใหม่'),
        t('Yes: p changed, so the test rejects', 'บอกได้ เพราะ p เปลี่ยน การทดสอบจึงปฏิเสธ'),
        t('Yes: the test compares with the flock before the flood', 'บอกได้ เพราะการทดสอบเทียบกับฝูงก่อนน้ำท่วม'),
      ],
      answer: 0,
      hints: [
        t(`Which ${P} does the test use for the expected counts?`, `การทดสอบใช้ ${P} ค่าไหนคำนวณจำนวนคาดหวัง`),
        t(`Expected counts come from the ${P} of the same birds that are tested, not from an earlier ${P}.`, `จำนวนคาดหวังมาจาก ${P} ของไก่ชุดที่กำลังทดสอบ ไม่ใช่ ${P} ในอดีต`),
      ],
      explain: ctx => {
        const x = chiOf(see(ctx).c);
        const en = x == null ? 'Here an expected count is below 5, so the test is not valid.'
          : x > 3.841 ? `Yours is ${chiF(x)}, above 3.84. Chance does that about 1 time in 20.` : `Yours is ${chiF(x)}, below 3.84.`;
        const th = x == null ? 'ฝูงนี้มีจำนวนคาดหวังต่ำกว่า 5 จึงใช้การทดสอบไม่ได้'
          : x > 3.841 ? `ของคุณได้ ${chiF(x)} เกิน 3.84 ซึ่งเกิดโดยบังเอิญได้ราว 1 ใน 20 ครั้ง` : `ของคุณได้ ${chiF(x)} ไม่ถึง 3.84`;
        return t(`Random mating rebuilds the proportions around the new ${P}. ${en} A passing test does not mean nothing happened. With only 8 birds, do not use the test.`,
          `การผสมแบบสุ่มจัดสัดส่วนใหม่ตาม ${P} ใหม่ ${th} การผ่านการทดสอบไม่ได้แปลว่าไม่มีอะไรเกิดขึ้น และฝูง 8 ตัวเล็กเกินจะใช้การทดสอบนี้`);
      },
    },
  ],
  why: t('<p>Each generation is a sample of the alleles before it. Small samples stray far from their source. That is genetic drift, and it can remove an allele for good.</p>',
    '<p>ไก่แต่ละรุ่นคือตัวอย่างแอลลีลจากรุ่นก่อน ตัวอย่างเล็กอาจเบี่ยงจากต้นทางได้มาก นี่คือการเปลี่ยนความถี่ยีนแบบสุ่ม (genetic drift) ซึ่งทำให้แอลลีลหายไปถาวรได้</p>'),
  takeaway: t('Small flocks change by luck, in any direction.', 'ฝูงเล็กเปลี่ยนไปตามโชค ทางไหนก็ได้'),
};

/* 4. The hawk */

const HAWK = [1, 0.8, 0.4];
const meanW = (s, w) => s.q * s.q * w[0] + 2 * s.p * s.q * w[1] + s.p * s.p * w[2];
const nextSel = (s, w) => (s.p * s.p * w[2] + s.p * s.q * w[1]) / meanW(s, w);
const hawkStart = ctx => ctx.vars.start ?? (ctx.vars.start = see(ctx));

const hawk = {
  id: 'hawk', core: true, minutes: 7,
  title: t('The hawk', 'เหยี่ยวมาแล้ว'),
  goal: t('Predict how selection changes p.', 'ทำนายว่าการคัดเลือกเปลี่ยน p อย่างไร'),
  steps: [
    {
      type: 'scene',
      text: t('A hawk finds pale chicks more easily. Made-up chances of growing up: black 1.0, blue 0.8, splash 0.4.',
        'เหยี่ยวเห็นลูกไก่สีอ่อนง่ายกว่า โอกาสรอดจนโต (ตัวเลขสมมติ) ดำ 1.0 เทาฟ้า 0.8 สแปลช 0.4'),
      do: async (ctx, api) => { await api.newFlock(flockOf([100, 200, 100], { w: HAWK })); ctx.vars.start = see(ctx); await api.view('graph'); await api.event('hawk'); },
    },
    {
      type: 'predict', id: 'hawkp',
      text: t(`The flock has ${P} = 0.50 now. What will happen to ${P} over the generations?`, `ตอนนี้ฝูงมี ${P} = 0.50 เมื่อผ่านไปหลายรุ่น ${P} จะเป็นอย่างไร`),
      options: [
        t('Fall, little by little', 'ลดลงทีละน้อย'),
        t('Drop to 0 in one generation', 'เหลือ 0 ในรุ่นเดียว'),
        t('Stay, because blue birds still carry the allele', 'เท่าเดิม เพราะไก่เทาฟ้ายังมีแอลลีลอยู่'),
      ],
      then: t('Work out the first step by hand.', 'ลองคำนวณรุ่นแรกด้วยมือ'),
    },
    {
      type: 'number', id: 'wbar', points: 2,
      text: t(`Mean fitness is the average chance of growing up: ${Q}\u00b2 × 1.0 + 2${P}${Q} × 0.8 + ${P}\u00b2 × 0.4. Find it. Two decimals.`,
        `ค่าความเหมาะสมเฉลี่ยคือโอกาสรอดเฉลี่ย ${Q}\u00b2 × 1.0 + 2${P}${Q} × 0.8 + ${P}\u00b2 × 0.4 คำนวณ ตอบทศนิยมสองตำแหน่ง`),
      answer: ctx => meanW(hawkStart(ctx), HAWK), tol: 0.006,
      hints: [
        t('First find the three genotype shares of the chicks, then weight each by its chance.', 'หาสัดส่วนจีโนไทป์ของลูกไก่ก่อน แล้วคูณด้วยโอกาสรอดของแต่ละแบบ'),
        ctx => { const s = hawkStart(ctx); return t(`${f(s.q * s.q)} × 1.0 + ${f(2 * s.p * s.q)} × 0.8 + ${f(s.p * s.p)} × 0.4`, `${f(s.q * s.q)} × 1.0 + ${f(2 * s.p * s.q)} × 0.8 + ${f(s.p * s.p)} × 0.4`); },
      ],
      explain: ctx => { const s = hawkStart(ctx); return t(
        `${f(s.q * s.q)} + ${f(2 * s.p * s.q * 0.8)} + ${f(s.p * s.p * 0.4)} = ${f(meanW(s, HAWK))}.`,
        `${f(s.q * s.q)} + ${f(2 * s.p * s.q * 0.8)} + ${f(s.p * s.p * 0.4)} = ${f(meanW(s, HAWK))}`); },
    },
    {
      type: 'number', id: 'pnext', points: 2,
      text: t(`Among survivors, ${P}\u2032 = (${P}\u00b2 × 0.4 + ${P}${Q} × 0.8) / mean fitness. Find ${P}\u2032. Two decimals.`,
        `ในกลุ่มที่รอด ${P}\u2032 = (${P}\u00b2 × 0.4 + ${P}${Q} × 0.8) / ค่าความเหมาะสมเฉลี่ย หา ${P}\u2032 ตอบทศนิยมสองตำแหน่ง`),
      answer: ctx => nextSel(hawkStart(ctx), HAWK), tol: 0.006,
      hints: [
        t(`Splash survivors give two ${BL} copies, blue survivors one. That is why the top has ${P}\u00b2 and ${P}${Q}.`, `สแปลชที่รอดให้ ${BL} สองชุด เทาฟ้าให้หนึ่งชุด ตัวเศษจึงมี ${P}\u00b2 และ ${P}${Q}`),
        ctx => { const s = hawkStart(ctx); return t(`(${f(s.p * s.p)} × 0.4 + ${f(s.p * s.q)} × 0.8) / ${f(meanW(s, HAWK))}`, `(${f(s.p * s.p)} × 0.4 + ${f(s.p * s.q)} × 0.8) / ${f(meanW(s, HAWK))}`); },
      ],
      explain: ctx => { const s = hawkStart(ctx); return t(
        `(${f(s.p * s.p * 0.4)} + ${f(s.p * s.q * 0.8)}) / ${f(meanW(s, HAWK))} = ${f(nextSel(s, HAWK))}. This is the expected value for a very large flock.`,
        `(${f(s.p * s.p * 0.4)} + ${f(s.p * s.q * 0.8)}) / ${f(meanW(s, HAWK))} = ${f(nextSel(s, HAWK))} เป็นค่าคาดหวังของฝูงขนาดใหญ่มาก`); },
    },
    {
      type: 'run', gens: 1, speed: 'full',
      text: t('Run one generation. Chicks that the hawk takes are replaced by more hatching, so the flock stays at 400.',
        'ให้ผ่านไปหนึ่งรุ่น ลูกไก่ที่เหยี่ยวเอาไปจะมีตัวใหม่ฟักมาแทน ฝูงจึงคงที่ 400 ตัว'),
      button: t('Run 1 generation', 'ผ่านไป 1 รุ่น'),
      after: ctx => { const s = see(ctx), e = nextSel(hawkStart(ctx), HAWK); return t(
        `Your flock has ${P} = ${f(s.p)}. The formula expected ${f(e)}.`, `ฝูงของคุณได้ ${P} = ${f(s.p)} สูตรคาดไว้ ${f(e)}`); },
    },
    {
      type: 'choice', id: 'gap', points: 1, shuffle: true,
      text: t(`Why might a real flock miss the formula's ${P}\u2032?`, `ทำไมฝูงจริงจึงไม่จำเป็นต้องได้ ${P}\u2032 ตรงตามสูตรพอดี`),
      options: [
        t('400 birds are a finite sample, so chance adds noise', 'ไก่ 400 ตัวเป็นตัวอย่างที่มีจำกัด จึงมีความบังเอิญปนอยู่'),
        t('The formula is only for dominant genes', 'สูตรนี้ใช้ได้กับยีนข่มเท่านั้น'),
        t('The hawk chooses to keep p above 0.40', 'เหยี่ยวพยายามรักษา p ให้สูงกว่า 0.40'),
      ],
      answer: 0,
      hints: [
        t('Think about the flood.', 'นึกถึงตอนน้ำท่วม'),
        t('Which chicks are born and which survive are both partly luck.', 'ลูกไก่จะเกิดเป็นแบบใด และตัวไหนจะรอด ต่างก็มีโชคปนอยู่'),
      ],
      explain: t('The formula gives the expectation. A real flock adds drift. The other answers sound like reasons, but fitness works for any dominance, and a hawk has no goal for allele frequencies.',
        'สูตรให้ค่าคาดหวัง ฝูงจริงมีดริฟต์ปนเข้ามา สูตรค่าความเหมาะสมใช้ได้กับการข่มทุกแบบ และเหยี่ยวไม่ได้มีเป้าหมายเรื่องความถี่แอลลีล'),
    },
    {
      type: 'choice', id: 'hatchfit', points: 1, shuffle: true,
      text: ctx => {
        const h = last(ctx).hatch, x = h ? chiOf(h.counts) : null, y = chiOf(see(ctx).c);
        if (x == null || y == null) return t(`Chicks are counted at hatch, before the hawk. In theory, why do they fit Hardy-Weinberg while ${P} falls?`, `ลูกไก่นับตอนฟัก ก่อนเจอเหยี่ยว ตามทฤษฎีทำไมจึงเข้าฮาร์ดี-ไวน์เบิร์ก ทั้งที่ ${P} ลดลง`);
        return t(`${CHI} now: chicks at hatch ${chiF(x)}, adults after the hawk ${chiF(y)}. In theory, why do chicks fit Hardy-Weinberg while ${P} falls?`,
          `${CHI} ตอนนี้ ลูกไก่แรกฟัก ${chiF(x)} ไก่โตหลังเจอเหยี่ยว ${chiF(y)} ตามทฤษฎี ทำไมลูกไก่จึงเข้าฮาร์ดี-ไวน์เบิร์ก ทั้งที่ ${P} ลดลง`);
      },
      options: [
        t('Random mating pairs alleles afresh, and the hawk acts only after hatching', 'การผสมแบบสุ่มจับคู่แอลลีลใหม่ และเหยี่ยวมาทีหลังการฟัก'),
        t('Selection never changes genotype counts', 'การคัดเลือกไม่เคยเปลี่ยนจำนวนจีโนไทป์'),
        t('A good fit shows there is no selection', 'ข้อมูลเข้ากันดี แสดงว่าไม่มีการคัดเลือก'),
      ],
      answer: 0,
      hints: [
        t('Check the order: mating, hatching, then the hawk.', 'ดูลำดับ ผสมพันธุ์ ฟักไข่ แล้วเหยี่ยวจึงมา'),
        t('Compare the hatch census with the adult census.', 'เทียบการนับตอนฟักกับการนับตอนโต'),
      ],
      explain: ctx => {
        const h = last(ctx).hatch, x = h ? chiOf(h.counts) : null, s = see(ctx), y = chiOf(s.c);
        const extraBlue = s.blue / s.n > 2 * s.p * s.q;
        const en = y == null ? '' : y > 3.841 ? ` Your adults fail the test${extraBlue ? ', with extra blue birds' : ''}.` : ' Your adults pass this time, although the hawk did act.';
        const th = y == null ? '' : y > 3.841 ? ` ไก่โตของคุณไม่ผ่านการทดสอบ${extraBlue ? ' เพราะมีเทาฟ้าเกินคาด' : ''}` : ' ครั้งนี้ไก่โตยังผ่านการทดสอบ ทั้งที่เหยี่ยวคัดจริง';
        const ex = x != null && x > 3.841;
        return t(`Each hatch pairs the survivors' alleles at random.${en} A good fit at hatch does not rule out selection.${ex ? ' Your chicks exceed 3.84, which chance does 1 time in 20.' : ''}`,
          `ลูกไก่เกิดจากการจับคู่แอลลีลของตัวที่รอดแบบสุ่ม${th} ลูกไก่ที่เข้ากันดีไม่ได้แปลว่าไม่มีการคัดเลือก${ex ? ' ลูกไก่ของคุณเกิน 3.84 ซึ่งเกิดโดยบังเอิญได้ 1 ใน 20 ครั้ง' : ''}`);
      },
    },
    {
      type: 'run', gens: 10, speed: 'quick',
      text: t('Run ten more generations and watch the line.', 'ผสมพันธุ์ต่ออีกสิบรุ่น แล้วดูเส้นกราฟ'),
      button: t('Run 10 generations', 'ผ่านไป 10 รุ่น'),
      after: ctx => { const s = see(ctx); return s.p === 0
        ? t(`${BL} is gone from the flock. The hawk and chance removed it.`, `${BL} หายไปจากฝูงแล้ว เพราะเหยี่ยวและความบังเอิญ`)
        : t(`Now ${P} = ${f(s.p)}. The fall slows when ${BL} is rare.`, `ตอนนี้ ${P} = ${f(s.p)} เมื่อ ${BL} เหลือน้อย การลดลงจะช้าลง`); },
    },
  ],
  why: t('<p>Selection changes which birds become parents, so it changes p. The survival numbers here are invented for the exercise.</p>',
    '<p>การคัดเลือกเปลี่ยนว่าไก่ตัวไหนได้เป็นพ่อแม่ p จึงเปลี่ยน ตัวเลขการรอดในภารกิจนี้สมมติขึ้นเพื่อฝึกคำนวณ</p>'),
  takeaway: t(`Selection moves ${P} in one direction. Chicks can still fit Hardy-Weinberg.`, `การคัดเลือกดัน ${P} ไปทางเดียว แต่ลูกไก่ยังเข้าฮาร์ดี-ไวน์เบิร์กได้`),
};

/* 5. Only blue, please */

const blue = {
  id: 'blue', core: false, minutes: 4,
  title: t('Only blue, please', 'ขอแต่สีเทาฟ้า'),
  goal: t('Find out why blue chickens never breed true.', 'หาคำตอบว่าทำไมไก่สีเทาฟ้าจึงไม่ให้ลูกตรงพันธุ์'),
  steps: [
    {
      type: 'scene',
      text: t('Buyers want blue birds. The farmer decides to breed from blue birds only.', 'ลูกค้าต้องการไก่สีเทาฟ้า เจ้าของฟาร์มจึงจะใช้เฉพาะไก่เทาฟ้าทำพันธุ์'),
      do: async (ctx, api) => { await api.newFlock(flockOf([50, 100, 50])); await api.formation('rows'); },
    },
    {
      type: 'predict', id: 'bluexblue',
      text: t('After many generations of breeding only blue birds, what will the chicks look like?', 'ถ้าใช้ไก่เทาฟ้าทำพันธุ์ติดต่อกันหลายรุ่น ลูกไก่จะเป็นอย่างไร'),
      options: [t('All blue', 'เทาฟ้าทุกตัว'), t('Mostly blue, then all blue', 'เทาฟ้าเป็นส่วนใหญ่ แล้วจะเทาฟ้าหมด'), t('Still a mix of three colors', 'ยังมีครบสามสี')],
      then: t('Try it.', 'ลองเลย'),
    },
    {
      type: 'scene',
      text: t('From now on only blue chicks are kept to breed. Black and splash chicks are not kept.',
        'จากนี้เก็บเฉพาะลูกไก่สีเทาฟ้าไว้ทำพันธุ์ ลูกไก่สีดำและสแปลชจะไม่ถูกเก็บ'),
      do: async (ctx, api) => { await api.set({ w: [0, 1, 0] }); await api.view('graph'); },
    },
    {
      type: 'run', gens: 2, speed: 'full',
      text: t('Breed two generations. The second comes from blue parents only.', 'ผสมสองรุ่น รุ่นที่สองเกิดจากพ่อแม่สีเทาฟ้าล้วน'),
      button: t('Breed blue birds', 'ผสมไก่เทาฟ้า'),
      after: ctx => { const h = last(ctx).hatch; const c = h ? h.counts : see(ctx).c; return t(
        `Chicks of blue × blue: ${c[0]} black, ${c[1]} blue, ${c[2]} splash. Only the blue ones were kept.`,
        `ลูกของเทาฟ้า × เทาฟ้า ได้ดำ ${c[0]} เทาฟ้า ${c[1]} สแปลช ${c[2]} ตัว เก็บไว้เฉพาะเทาฟ้า`); },
    },
    {
      type: 'numbers', id: 'ratio', points: 2,
      text: t('What share of chicks do you expect from blue × blue? Use decimals or percent.', 'ลูกจากเทาฟ้า × เทาฟ้า คาดว่าจะได้แต่ละสีสัดส่วนเท่าไร ตอบเป็นทศนิยมหรือร้อยละ'),
      fields: [
        { id: 'black', label: t('Black', 'ดำ'), answer: () => 0.25, tol: 0.006, pct: true },
        { id: 'blue', label: t('Blue', 'เทาฟ้า'), answer: () => 0.5, tol: 0.006, pct: true },
        { id: 'splash', label: t('Splash', 'สแปลช'), answer: () => 0.25, tol: 0.006, pct: true },
      ],
      pct: true,
      hints: [
        t(`Each blue parent passes ${BL} or ${WT} with equal chance.`, `พ่อแม่สีเทาฟ้าส่ง ${BL} หรือ ${WT} ให้ลูกด้วยโอกาสเท่ากัน`),
        t('Black 0.5 × 0.5. Blue 2 × 0.5 × 0.5. Splash 0.5 × 0.5.', 'ดำ 0.5 × 0.5 เทาฟ้า 2 × 0.5 × 0.5 สแปลช 0.5 × 0.5'),
      ],
      explain: t('1 black : 2 blue : 1 splash, every generation. Counts in one hatch wobble around these shares.', 'ได้ดำ 1 : เทาฟ้า 2 : สแปลช 1 ทุกรุ่น จำนวนจริงในแต่ละรุ่นแกว่งรอบสัดส่วนนี้'),
    },
    {
      type: 'choice', id: 'stays', points: 1, shuffle: true,
      text: ctx => { const s = see(ctx); return t(
        `All ${s.n} adults are blue and ${P} = ${f(s.p)}. Why does selecting blue not remove either allele?`,
        `ไก่โตทั้ง ${s.n} ตัวเป็นสีเทาฟ้า และ ${P} = ${f(s.p)} ทำไมการคัดเลือกสีเทาฟ้าจึงไม่กำจัดแอลลีลใดเลย`); },
      options: [
        t('Every blue parent carries one of each allele', 'พ่อแม่สีเทาฟ้าทุกตัวมีแอลลีลแบบละหนึ่ง'),
        t('The selection is still too weak', 'การคัดเลือกยังอ่อนเกินไป'),
        t(`${BL} is dominant and protects ${WT}`, `${BL} เป็นยีนข่มจึงปกป้อง ${WT}`),
      ],
      answer: 0,
      hints: [
        t('What is the genotype of every bird you keep?', 'ไก่ทุกตัวที่เก็บไว้มีจีโนไทป์อะไร'),
        ctx => { const s = see(ctx); return t(`${s.blue} blue birds carry ${s.blue} ${BL} copies and ${s.blue} ${WT} copies.`, `ไก่เทาฟ้า ${s.blue} ตัว มี ${BL} ${s.blue} ชุด และ ${WT} ${s.blue} ชุด`); },
      ],
      explain: t('Keeping only heterozygotes keeps the two alleles half and half. The selection is as strong as it can be, so more time will not help. Neither allele is fully dominant.',
        'เก็บเฉพาะเฮเทอโรไซโกต แอลลีลทั้งสองจึงคงอยู่ครึ่งต่อครึ่ง การคัดเลือกนี้แรงที่สุดแล้ว รอนานขึ้นก็ไม่ช่วย และไม่มีแอลลีลใดข่มสมบูรณ์'),
    },
    {
      type: 'choice', id: 'allblue', points: 1, shuffle: true,
      text: t('Puzzle. Which mating gives blue chicks only?', 'ปริศนา คู่ผสมแบบไหนให้ลูกสีเทาฟ้าทั้งหมด'),
      options: [t('Black × splash', 'ดำ × สแปลช'), t('Blue × blue', 'เทาฟ้า × เทาฟ้า'), t('Blue × black', 'เทาฟ้า × ดำ'), t('Blue × splash', 'เทาฟ้า × สแปลช')],
      answer: 0,
      hints: [
        t(`Every chick must get ${BL} from one parent and ${WT} from the other.`, `ลูกทุกตัวต้องได้ ${BL} จากฝั่งหนึ่ง และ ${WT} จากอีกฝั่ง`),
        t('Pick parents that can each give only one kind of allele.', 'เลือกพ่อแม่ที่แต่ละตัวส่งแอลลีลได้แบบเดียว'),
      ],
      explain: t(`Black gives only ${WT}, splash only ${BL}, so every chick is blue. "Blue × blue" tempts because we expect like to breed like, but half of those chicks are black or splash.`,
        `ไก่ดำส่งได้แต่ ${WT} สแปลชส่งได้แต่ ${BL} ลูกจึงเป็นเทาฟ้าทุกตัว หลายคนเลือกเทาฟ้า × เทาฟ้า เพราะคิดว่าลูกจะเหมือนพ่อแม่ แต่ลูกครึ่งหนึ่งเป็นดำหรือสแปลช`),
    },
  ],
  why: t('<p>A heterozygote cannot pass on its own genotype. Breeders who want blue chicks keep black and splash lines and cross them.</p>',
    '<p>เฮเทอโรไซโกตส่งต่อจีโนไทป์ของตัวเองทั้งชุดไม่ได้ ผู้เลี้ยงที่ต้องการลูกสีเทาฟ้าจึงเลี้ยงสายดำกับสายสแปลชไว้แล้วผสมข้ามกัน</p>'),
  takeaway: t('Blue does not breed true. Black × splash gives all blue.', 'สีเทาฟ้าไม่ตรงพันธุ์ ดำ × สแปลช ได้เทาฟ้าทุกตัว'),
};

/* 6. The neighbor's roosters */

const M = 0.1, PM = 0.9;
const rooster = {
  id: 'rooster', core: true, minutes: 6,
  title: t("The neighbor's roosters", 'ไก่จากบ้านข้าง ๆ'),
  goal: t('Measure what gene flow does to p.', 'ดูว่าการไหลของยีน (gene flow) ทำอะไรกับ p'),
  steps: [
    {
      type: 'scene',
      text: t(`Your flock is mostly black: ${P} = 0.10. Over the fence, the neighbor's flock is mostly splash: ${P} = 0.90.`,
        `ฝูงของคุณส่วนใหญ่สีดำ ${P} = 0.10 ข้างรั้ว ฝูงของเพื่อนบ้านส่วนใหญ่สแปลช ${P} = 0.90`),
      do: async (ctx, api) => { await api.newFlock(flockOf(hwFounders(0.1, 400), { pm: PM })); ctx.vars.p0 = see(ctx).p; await api.view('graph'); },
    },
    {
      type: 'predict', id: 'flowend',
      text: t("Each generation, 1 bird in 10 is replaced by one of the neighbor's birds, roosters and hens alike. Where will your p end up?",
        'ทุกรุ่น ไก่ 1 ใน 10 ตัว ทั้งตัวผู้และตัวเมีย ถูกแทนด้วยไก่จากเพื่อนบ้าน สุดท้าย p ของคุณจะไปอยู่ที่ไหน'),
      options: [t('Stay near 0.10', 'อยู่ใกล้ 0.10'), t('Stop halfway, near 0.50', 'หยุดครึ่งทาง ใกล้ 0.50'), t('Move toward 0.90', 'เข้าหา 0.90')],
      then: t('First, one generation by hand.', 'เริ่มจากคำนวณหนึ่งรุ่น'),
    },
    {
      type: 'number', id: 'mix', points: 2,
      text: t(`With ${M} new birds: ${P}\u2032 = (1 \u2212 ${M}) × your ${P} + ${M} × neighbor's ${P}. Find ${P}\u2032. Two decimals.`,
        `เมื่อมีไก่ใหม่ ${M} ของฝูง ${P}\u2032 = (1 \u2212 ${M}) × ${P} ของคุณ + ${M} × ${P} ของเพื่อนบ้าน หา ${P}\u2032 ตอบทศนิยมสองตำแหน่ง`),
      answer: ctx => (1 - M) * (ctx.vars.p0 ?? see(ctx).p) + M * PM, tol: 0.006,
      hints: [
        t('It is a weighted average: 90 parts of your flock, 10 parts of the neighbor.', 'เป็นค่าเฉลี่ยถ่วงน้ำหนัก ฝูงคุณ 90 ส่วน เพื่อนบ้าน 10 ส่วน'),
        ctx => { const p = ctx.vars.p0 ?? see(ctx).p; return t(`0.9 × ${f(p)} + 0.1 × 0.90`, `0.9 × ${f(p)} + 0.1 × 0.90`); },
      ],
      explain: ctx => { const p = ctx.vars.p0 ?? see(ctx).p; return t(
        `0.9 × ${f(p)} + 0.1 × 0.90 = ${f((1 - M) * p + M * PM)}.`, `0.9 × ${f(p)} + 0.1 × 0.90 = ${f((1 - M) * p + M * PM)}`); },
    },
    {
      type: 'scene',
      text: t('The gate is open. Watch the new birds arrive after one generation.', 'เปิดประตูรั้วแล้ว ดูไก่ใหม่เดินเข้ามาหลังผ่านหนึ่งรุ่น'),
      do: async (ctx, api) => { await api.set({ m: M, pm: PM }); if (ctx.flock.gen < 1) await api.step(1, 'full'); await api.formation('rows'); },
    },
    {
      type: 'numbers', id: 'wahlund', points: 2, hide: ['expected', 'F', 'chi2'],
      text: ctx => { const s = see(ctx); return t(
        `Now ${s.black} black, ${s.blue} blue, ${s.splash} splash. Find the share of blue birds, and the share 2${P}${Q} expected from this flock's ${P}. Two decimals.`,
        `ตอนนี้ดำ ${s.black} เทาฟ้า ${s.blue} สแปลช ${s.splash} หาสัดส่วนไก่เทาฟ้าจริง และสัดส่วน 2${P}${Q} ที่คาดจาก ${P} ของฝูงนี้ ตอบทศนิยมสองตำแหน่ง`); },
      fields: [
        { id: 'obs', label: t('Blue share seen', 'สัดส่วนเทาฟ้าจริง'), answer: ctx => { const s = see(ctx); return s.blue / s.n; }, tol: 0.006, pct: true },
        { id: 'exp', label: t('Expected 2pq', 'ค่าคาดหวัง 2pq'), answer: ctx => { const s = see(ctx); return 2 * s.p * s.q; }, tol: 0.011, pct: true },
      ],
      pct: true,
      hints: [
        t(`The first is blue birds divided by all birds. The second needs ${P} counted from alleles.`, `ข้อแรกคือไก่เทาฟ้าหารด้วยไก่ทั้งหมด ข้อสองต้องหา ${P} จากการนับแอลลีลก่อน`),
        ctx => { const s = see(ctx); return t(`Seen ${s.blue} / ${s.n}. ${P} = (2 × ${s.splash} + ${s.blue}) / ${2 * s.n}, then 2 × ${P} × (1 \u2212 ${P}).`,
          `ค่าจริง ${s.blue} / ${s.n} ส่วน ${P} = (2 × ${s.splash} + ${s.blue}) / ${2 * s.n} แล้วคิด 2 × ${P} × (1 \u2212 ${P})`); },
      ],
      explain: ctx => {
        const s = see(ctx), o = s.blue / s.n, v = shownPQ(s.p), e = v.het;
        const head = `${s.blue} / ${s.n} = ${f(o, 3)} and 2 × ${v.p} × ${v.q} = ${f(e, 3)}. `;
        const headTh = `${s.blue} / ${s.n} = ${f(o, 3)} และ 2 × ${v.p} × ${v.q} = ${f(e, 3)} `;
        return o < e - 0.02
          ? t(head + 'Too few blue birds: two different flocks were just put together and have not mated yet. This is the Wahlund effect.', headTh + 'ไก่เทาฟ้าน้อยกว่าคาด เพราะเอาสองฝูงที่ต่างกันมารวมกันและยังไม่ได้ผสมกัน เรียกว่าปรากฏการณ์วาห์ลุนด์ (Wahlund effect)')
          : t(head + 'Mixing two different flocks usually leaves too few heterozygotes (Wahlund effect). This time chance hid most of the gap.', headTh + 'การรวมสองฝูงที่ต่างกันมักทำให้เฮเทอโรไซโกตขาด (Wahlund effect) ครั้งนี้ความบังเอิญกลบช่องว่างไปเกือบหมด');
      },
    },
    {
      type: 'run', gens: 40, speed: 'jump',
      text: t('Keep the gate open for forty more generations.', 'เปิดรั้วต่ออีกสี่สิบรุ่น'),
      button: t('Run 40 generations', 'ผ่านไป 40 รุ่น'),
      after: ctx => t(`Now ${P} = ${f(see(ctx).p)}.`, `ตอนนี้ ${P} = ${f(see(ctx).p)}`),
    },
    {
      type: 'choice', id: 'stop', points: 1, shuffle: true,
      text: t("If the neighbor keeps sending birds and their flock does not change, where does your p stop?",
        'ถ้าไก่จากเพื่อนบ้านเข้ามาเรื่อย ๆ และฝูงเขาไม่เปลี่ยน p ของคุณจะหยุดที่ใด'),
      options: [t("At the neighbor's p, 0.90", 'ที่ p ของเพื่อนบ้าน คือ 0.90'), t('Halfway, at 0.50', 'ครึ่งทาง ที่ 0.50'), t('At 1.00', 'ที่ 1.00')],
      answer: 0,
      hints: [
        t(`When does mixing stop changing ${P}?`, `เมื่อไรการผสมฝูงจะไม่เปลี่ยน ${P} อีก`),
        t(`Solve ${P} = 0.9 × ${P} + 0.1 × 0.90.`, `แก้สมการ ${P} = 0.9 × ${P} + 0.1 × 0.90`),
      ],
      explain: t(`The change is ${M} × (0.90 \u2212 ${P}), zero only at 0.90. "Halfway" fits a single equal mixing, not a gate that stays open.`,
        `ค่าที่เปลี่ยนคือ ${M} × (0.90 \u2212 ${P}) เป็นศูนย์เมื่อ ${P} = 0.90 เท่านั้น คำตอบ "ครึ่งทาง" ใช้ได้กับการรวมฝูงเท่า ๆ กันครั้งเดียว ไม่ใช่รั้วที่เปิดตลอด`),
    },
  ],
  why: t('<p>Birds that move bring their alleles. Gene flow makes neighboring flocks more alike. A sudden mix also shows too few heterozygotes until the birds interbreed.</p>',
    '<p>ไก่ที่ย้ายเข้ามาพาแอลลีลมาด้วย การไหลของยีนทำให้ฝูงใกล้กันคล้ายกันมากขึ้น และฝูงที่เพิ่งรวมกันจะมีเฮเทอโรไซโกตน้อยจนกว่าจะผสมกัน</p>'),
  takeaway: t('Gene flow pulls p toward the source flock.', 'การไหลของยีนดึง p เข้าหาฝูงต้นทาง'),
};

/* 7. A new feather */

const mutantsSince = (ctx, from) => ctx.flock.history.slice(from + 1).reduce((s, h) => s + (h.hatch ? h.hatch.mutations : 0), 0);

const feather = {
  id: 'feather', core: false, minutes: 5,
  title: t('A new feather', 'ขนสีใหม่'),
  goal: t('See how mutation makes new alleles, and how slowly.', 'ดูว่าการกลายสร้างแอลลีลใหม่อย่างไร และช้าแค่ไหน'),
  steps: [
    {
      type: 'scene',
      text: t(`500 birds, all black. Nobody carries ${BL}. The only source left is mutation from ${WT} to ${BL}.`,
        `ไก่ 500 ตัว ดำทุกตัว ไม่มีตัวใดมี ${BL} ทางเดียวที่จะมีได้คือการกลายจาก ${WT} เป็น ${BL}`),
      do: async (ctx, api) => { await api.newFlock(flockOf([500, 0, 0], { u: 1e-5 })); await api.view('graph'); await api.formation('free'); },
    },
    {
      type: 'predict', id: 'firstblue',
      text: t('Suppose 1 allele copy in 100,000 mutates each generation. This rate is invented, and generous. Will you see a blue bird in 10 generations?',
        'สมมติว่าแอลลีล 1 ใน 100,000 ชุดกลายในแต่ละรุ่น อัตรานี้สมมติและสูงกว่าปกติ จะเห็นไก่เทาฟ้าใน 10 รุ่นไหม'),
      options: [t('Surely yes', 'เห็นแน่นอน'), t('Probably not', 'น่าจะไม่เห็น'), t('Half the birds will be blue', 'ครึ่งฝูงจะเป็นเทาฟ้า')],
      then: t('Estimate first.', 'ลองประมาณก่อน'),
    },
    {
      type: 'number', id: 'newcopies', points: 2,
      text: t(`New ${BL} copies expected per generation = 2<i>N</i><i>u</i>${Q}. Here <i>N</i> = 500, <i>u</i> = 0.00001 and ${Q} = 1. Find it.`,
        `จำนวน ${BL} ใหม่ที่คาดต่อรุ่น = 2<i>N</i><i>u</i>${Q} ในที่นี้ <i>N</i> = 500, <i>u</i> = 0.00001 และ ${Q} = 1 มีค่าเท่าไร`),
      answer: ctx => 2 * see(ctx).n * 1e-5, tol: 0.0005,
      hints: [
        t('500 birds carry 1000 allele copies. Each can mutate.', 'ไก่ 500 ตัวมีแอลลีล 1000 ชุด ทุกชุดกลายได้'),
        ctx => t(`2 × ${see(ctx).n} × 0.00001`, `2 × ${see(ctx).n} × 0.00001`),
      ],
      explain: t('1000 × 0.00001 = 0.01 per generation. On average one new copy in about 100 generations.', '1000 × 0.00001 = 0.01 ต่อรุ่น เฉลี่ยแล้วราว 100 รุ่นจึงได้ชุดใหม่หนึ่งชุด'),
    },
    {
      type: 'run', gens: 10, speed: 'quick',
      text: t('Run ten generations.', 'ผสมพันธุ์ต่ออีกสิบรุ่น'),
      button: t('Run 10 generations', 'ผ่านไป 10 รุ่น'),
      after: ctx => { const n = mutantsSince(ctx, 0), s = see(ctx); return n === 0
        ? t('No new mutation in ten generations. That is the usual result.', 'สิบรุ่นไม่มีการกลายใหม่เลย ซึ่งเป็นผลที่พบบ่อย')
        : t(`A rare event: ${n} new mutation(s). Birds with ${BL} now: ${s.blue + s.splash}.`, `เกิดเรื่องหายาก มีการกลายใหม่ ${n} ครั้ง ตอนนี้มีไก่ที่มี ${BL} ${s.blue + s.splash} ตัว`); },
    },
    {
      type: 'scene',
      text: t('For the show only, make mutation 100 times faster: 0.001. Now about 1 new copy is expected per generation.',
        'เพื่อให้เห็นภาพ จะเร่งการกลายขึ้น 100 เท่าเป็น 0.001 ตอนนี้คาดว่าได้ชุดใหม่ราว 1 ชุดต่อรุ่น'),
      do: async (ctx, api) => { await api.set({ u: 1e-3 }); ctx.vars.fast = ctx.flock.gen; },
    },
    {
      type: 'run', gens: 20, speed: 'quick',
      text: t('Run twenty generations. Look for blue birds.', 'ผสมพันธุ์ต่ออีกยี่สิบรุ่น มองหาไก่เทาฟ้า'),
      button: t('Run 20 generations', 'ผ่านไป 20 รุ่น'),
      after: ctx => {
        const n = mutantsSince(ctx, ctx.vars.fast ?? 0), s = see(ctx), left = s.blue + 2 * s.splash;
        return t(`New mutations: ${n}. ${BL} copies still in the flock: ${left}. Most new mutations leave no copies. A few leave several.`,
          `การกลายใหม่ ${n} ครั้ง แอลลีล ${BL} ที่ยังอยู่ ${left} ชุด การกลายใหม่ส่วนใหญ่ไม่เหลือสำเนาเลย ส่วนน้อยเหลือหลายชุด`);
      },
    },
    {
      type: 'number', id: 'takeover', points: 2,
      text: t('One new neutral copy appears among 500 birds. What is the chance that its descendants one day take over the whole flock?',
        'มีแอลลีลใหม่ที่เป็นกลางเกิดขึ้นหนึ่งชุดในไก่ 500 ตัว โอกาสที่ลูกหลานของมันจะยึดทั้งฝูงในที่สุดคือเท่าไร'),
      answer: ctx => 1 / (2 * see(ctx).n), tol: 0.0001, pct: true,
      hints: [
        t('A neutral allele is fixed with a chance equal to its frequency.', 'แอลลีลที่เป็นกลางถูกตรึงด้วยโอกาสเท่ากับความถี่ของมัน'),
        ctx => t(`Its frequency is 1 / (2 × ${see(ctx).n}).`, `ความถี่ของมันคือ 1 / (2 × ${see(ctx).n})`),
      ],
      explain: t('It is 1 of 1000 copies, so the chance is 1 / (2 × 500) = 0.001, or 0.1%. Almost every new neutral allele is lost.',
        'มันคือ 1 ชุดจาก 1000 ชุด โอกาสจึงเป็น 1 / (2 × 500) = 0.001 หรือ 0.1% แอลลีลใหม่ที่เป็นกลางเกือบทั้งหมดจะหายไป'),
    },
    {
      type: 'choice', id: 'role', points: 1, shuffle: true,
      text: t('Which sentence describes mutation best?', 'ข้อใดอธิบายการกลายได้ดีที่สุด'),
      options: [
        t('The source of new alleles, but a very weak force on p', 'เป็นแหล่งของแอลลีลใหม่ แต่เปลี่ยน p ได้อ่อนมาก'),
        t('The quickest way to change p', 'เป็นวิธีเปลี่ยน p ที่เร็วที่สุด'),
        t('It happens because the flock needs a new color', 'เกิดเพราะฝูงต้องการสีใหม่'),
      ],
      answer: 0,
      hints: [
        t('Think about how long the first new copy took.', 'นึกว่ากว่าจะได้ชุดใหม่ชุดแรกนานแค่ไหน'),
        t('Even at the speeded rate, one generation changes p by only about 0.001.', 'แม้เร่งอัตราแล้ว หนึ่งรุ่นก็เปลี่ยน p ได้เพียงราว 0.001'),
      ],
      explain: t('Mutation supplies variation. Selection, drift and gene flow usually move it much faster. Mutations do not appear because they are needed.',
        'การกลายเติมความหลากหลาย ส่วนการคัดเลือก ดริฟต์ และการไหลของยีนมักเปลี่ยนความถี่ได้เร็วกว่ามาก การกลายไม่ได้เกิดเพราะมีใครต้องการ'),
    },
  ],
  why: t('<p>Every allele began as a mutation. The rates in this mission are invented and large, so that you can see something happen in class.</p>',
    '<p>แอลลีลทุกแบบเริ่มจากการกลาย อัตราในภารกิจนี้สมมติให้สูง เพื่อให้เห็นผลได้ในคาบเรียน</p>'),
  takeaway: t('Mutation creates variation. It moves p very slowly.', 'การกลายสร้างความหลากหลาย แต่เปลี่ยน p ช้ามาก'),
};

/* 8. Birds of a feather */

const feathersame = {
  id: 'feathersame', core: true, minutes: 7,
  title: t('Birds of a feather', 'ขนสีเดียวอยู่ด้วยกัน'),
  goal: t('See how mating choices change genotypes but not p.', 'ดูว่าการเลือกคู่เปลี่ยนจีโนไทป์ โดยไม่เปลี่ยน p'),
  steps: [
    {
      type: 'scene',
      text: t('400 birds in Hardy-Weinberg proportions. Now every hen takes a rooster of her own color.', 'ไก่ 400 ตัวอยู่ในสัดส่วนฮาร์ดี-ไวน์เบิร์ก จากนี้แม่ไก่ทุกตัวเลือกพ่อไก่สีเดียวกับตัวเอง'),
      do: async (ctx, api) => { await api.newFlock(flockOf([100, 200, 100], { mating: 'colour', strength: 1 })); await api.view('mating'); await api.formation('rows'); },
    },
    {
      type: 'predict', id: 'hetshare',
      text: t('Half of the birds are blue now. What share of the chicks will be blue?', 'ตอนนี้ครึ่งฝูงเป็นเทาฟ้า ลูกไก่รุ่นต่อไปจะเป็นเทาฟ้าสัดส่วนเท่าไร'),
      options: [t('Still about a half', 'ยังราวครึ่งหนึ่ง'), t('About a quarter', 'ราวหนึ่งในสี่'), t('All of them', 'ทุกตัว')],
      then: t('Watch.', 'ดูกัน'),
    },
    {
      type: 'run', gens: 1, speed: 'full',
      text: t('Run one generation.', 'ให้ผ่านไปหนึ่งรุ่น'),
      button: t('Run 1 generation', 'ผ่านไป 1 รุ่น'),
      after: ctx => { const s = see(ctx); return t(`Chicks: ${s.black} black, ${s.blue} blue, ${s.splash} splash.`, `ลูกไก่ ดำ ${s.black} เทาฟ้า ${s.blue} สแปลช ${s.splash} ตัว`); },
    },
    {
      type: 'number', id: 'fcolour', points: 2, hide: ['F', 'chi2'],
      text: ctx => { const s = see(ctx); return t(
        `<i>F</i> = 1 \u2212 (blue share seen) / (2${P}${Q}). With ${s.black} black, ${s.blue} blue, ${s.splash} splash, find <i>F</i>. Two decimals.`,
        `<i>F</i> = 1 \u2212 (สัดส่วนเทาฟ้าจริง) / (2${P}${Q}) ฝูงนี้ดำ ${s.black} เทาฟ้า ${s.blue} สแปลช ${s.splash} หา <i>F</i> ตอบทศนิยมสองตำแหน่ง`); },
      answer: ctx => fOf(see(ctx)) ?? 0, tol: 0.015,
      hints: [
        t(`Find this flock's ${P} first, then the expected share of blue birds.`, `หา ${P} ของฝูงนี้ก่อน แล้วหาสัดส่วนเทาฟ้าที่คาด`),
        ctx => { const s = see(ctx), v = shownPQ(s.p); return t(`<i>F</i> = 1 \u2212 (${s.blue} / ${s.n}) / (2 × ${v.p} × ${v.q})`, `<i>F</i> = 1 \u2212 (${s.blue} / ${s.n}) / (2 × ${v.p} × ${v.q})`); },
      ],
      explain: ctx => {
        const s = see(ctx), o = f(s.blue / s.n, 3), e = f(shownPQ(s.p).het, 3), F = f(1 - Number(o) / Number(e));
        return t(`1 \u2212 ${o} / ${e} = ${F}. A positive <i>F</i> means fewer heterozygotes than random mating gives.`,
          `1 \u2212 ${o} / ${e} = ${F} ค่า <i>F</i> เป็นบวกแปลว่าเฮเทอโรไซโกตน้อยกว่าที่การผสมแบบสุ่มให้`);
      },
    },
    {
      type: 'choice', id: 'pkept', points: 1, shuffle: true,
      text: ctx => t(`${P} was 0.50 and is now ${f(see(ctx).p)}. What did same color mating change?`, `${P} เดิม 0.50 ตอนนี้ ${f(see(ctx).p)} การเลือกคู่สีเดียวกันเปลี่ยนอะไร`),
      options: [
        t('How alleles are paired in genotypes', 'การจับคู่ของแอลลีลในจีโนไทป์'),
        t('The allele frequencies themselves', 'ความถี่แอลลีลโดยตรง'),
        t('Blue birds stopped passing on alleles', 'ไก่เทาฟ้าหยุดส่งต่อแอลลีล'),
      ],
      answer: 0,
      hints: [
        t(`Compare the change in ${P} with the change in blue birds.`, `เทียบการเปลี่ยนของ ${P} กับการเปลี่ยนของไก่เทาฟ้า`),
        ctx => { const s = see(ctx); return t(`${P} moved by ${f(Math.abs(s.p - 0.5))}. Blue birds went from 200 to ${s.blue}.`, `${P} ขยับ ${f(Math.abs(s.p - 0.5))} แต่ไก่เทาฟ้าจาก 200 เหลือ ${s.blue}`); },
      ],
      explain: t(`Every bird still has a chance to breed, so alleles are only rearranged. Small moves in ${P} are chance. Blue parents gave all three colors.`,
        `ไก่ทุกตัวยังมีโอกาสได้ผสม แอลลีลแค่ถูกจัดคู่ใหม่ การขยับเล็กน้อยของ ${P} เกิดจากความบังเอิญ และพ่อแม่สีเทาฟ้าให้ลูกครบสามสี`),
    },
    {
      type: 'scene',
      text: t('A second farm keeps 200 birds in family pens: one rooster, one hen. Each brother then mates with his sister.',
        'ฟาร์มที่สองเลี้ยงไก่ 200 ตัวในคอกครอบครัว คอกละพ่อหนึ่งแม่หนึ่ง แล้วให้ลูกพี่น้องผสมกันเอง'),
      do: async (ctx, api) => { await api.newFlock(flockOf([50, 100, 50], { mating: 'family', roosters: 100 })); await api.view('graph'); await api.formation('pens'); },
    },
    {
      type: 'run', gens: 4, speed: 'quick', hide: ['F'],
      text: t('Run four generations. The pedigree records every parent, so <i>F</i> can count shared ancestors, whatever the color.', 'ผสมพันธุ์สี่รุ่น พันธุ์ประวัติจดพ่อแม่ทุกตัว ค่า <i>F</i> จึงคิดจากบรรพบุรุษร่วมได้ ไม่เกี่ยวกับสี'),
      button: t('Run 4 generations', 'ผ่านไป 4 รุ่น'),
      after: t('Four broods are in the pedigree. Work one value out yourself before you see them.', 'พันธุ์ประวัติมีลูกไก่สี่รุ่นแล้ว ลองคำนวณเองหนึ่งค่าก่อนดูตัวเลข'),
    },
    {
      type: 'number', id: 'fsib', points: 2, hide: ['F'],
      text: t('Two unrelated birds have a son and a daughter. These two mate. What is the inbreeding coefficient <i>F</i> of their chick?',
        'ไก่สองตัวที่ไม่เป็นญาติกันมีลูกตัวผู้และลูกตัวเมีย ลูกสองตัวนี้ผสมกัน ลูกที่เกิดมามีอัตราเลือดชิด <i>F</i> เท่าไร'),
      answer: () => 0.25, tol: 0.006, pct: true,
      hints: [
        t('Trace each path from one parent of the chick to the other, through a grandparent that they share.', 'ลากเส้นทางจากพ่อไปหาแม่ของลูกไก่ โดยผ่านปู่หรือย่าซึ่งเป็นบรรพบุรุษร่วม'),
        t('There are 2 shared grandparents, each path has 3 birds: 2 × (1/2)\u00b3.', 'มีปู่ย่าร่วมกัน 2 ตัว แต่ละเส้นทางมีไก่ 3 ตัว คิดเป็น 2 × (1/2)\u00b3'),
      ],
      explain: ctx => { const list = ctx.flock.history.slice(1).map(h => f(h.Fped, 3)).join(', '); return t(
        `2 × (1/2)\u00b3 = 0.25. Your pens, brood by brood: ${list}. Brother × sister mating keeps raising <i>F</i>.`,
        `2 × (1/2)\u00b3 = 0.25 ค่าของคอกคุณทีละรุ่นคือ ${list} การให้พี่น้องผสมกันต่อไปทำให้ <i>F</i> สูงขึ้นเรื่อย ๆ`); },
    },
    {
      type: 'choice', id: 'difference', points: 1, shuffle: true,
      text: t('How does inbreeding differ from choosing a mate of the same color?', 'การผสมเลือดชิดต่างจากการเลือกคู่สีเดียวกันอย่างไร'),
      options: [
        t('Inbreeding raises homozygosity in all genes', 'การผสมเลือดชิดเพิ่มฮอมอไซโกตในทุกยีน'),
        t('Only inbreeding changes p at every gene', 'มีแต่การผสมเลือดชิดที่เปลี่ยน p ของทุกยีน'),
        t('There is no difference', 'ไม่ต่างกัน'),
      ],
      answer: 0,
      hints: [
        t('What do relatives share?', 'ญาติกันมีอะไรร่วมกัน'),
        t('Relatives share alleles at every gene. Birds of one color need share only the color gene and genes linked to it.', 'ญาติมีแอลลีลร่วมกันได้ทุกยีน แต่ไก่สีเดียวกันอาจเหมือนกันแค่ยีนสีและยีนที่ลิงก์กัน'),
      ],
      explain: t('Color mating acts on the color gene and genes linked to it. Inbreeding acts on the whole genome. Neither one by itself changes p on average, though both shift genotypes.',
        'การเลือกคู่ตามสีมีผลกับยีนสีและยีนที่ลิงก์กัน ส่วนการผสมเลือดชิดมีผลทั้งจีโนม ทั้งสองแบบไม่เปลี่ยน p โดยเฉลี่ย แต่เปลี่ยนสัดส่วนจีโนไทป์'),
    },
    {
      type: 'info',
      text: t('Why breeders care: inbreeding lets two copies of a harmful recessive allele meet. Hatching, growth and laying can suffer. This is inbreeding depression.',
        'ทำไมผู้เลี้ยงต้องระวัง การผสมเลือดชิดทำให้ยีนด้อยที่ให้โทษมาเจอกันสองชุด การฟัก การเติบโต และการไข่อาจแย่ลง เรียกว่าความเสื่อมจากเลือดชิด'),
    },
  ],
  why: t('<p>Non-random mating changes how alleles are paired. It does not, by itself, change how common they are.</p>',
    '<p>การผสมที่ไม่สุ่มเปลี่ยนวิธีจับคู่แอลลีล แต่ตัวมันเองไม่เปลี่ยนความถี่ของแอลลีล</p>'),
  takeaway: t(`Genotypes change, ${P} stays. Inbreeding reaches all genes.`, `จีโนไทป์เปลี่ยน ${P} คงเดิม และเลือดชิดมีผลทุกยีน`),
};

/* 9. Too few roosters */

const neOf = (ctx, males, females) => ctx.stats.Ne(males, females);
// Exact founders: p = 0.5 in roosters and in hens. With 2 roosters this needs many blue birds,
// so that the engine makes both roosters blue.
const few2 = flockOf([15, 70, 15], { roosters: 2 });
const few50 = flockOf([26, 48, 26], { roosters: 50 });

const few = {
  id: 'few', core: true, minutes: 6,
  title: t('Too few roosters', 'พ่อไก่น้อยเกินไป'),
  goal: t('Work out the effective population size.', 'คำนวณขนาดประชากรประสิทธิผล'),
  steps: [
    {
      type: 'scene',
      text: t('A farm keeps 100 breeding birds: 2 roosters and 98 hens. Every chick has one of only two fathers.',
        'ฟาร์มมีไก่พ่อแม่พันธุ์ 100 ตัว เป็นพ่อไก่ 2 ตัว แม่ไก่ 98 ตัว ลูกไก่ทุกตัวมีพ่อได้แค่สองตัว'),
      do: async (ctx, api) => { await api.newFlock(drawnFlock(100, 2, 0.5)); await api.view('mating'); await api.formation('free'); },
    },
    {
      type: 'predict', id: 'actslike', hide: ['ne'],
      text: t('For genetic drift, this flock of 100 behaves like a flock of what size?', 'ในแง่การเปลี่ยนความถี่ยีนแบบสุ่ม ฝูง 100 ตัวนี้ทำตัวเหมือนฝูงขนาดเท่าไร'),
      options: [t('100 birds', '100 ตัว'), t('About 50 birds', 'ราว 50 ตัว'), t('Fewer than 10 birds', 'ไม่ถึง 10 ตัว')],
      then: t('Calculate it.', 'ลองคำนวณ'),
    },
    {
      type: 'number', id: 'ne', points: 2, hide: ['ne'],
      text: t(`Effective size ${NE} = 4 × males × females / (males + females). Find ${NE} here. Two decimals.`,
        `ขนาดประชากรประสิทธิผล ${NE} = 4 × ตัวผู้ × ตัวเมีย / (ตัวผู้ + ตัวเมีย) หา ${NE} ของฝูงนี้ ตอบทศนิยมสองตำแหน่ง`),
      answer: ctx => neOf(ctx, 2, 98), tol: 0.07,
      hints: [
        t('Count the two sexes separately, then put them in the formula.', 'นับแยกเพศ แล้วแทนค่าในสูตร'),
        t('4 × 2 × 98 / (2 + 98)', '4 × 2 × 98 / (2 + 98)'),
      ],
      explain: ctx => t(`784 / 100 = ${f(neOf(ctx, 2, 98))}. Half of all alleles pass through just 2 roosters.`,
        `784 / 100 = ${f(neOf(ctx, 2, 98))} แอลลีลครึ่งหนึ่งของรุ่นลูกต้องผ่านพ่อไก่เพียง 2 ตัว`),
    },
    {
      type: 'number', id: 'df', points: 2, hide: ['ne'],
      text: t(`Inbreeding rises each generation by about ${DF} = 1 / (2${NE}). Find it as a percent, one decimal.`,
        `อัตราเลือดชิดเพิ่มขึ้นรุ่นละประมาณ ${DF} = 1 / (2${NE}) ตอบเป็นร้อยละ ทศนิยมหนึ่งตำแหน่ง`),
      answer: ctx => 1 / (2 * neOf(ctx, 2, 98)), tol: 0.0011, pct: true,
      hints: [
        t(`Use your ${NE}. A percent is the fraction times 100.`, `ใช้ ${NE} ที่หาได้ ร้อยละคือเศษส่วนคูณ 100`),
        ctx => t(`1 / (2 × ${f(neOf(ctx, 2, 98))})`, `1 / (2 × ${f(neOf(ctx, 2, 98))})`),
      ],
      explain: ctx => { const d = 100 / (2 * neOf(ctx, 2, 98)); return t(
        `1 / (2 × ${f(neOf(ctx, 2, 98))}) = ${f(d, 1)}% per generation. With 50 and 50, ${NE} = 100 and ${DF} is 0.5%.`,
        `1 / (2 × ${f(neOf(ctx, 2, 98))}) = ${f(d, 1)}% ต่อรุ่น ถ้าใช้ตัวผู้ 50 ตัวเมีย 50 จะได้ ${NE} = 100 และ ${DF} เพียง 0.5%`); },
    },
    {
      type: 'replicates', flocks: 10, gens: 30, params: few2,
      text: t('Ten farms with 2 roosters and 98 hens, each starting at p = 0.5, for 30 generations.', 'ฟาร์มสิบแห่งที่มีพ่อไก่ 2 แม่ไก่ 98 ทุกแห่งเริ่มที่ p = 0.5 ติดตาม 30 รุ่น'),
      button: t('Run 2 rooster farms', 'ทดลองฟาร์มพ่อไก่ 2 ตัว'),
      after: t('Notice how widely the lines spread.', 'สังเกตว่าเส้นกระจายกว้างแค่ไหน'),
    },
    {
      type: 'replicates', flocks: 10, gens: 30, params: few50,
      text: t('The same 100 birds, now 50 roosters and 50 hens.', 'ไก่ 100 ตัวเท่าเดิม แต่เป็นพ่อ 50 แม่ 50'),
      button: t('Run equal sex farms', 'ทดลองฟาร์มเพศเท่ากัน'),
      after: t('These lines usually stay much closer to the start.', 'เส้นชุดนี้มักอยู่ใกล้จุดเริ่มต้นมากกว่า'),
    },
    {
      type: 'set', id: 'fewest', points: 2, controls: ['roosters'], hide: ['ne'],
      text: t(`You have room for 100 birds. Set the fewest roosters that still give ${NE} of 50 or more.`,
        `คุณเลี้ยงได้ 100 ตัว ตั้งจำนวนพ่อไก่ให้น้อยที่สุดที่ยังได้ ${NE} ตั้งแต่ 50 ขึ้นไป`),
      check: ctx => {
        const { N, roosters } = ctx.flock.params;
        return N === 100 && neOf(ctx, roosters, N - roosters) >= 50 && neOf(ctx, roosters - 1, N - roosters + 1) < 50;
      },
      hints: [
        t(`Try a number, work out ${NE}, then move up or down.`, `ลองเลือกตัวเลข คำนวณ ${NE} แล้วปรับขึ้นหรือลง`),
        ctx => { const r = ctx.flock.params.roosters; return t(`You set ${r}: ${NE} = 4 × ${r} × ${100 - r} / 100 = ${f(neOf(ctx, r, 100 - r))}.`, `คุณตั้ง ${r} ตัว ${NE} = 4 × ${r} × ${100 - r} / 100 = ${f(neOf(ctx, r, 100 - r))}`); },
      ],
      explain: ctx => t(`15 roosters give ${NE} = ${f(neOf(ctx, 15, 85))}. With 14 it is ${f(neOf(ctx, 14, 86))}, below 50.`,
        `พ่อไก่ 15 ตัว ได้ ${NE} = ${f(neOf(ctx, 15, 85))} ถ้า 14 ตัว ได้ ${f(neOf(ctx, 14, 86))} ซึ่งต่ำกว่า 50`),
    },
    {
      type: 'info',
      text: t(`Why 50? FAO guidance for conserving breeds at risk: keep the rise in inbreeding at 1 percent per generation or less. That matches an effective size of at least 50. Treat 50 as a first goal, not as a safe size forever.`,
        `ทำไมต้อง 50 แนวทางของ FAO สำหรับอนุรักษ์พันธุ์ที่เสี่ยงสูญหาย คือให้เลือดชิดเพิ่มไม่เกินร้อยละ 1 ต่อรุ่น ตรงกับขนาดประชากรประสิทธิผลอย่างน้อย 50 ให้ถือ 50 เป็นเป้าแรก ไม่ใช่ขนาดที่ปลอดภัยตลอดไป`),
    },
  ],
  why: t('<p>The rarer sex limits the effective size. Adding hens helps very little. Adding roosters helps a lot.</p>',
    '<p>เพศที่มีน้อยเป็นตัวจำกัดขนาดประชากรประสิทธิผล เพิ่มแม่ไก่ช่วยได้น้อยมาก เพิ่มพ่อไก่ช่วยได้มาก</p>'),
  takeaway: t(`${NE} = 4 × males × females / (males + females).`, `${NE} = 4 × ตัวผู้ × ตัวเมีย / (ตัวผู้ + ตัวเมีย)`),
};

/* 10. Flock detective */

export const CAUSES = ['balance', 'drift', 'selection', 'migration', 'colour'];
const CAUSE_NAMES = [
  t('In balance: none of these forces', 'อยู่ในสมดุล ไม่มีสาเหตุใดข้างล่างนี้'),
  t('Small flock: genetic drift', 'ฝูงเล็ก เกิดดริฟต์'),
  t('Selection', 'การคัดเลือก'),
  t('Birds coming in: migration', 'มีไก่จากที่อื่นเข้ามา'),
  t('Mating with the same color', 'เลือกคู่สีเดียวกัน'),
];

// One case. Every parameter that varies comes from r() in [0, 1), so that cases differ between students.
export function makeCase(cause, r) {
  const mirror = r() < 0.5;                         // which allele gains
  if (cause === 'balance') {
    const p = 0.35 + 0.3 * r();
    return { cause, gens: 8, params: flockOf(hwFounders(p, 400)),
      diary: t('400 birds in one big yard. Every bird wears a ring from this farm.', 'ไก่ 400 ตัวอยู่ลานใหญ่เดียวกัน ทุกตัวสวมห่วงขาของฟาร์มนี้') };
  }
  if (cause === 'drift') {
    return { cause, gens: 8, params: flockOf([3, 6, 3]),
      diary: t('A backyard flock of 12 birds. Every bird wears a ring from this farm.', 'ไก่หลังบ้าน 12 ตัว ทุกตัวสวมห่วงขาของฟาร์มนี้') };
  }
  if (cause === 'selection') {
    const p = mirror ? 0.3 : 0.7;
    return { cause, gens: 4, params: flockOf(hwFounders(p, 400), { w: mirror ? [0.4, 0.8, 1] : [1, 0.8, 0.4] }),
      diary: t('400 adult birds. Many more chicks hatch than grow up. Every bird wears a ring from this farm.', 'ไก่โต 400 ตัว ลูกไก่ฟักมากกว่าตัวที่โตได้มาก ทุกตัวสวมห่วงขาของฟาร์มนี้') };
  }
  if (cause === 'migration') {
    const p = mirror ? 0.9 : 0.1;
    return { cause, gens: 16, params: flockOf(hwFounders(p, 400), { m: 0.15, pm: mirror ? 0.4 : 0.6 }),
      diary: t('400 birds near the village road. About one bird in seven has no ring from this farm.', 'ไก่ 400 ตัวใกล้ถนนในหมู่บ้าน ราวหนึ่งในเจ็ดตัวไม่มีห่วงขาของฟาร์มนี้') };
  }
  return { cause: 'colour', gens: 4, params: flockOf([100, 200, 100], { mating: 'colour', strength: 1 }),
    diary: t('400 birds in one big yard. They rest in small groups. Every bird wears a ring from this farm.', 'ไก่ 400 ตัวในลานใหญ่ ชอบพักกันเป็นกลุ่มเล็ก ๆ ทุกตัวสวมห่วงขาของฟาร์มนี้') };
}

// Three different causes in random order. rng: a function giving numbers in [0, 1).
export function makeCases(rng) {
  const pool = CAUSES.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3).map(c => makeCase(c, rng));
}
const cases = ctx => ctx.vars.cases || (ctx.vars.cases = makeCases(() => rand(ctx)));

// Whether the farm on screen shows its cause clearly. If not, the setup is redrawn.
export function caseReadable(c, flock) {
  const h = flock.history, end = h[h.length - 1], start = h[0];
  const x = chiOf(end.counts);
  if (c.cause === 'balance') return x != null && x < 2.7 && Math.abs(end.p - start.p) < 0.06;
  if (c.cause === 'drift') return Math.abs(end.p - start.p) >= 0.12 && end.p > 0 && end.p < 1;
  if (c.cause === 'selection') return !!end.hatch && Math.abs(end.p - end.hatch.p) >= 0.04 && Math.abs(end.p - start.p) >= 0.2;
  if (c.cause === 'migration') return Math.abs(end.p - start.p) >= 0.3;
  return x != null && end.F >= 0.6 && Math.abs(end.p - start.p) < 0.08;
}

async function openCase(ctx, api, i) {
  const c = cases(ctx)[i];
  await api.clearReplicates();
  await api.newFlock(c.params);
  // Redraw: try the history on a copy (same random stream). If the evidence would be unreadable,
  // move the flock's random stream on and try again.
  for (let tries = 0; tries < 40; tries++) {
    const trial = ctx.flock.clone();
    for (let g = 0; g < c.gens; g++) trial.step();
    if (caseReadable(c, trial)) break;
    ctx.flock.rng();
  }
  await api.step(c.gens, 'jump');
  await api.view('graph');
  await api.formation('rows');
}

function evidence(ctx, cause) {
  const s = see(ctx), h = last(ctx), p0 = ctx.flock.history[0].p, x = chiOf(s.c);
  const fv = fOf(s), v = shownPQ(s.p);
  if (cause === 'balance') return t(
    `${P} stayed near its start (${f(p0)}, now ${f(s.p)}), ${CHI} = ${chiF(x ?? 0)}, and the flock is large. Nothing points to a force. This does not prove that there is none.`,
    `${P} อยู่ใกล้ค่าเริ่มต้น (${f(p0)} ตอนนี้ ${f(s.p)}) ${CHI} = ${chiF(x ?? 0)} และฝูงใหญ่ ไม่มีหลักฐานของปัจจัยใด แต่ไม่ได้พิสูจน์ว่าไม่มี`);
  if (cause === 'drift') return t(
    `Only ${s.n} birds. ${P} went from ${f(p0)} to ${f(s.p)}. The reruns go different ways, which is the mark of drift.`,
    `มีไก่แค่ ${s.n} ตัว ${P} เปลี่ยนจาก ${f(p0)} เป็น ${f(s.p)} เมื่อทดลองซ้ำแต่ละครั้งไปคนละทาง นี่คือลักษณะของดริฟต์`);
  if (cause === 'selection') {
    const hp = h.hatch ? h.hatch.p : s.p;
    return t(`Last hatch had ${P} = ${f(hp)}, the adults ${f(s.p)}. The flock moved from ${f(p0)}, and reruns go the same way. Some genotypes survive better.`,
      `ลูกไก่รุ่นล่าสุดมี ${P} = ${f(hp)} แต่ไก่โตมี ${f(s.p)} ฝูงเปลี่ยนจาก ${f(p0)} และทดลองซ้ำไปทางเดียวกัน แปลว่าบางจีโนไทป์รอดมากกว่า`);
  }
  if (cause === 'migration') {
    const up = s.p > p0;
    return t(
      `On this farm ${P} went from ${f(p0)} to ${f(s.p)}. It ${up ? 'rose' : 'fell'} in every rerun, and the change slowed. The birds without rings show where the new alleles came from.`,
      `ฟาร์มนี้ ${P} เปลี่ยนจาก ${f(p0)} เป็น ${f(s.p)} ทุกการทดลองซ้ำ${up ? 'เพิ่มขึ้น' : 'ลดลง'}เหมือนกัน แล้วเปลี่ยนช้าลง ไก่ที่ไม่มีห่วงขาบอกว่าแอลลีลใหม่มาจากไหน`);
  }
  return t(`${P} barely moved (${f(p0)}, now ${f(s.p)}) but only ${s.blue} of ${s.n} are blue and <i>F</i> = ${f(fv ?? 0)}. Alleles are paired with their own kind.`,
    `${P} แทบไม่เปลี่ยน (${f(p0)} ตอนนี้ ${f(s.p)}) แต่มีเทาฟ้าแค่ ${s.blue} จาก ${s.n} ตัว และ <i>F</i> = ${f(fv ?? 0)} แอลลีลจับคู่กับพวกเดียวกัน`);
}

function caseSteps(i) {
  const n = i + 1;
  return [
    {
      type: 'scene',
      text: ctx => { const d = cases(ctx)[i].diary; return t(`Farm ${n}. Diary: ${d.en}`, `ฟาร์มที่ ${n} บันทึกฟาร์ม ${d.th}`); },
      do: (ctx, api) => openCase(ctx, api, i),
    },
    {
      type: 'scene',
      text: t('Run it again: six new flocks with the same conditions appear as faint lines. Compare them with your farm.',
        'ทดลองซ้ำ ไก่หกฝูงใหม่ในสภาพเดียวกันจะขึ้นเป็นเส้นจาง เทียบกับฟาร์มของคุณ'),
      do: async (ctx, api) => { const c = cases(ctx)[i]; await api.clearReplicates(); await api.view('graph'); await api.replicates(c.params, 6, c.gens); },
      next: t('Name the cause', 'บอกสาเหตุ'),
    },
    {
      type: 'choice', id: `case${n}`, points: 1,
      text: t('What is going on at this farm? Check the graph, chicks against adults, the number of birds and the test. The test needs expected counts of 5 or more.',
        'ฟาร์มนี้เกิดอะไรขึ้น ดูกราฟ ลูกไก่เทียบกับไก่โต จำนวนไก่ และผลทดสอบ ซึ่งใช้ได้เมื่อจำนวนคาดหวังทุกช่องตั้งแต่ 5 ขึ้นไป'),
      options: CAUSE_NAMES,
      answer: ctx => CAUSES.indexOf(cases(ctx)[i].cause),
      hints: [
        t(`Ask three things. Does ${P} move? Do reruns agree? Are blue birds as common as 2${P}${Q}?`, `ถามตัวเองสามข้อ ${P} เปลี่ยนไหม ทดลองซ้ำได้เหมือนกันไหม ไก่เทาฟ้ามีเท่า 2${P}${Q} ไหม`),
        ctx => { const s = see(ctx), h = last(ctx), v = shownPQ(s.p); return t(
          `${s.n} birds, ${P} from ${f(ctx.flock.history[0].p)} to ${v.p}, last hatch ${f(h.hatch ? h.hatch.p : s.p)}, blue share ${f(s.blue / s.n, 3)} against 2${P}${Q} = ${f(v.het, 3)}.`,
          `ไก่ ${s.n} ตัว ${P} จาก ${f(ctx.flock.history[0].p)} เป็น ${v.p} ลูกไก่รุ่นล่าสุด ${f(h.hatch ? h.hatch.p : s.p)} สัดส่วนเทาฟ้า ${f(s.blue / s.n, 3)} เทียบ 2${P}${Q} = ${f(v.het, 3)}`); },
      ],
      explain: ctx => evidence(ctx, cases(ctx)[i].cause),
    },
  ];
}

const detective = {
  id: 'detective', core: false, minutes: 7,
  title: t('Flock detective', 'นักสืบฝูงไก่'),
  goal: t('Name the cause from the evidence.', 'บอกสาเหตุของการเปลี่ยนแปลงจากหลักฐาน'),
  steps: [
    {
      type: 'scene',
      text: t('Three farms, three cases. Each has one story. Read the diary, then use the graph, the test and the counts.',
        'มีสามฟาร์ม สามคดี แต่ละฟาร์มมีสาเหตุเดียว อ่านบันทึกฟาร์ม แล้วใช้กราฟ ผลทดสอบ และจำนวนไก่'),
      do: ctx => { cases(ctx); },
    },
    ...caseSteps(0), ...caseSteps(1), ...caseSteps(2),
  ],
  why: t('<p>One census rarely tells the whole story. Change over time, reruns, and chicks against adults help to separate the causes. Real farms can have several at once.</p>',
    '<p>ข้อมูลครั้งเดียวมักบอกได้ไม่ครบ การเปลี่ยนตามเวลา การทดลองซ้ำ และการเทียบลูกไก่กับไก่โต ช่วยแยกสาเหตุได้ ฟาร์มจริงอาจมีหลายสาเหตุพร้อมกัน</p>'),
  takeaway: t('Use several kinds of evidence before you name a cause.', 'ใช้หลักฐานหลายอย่างก่อนสรุปสาเหตุ'),
};

export const missions = [count, balance, flood, hawk, blue, rooster, feather, feathersame, few, detective];
