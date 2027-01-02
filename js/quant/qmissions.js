// Part 2: quantitative traits. Five missions in the same format as js/missions.js (the runner shows them).
// The flock is Leung Hang Khao (ไก่เหลืองหางขาว) chickens. Trait numbers are teaching numbers (see about).
// Every answer is worked out from ctx when its step is reached, from the numbers shown on the card (rounded as shown).
// Thai terms follow the glossary of the Class 14 slides (710 114).

const t = (en, th) => ({ en, th });
const f = (x, d = 0) => (x == null || !Number.isFinite(x)) ? '?' : x.toFixed(d).replace('-', '\u2212');
const H2 = 'h<sup>2</sup>';
const rand = ctx => ctx.rng();
const pick = (ctx, list) => list[Math.floor(rand(ctx) * list.length)];
const r0 = x => Math.round(x);                      // what the card shows for grams

const last = ctx => ctx.flock.history[ctx.flock.history.length - 1];
const prev = ctx => ctx.flock.history[ctx.flock.history.length - 2];
// S from the card's rounded numbers: (roosters kept + hens kept) / 2 - flock mean
const shownS = e => (r0(e.meanKeptM) + r0(e.meanKeptF)) / 2 - r0(e.meanP);

/* 1. Many genes, one curve */
const qgenes = {
  id: 'qgenes', kind: 'quant', core: false, minutes: 5,
  title: t('Many genes, one curve', 'ยีนหลายคู่รวมเป็นกราฟระฆังคว่ำเส้นเดียว'),
  goal: t('See why body weight makes a smooth bell curve, not a few clear classes.', 'ดูว่าทำไมน้ำหนักตัวจึงเป็นกราฟรูประฆังคว่ำที่เรียบ ไม่แบ่งเป็นไม่กี่กลุ่มชัดเจน'),
  steps: [
    {
      type: 'scene', id: 'one',
      text: t(`<p>Plumage color in Part 1 fell into three clear classes. Body weight does not. To see why, imagine first that weight at 12 weeks were set by <b>one gene</b>. Each copy of the "heavy" allele adds 75 g, and feed and weather have no effect.</p><p>The birds line up by weight: light on the left, heavy on the right. It is a histogram made of chickens.</p>`,
        `<p>สีขนในภาค 1 แบ่งเป็นสามกลุ่มชัดเจน แต่น้ำหนักตัวไม่เป็นแบบนั้น ลองสมมติก่อนว่าน้ำหนักเมื่ออายุ 12 สัปดาห์ถูกควบคุมด้วย<b>ยีนเพียงคู่เดียว</b> แอลลีล "หนัก" แต่ละชุดเพิ่มน้ำหนัก 75 กรัม และอาหารกับอากาศไม่มีผลเลย</p><p>ไก่ยืนเรียงตามน้ำหนัก ตัวเบาอยู่ซ้าย ตัวหนักอยู่ขวา เป็นฮิสโทแกรมที่ทำจากไก่</p>`),
      async do(ctx, api) { await api.newFlock({ loci: 1, demoSpan: 75, N: 40 }); api.view('dist'); await api.formation('line'); },
    },
    {
      type: 'number', id: 'classes1', points: 2,
      text: t('<p>How many weight classes can there be with one gene?</p>', '<p>ถ้ามียีนคู่เดียว น้ำหนักแบ่งได้กี่กลุ่ม</p>'),
      answer: () => 3, tol: 0,
      hints: [t('A bird has 0, 1 or 2 copies of the heavy allele.', 'ไก่มีแอลลีลหนัก 0, 1 หรือ 2 ชุด')],
      explain: t('<p>Three classes: 0, 1 or 2 heavy copies (Class 3, additive alleles).</p>', '<p>สามกลุ่ม คือมีแอลลีลหนัก 0, 1 หรือ 2 ชุด (ครั้งที่ 3 แอลลีลที่มีผลแบบบวก)</p>'),
    },
    {
      type: 'scene', id: 'two',
      text: t('<p>Now <b>two genes</b>, each with half the effect (37.5 g per heavy copy). The total spread is the same.</p>', '<p>ตอนนี้เป็น<b>ยีนสองคู่</b> แต่ละคู่มีผลครึ่งหนึ่ง (แอลลีลหนักชุดละ 37.5 กรัม) ช่วงน้ำหนักทั้งหมดเท่าเดิม</p>'),
      async do(ctx, api) { await api.newFlock({ loci: 2, demoSpan: 75, N: 40 }); },
    },
    {
      type: 'number', id: 'classes2', points: 2,
      text: t('<p>How many weight classes are possible with two genes? (A class may be empty in a flock of 40.)</p>', '<p>ถ้ามียีนสองคู่ น้ำหนักแบ่งได้กี่กลุ่ม (ในฝูง 40 ตัว บางกลุ่มอาจไม่มีไก่เลย)</p>'),
      answer: () => 5, tol: 0,
      hints: [t('Count the heavy copies a bird can have in total: from 0 up to 4.', 'นับจำนวนแอลลีลหนักทั้งหมดที่ไก่หนึ่งตัวมีได้ ตั้งแต่ 0 ถึง 4')],
      explain: t('<p>Five: 0, 1, 2, 3 or 4 heavy copies. The middle classes are the most common, because there are more ways to get them.</p>', '<p>ห้ากลุ่ม คือแอลลีลหนัก 0, 1, 2, 3 หรือ 4 ชุด กลุ่มกลางพบบ่อยที่สุด เพราะเกิดได้หลายแบบ</p>'),
    },
    {
      type: 'predict', id: 'many',
      text: t('<p>Real body weight depends on many genes with small effects, plus feed, heat and chance. What will the line look like with 100 genes and the environment added?</p>', '<p>น้ำหนักตัวจริงขึ้นกับยีนหลายคู่ที่แต่ละคู่มีผลเล็กน้อย ร่วมกับอาหาร ความร้อน และความบังเอิญ ถ้ามียีน 100 คู่และมีผลของสิ่งแวดล้อมด้วย แถวไก่จะเป็นแบบไหน</p>'),
      options: [
        t('201 separate classes with gaps between them', '201 กลุ่มแยกกัน มีช่องว่างระหว่างกลุ่ม'),
        t('A smooth bell curve, with most birds near the middle', 'กราฟรูประฆังคว่ำที่เรียบ ไก่ส่วนใหญ่อยู่ใกล้ค่ากลาง'),
        t('Two groups, light and heavy', 'สองกลุ่ม เบากับหนัก'),
        t('All birds about the same weight', 'ไก่ทุกตัวหนักพอ ๆ กัน'),
      ],
    },
    {
      type: 'scene', id: 'real',
      text: t(`<p>Here is a flock with 100 genes and the environment. Weight = genes + environment: <b>P = G + E</b>. The classes melt into one smooth curve, the normal distribution.</p><p>Tap a bird to see its weight. Heavier birds are drawn bigger.</p>`,
        `<p>นี่คือฝูงที่มียีน 100 คู่และมีผลของสิ่งแวดล้อม น้ำหนัก = พันธุกรรม + สิ่งแวดล้อม <b>P = G + E</b> กลุ่มต่าง ๆ กลืนกันเป็นเส้นโค้งเรียบเส้นเดียว คือการแจกแจงปกติ</p><p>แตะที่ไก่เพื่อดูน้ำหนัก ไก่ที่หนักกว่าจะดูตัวใหญ่กว่า</p>`),
      async do(ctx, api) { await api.newFlock({}); },
    },
    {
      type: 'choice', id: 'why', points: 1, shuffle: true,
      text: t('<p>Why did the clear classes disappear?</p>', '<p>ทำไมกลุ่มที่ชัดเจนจึงหายไป</p>'),
      options: [
        t('Many genes with small effects make many close classes, and the environment blurs them together', 'ยีนหลายคู่ที่มีผลเล็กน้อยทำให้เกิดหลายกลุ่มที่ใกล้กันมาก และสิ่งแวดล้อมทำให้กลุ่มกลืนกัน'),
        t('Genes stop working when there are many of them', 'ยีนหยุดทำงานเมื่อมีหลายคู่'),
        t('All the differences now come from the environment', 'ความแตกต่างทั้งหมดมาจากสิ่งแวดล้อม'),
        t('The birds belong to different breeds', 'ไก่เป็นคนละพันธุ์กัน'),
      ],
      answer: () => 0,
      explain: t('<p>Genes still make part of the differences. You will measure how much in the next mission.</p>', '<p>ยีนยังเป็นสาเหตุส่วนหนึ่งของความแตกต่าง ภารกิจถัดไปจะวัดว่ามากเท่าไร</p>'),
    },
    {
      type: 'choice', id: 'feed', points: 1, shuffle: true,
      text: t('<p>A hen is heavy partly because she had the best feed as a chick. What does she pass to her chicks?</p>', '<p>แม่ไก่ตัวหนึ่งหนักส่วนหนึ่งเพราะได้อาหารดีที่สุดตอนเป็นลูกไก่ แม่ไก่ตัวนี้ถ่ายทอดอะไรให้ลูก</p>'),
      options: [
        t('Only her genes. Her good feed is not inherited.', 'ยีนเท่านั้น อาหารดีที่แม่ได้รับไม่ถ่ายทอด'),
        t('Her genes and the extra weight from the feed', 'ยีนและน้ำหนักที่เพิ่มจากอาหาร'),
        t('Only the extra weight from the feed', 'เฉพาะน้ำหนักที่เพิ่มจากอาหาร'),
        t('Nothing, because weight is not inherited', 'ไม่ถ่ายทอดอะไร เพราะน้ำหนักไม่ถ่ายทอดทางพันธุกรรม'),
      ],
      answer: () => 0,
      explain: t('<p>Only genes are passed on. A real hen can also affect her chicks through the egg she lays (a small maternal effect), but this game leaves that out.</p>', '<p>ถ่ายทอดได้เฉพาะยีน แม่ไก่จริงอาจมีผลต่อลูกผ่านไข่ที่วางได้บ้าง (อิทธิพลของแม่ซึ่งมีเล็กน้อย) แต่เกมนี้ไม่รวมผลนี้</p>'),
    },
  ],
  why: t(`<p>Body weight, milk yield, egg number and growth rate are <b>quantitative traits</b>: they are measured on a scale and controlled by many genes, each with a small effect, together with the environment (Falconer and Mackay 1996).</p><p>With <i>n</i> genes of equal, additive effect there are 2<i>n</i> + 1 classes, in binomial proportions. Add the environment and the classes merge into a normal curve.</p>`,
    `<p>น้ำหนักตัว ผลผลิตน้ำนม จำนวนไข่ และอัตราการเจริญเติบโต เป็น<b>ลักษณะปริมาณ</b> วัดเป็นตัวเลข และถูกควบคุมด้วยยีนหลายคู่ที่แต่ละคู่มีผลเล็กน้อย ร่วมกับสิ่งแวดล้อม (Falconer และ Mackay 1996)</p><p>ถ้ามียีน <i>n</i> คู่ที่มีผลเท่ากันแบบบวก จะได้ 2<i>n</i> + 1 กลุ่มตามสัดส่วนทวินาม เมื่อรวมผลของสิ่งแวดล้อม กลุ่มจะกลืนกันเป็นเส้นโค้งปกติ</p>`),
  takeaway: t('Many genes plus the environment give a smooth range of values: P = G + E. Only G is passed on.', 'ยีนหลายคู่ร่วมกับสิ่งแวดล้อมทำให้ค่าของลักษณะต่อเนื่อง P = G + E และถ่ายทอดได้เฉพาะ G'),
};

/* 2. Heritability */
const qh2 = {
  id: 'qh2', kind: 'quant', core: false, minutes: 7,
  title: t('Do chicks look like their parents?', 'ลูกไก่เหมือนพ่อแม่แค่ไหน'),
  goal: t('Measure heritability, the share of differences that parents pass on.', 'วัดอัตราพันธุกรรม คือสัดส่วนของความแตกต่างที่พ่อแม่ถ่ายทอดให้ลูกได้'),
  steps: [
    {
      type: 'scene', id: 'start',
      text: ctx => {
        const h2 = ctx.vars.h2 ??= pick(ctx, [0.3, 0.35, 0.4, 0.45]);
        return t(`<p>A new flock of 120 birds. Records of this line give the variance of body weight as <b>V<sub>P</sub> = ${f(32400)} g<sup>2</sup></b> (an SD of 180 g). Of this, the part from genes that parents pass on, the additive genetic variance, is <b>V<sub>A</sub> = ${f(h2 * 32400)} g<sup>2</sup></b>.</p>`,
          `<p>ฝูงใหม่ 120 ตัว บันทึกของสายพันธุ์นี้ให้ความแปรปรวนของน้ำหนักตัว <b>V<sub>P</sub> = ${f(32400)} กรัม<sup>2</sup></b> (ส่วนเบี่ยงเบนมาตรฐาน 180 กรัม) ในจำนวนนี้ ส่วนที่มาจากยีนที่พ่อแม่ถ่ายทอดให้ลูกได้ คือความแปรปรวนทางพันธุกรรมแบบบวก <b>V<sub>A</sub> = ${f(h2 * 32400)} กรัม<sup>2</sup></b></p>`);
      },
      async do(ctx, api) { await api.newFlock({ h2: ctx.vars.h2, N: 120, keepM: 60, keepF: 60 }); api.view('dist'); await api.formation('line'); },
    },
    {
      type: 'number', id: 'h2', points: 2, hide: ['h2'],
      text: t(`<p>Heritability is ${H2} = V<sub>A</sub> ÷ V<sub>P</sub>. Work it out.</p>`, `<p>อัตราพันธุกรรม ${H2} = V<sub>A</sub> ÷ V<sub>P</sub> คำนวณค่านี้</p>`),
      answer: ctx => ctx.vars.h2, tol: 0.006,
      hints: [t('Divide the second number by the first.', 'หารตัวเลขที่สองด้วยตัวเลขแรก')],
      explain: ctx => t(`<p>${H2} = ${f(ctx.vars.h2, 2)}. About ${f(ctx.vars.h2 * 100)} % of the weight differences in this flock come from genes that are passed on.</p>`,
        `<p>${H2} = ${f(ctx.vars.h2, 2)} ความแตกต่างของน้ำหนักในฝูงนี้ประมาณ ${f(ctx.vars.h2 * 100)}% มาจากยีนที่ถ่ายทอดได้</p>`),
    },
    {
      type: 'run', id: 'hatch1', method: 'random', button: t('Hatch chicks from random parents', 'ฟักลูกจากพ่อแม่ที่สุ่มมา'),
      text: t('<p>Now check it with chicks. Every bird is a parent, paired at random, with no selection. Hatch the chicks and weigh them at 12 weeks.</p>', '<p>ทีนี้ลองตรวจสอบด้วยลูกไก่ ไก่ทุกตัวได้เป็นพ่อแม่พันธุ์ จับคู่แบบสุ่มโดยไม่คัดเลือก ฟักลูกแล้วชั่งน้ำหนักเมื่ออายุ 12 สัปดาห์</p>'),
      after: t('<p>Open <b>Parents and chicks</b>. Each dot is one chick: across is its parents\u2019 average, up is its own weight.</p>', '<p>เปิด<b>พ่อแม่กับลูก</b> แต่ละจุดคือลูกไก่หนึ่งตัว แกนนอนคือค่าเฉลี่ยของพ่อแม่ แกนตั้งคือน้ำหนักของลูกตัวนั้น</p>'),
    },
    {
      type: 'scene', id: 'look',
      text: t('<p>Heavy parents tend to have heavy chicks, but less far above the flock mean than their parents. The slope of the line through the dots estimates h² (Falconer and Mackay 1996).</p>', '<p>พ่อแม่ตัวหนักมักมีลูกตัวหนัก แต่ห่างจากค่าเฉลี่ยฝูงน้อยกว่าพ่อแม่ ความชันของเส้นที่ผ่านจุดเหล่านี้ใช้ประมาณค่า h² (Falconer และ Mackay 1996)</p>'),
      async do(ctx, api) { api.view('po'); },
    },
    {
      type: 'choice', id: 'slope', points: 1, shuffle: true,
      text: t('<p>What does a slope of about 0.4 mean?</p>', '<p>ความชันประมาณ 0.4 หมายความว่าอย่างไร</p>'),
      options: [
        t('Chicks kept about 40 % of their parents\u2019 advantage over the flock mean', 'ลูกได้รับความได้เปรียบของพ่อแม่เหนือค่าเฉลี่ยฝูงประมาณ 40%'),
        t('Chicks weigh 40 % of their parents\u2019 weight', 'ลูกหนัก 40% ของน้ำหนักพ่อแม่'),
        t('40 % of the chicks look like their parents', 'ลูก 40% มีลักษณะเหมือนพ่อแม่'),
        t('40 % of each chick\u2019s weight comes from its genes', 'น้ำหนักของลูกแต่ละตัว 40% มาจากยีน'),
      ],
      answer: () => 0,
      explain: t('<p>A parent pair 100 g above the mean has chicks about 40 g above it, on average.</p>', '<p>พ่อแม่ที่หนักกว่าค่าเฉลี่ย 100 กรัม จะมีลูกหนักกว่าค่าเฉลี่ยประมาณ 40 กรัม โดยเฉลี่ย</p>'),
    },
    {
      type: 'scene', id: 'shed',
      text: t('<p>The same breed moves to an old shed. Pens differ a lot in feed and heat. The genes are the same as before, but the environment now causes much more of the differences.</p>', '<p>ไก่พันธุ์เดียวกันย้ายไปโรงเรือนเก่า แต่ละคอกได้อาหารและความร้อนต่างกันมาก ยีนเหมือนเดิม แต่ตอนนี้สิ่งแวดล้อมทำให้เกิดความแตกต่างมากกว่าเดิมมาก</p>'),
      async do(ctx, api) { await api.newFlock({ h2: ctx.vars.h2, N: 120, keepM: 60, keepF: 60 }); api.set({ h2: 0.12 }); api.view('po'); },
    },
    {
      type: 'predict', id: 'shedp',
      text: t('<p>What will the slope be for chicks raised in this shed?</p>', '<p>ลูกที่เลี้ยงในโรงเรือนนี้ ความชันของเส้นจะเป็นอย่างไร</p>'),
      options: [t('Steeper', 'ชันขึ้น'), t('Flatter', 'ราบลง'), t('About the same', 'ใกล้เคียงเดิม')],
    },
    {
      type: 'run', id: 'hatch2', method: 'random', button: t('Hatch chicks in the old shed', 'ฟักลูกในโรงเรือนเก่า'),
      text: t('<p>Hatch chicks from random parents again.</p>', '<p>ฟักลูกจากพ่อแม่ที่สุ่มมาอีกครั้ง</p>'),
    },
    {
      type: 'choice', id: 'why2', points: 1, shuffle: true,
      text: t('<p>Why is the line flatter in the old shed?</p>', '<p>ทำไมเส้นจึงราบลงในโรงเรือนเก่า</p>'),
      options: [
        t('V<sub>A</sub> is the same, but V<sub>P</sub> is larger, so h² = V<sub>A</sub> ÷ V<sub>P</sub> is lower', 'V<sub>A</sub> เท่าเดิม แต่ V<sub>P</sub> มากขึ้น h² = V<sub>A</sub> ÷ V<sub>P</sub> จึงต่ำลง'),
        t('The chicks received fewer genes from their parents', 'ลูกได้รับยีนจากพ่อแม่น้อยลง'),
        t('Heritability is fixed for a breed, so this is only chance', 'อัตราพันธุกรรมคงที่สำหรับแต่ละพันธุ์ นี่เป็นเพียงความบังเอิญ'),
        t('Heavy parents now pass on genes for low weight', 'พ่อแม่ตัวหนักถ่ายทอดยีนน้ำหนักต่ำ'),
      ],
      answer: () => 0,
      explain: t('<p>h² belongs to a trait in one population and one environment. It changes when the environment changes.</p>', '<p>h² เป็นค่าของลักษณะหนึ่งในประชากรและสิ่งแวดล้อมหนึ่ง เมื่อสิ่งแวดล้อมเปลี่ยน ค่า h² ก็เปลี่ยนได้</p>'),
    },
    {
      type: 'choice', id: 'meaning', points: 1, shuffle: true,
      text: t('<p>Body weight has h² = 0.4 in a flock. Which sentence is right?</p>', '<p>น้ำหนักตัวของฝูงหนึ่งมี h² = 0.4 ข้อใดถูกต้อง</p>'),
      options: [
        t('40 % of the weight differences between birds in this flock come from genes that are passed on', 'ความแตกต่างของน้ำหนักระหว่างไก่ในฝูงนี้ 40% มาจากยีนที่ถ่ายทอดได้'),
        t('40 % of each bird\u2019s weight comes from its genes', 'น้ำหนักของไก่แต่ละตัว 40% มาจากยีน'),
        t('60 % of the birds have no genes for weight', 'ไก่ 60% ไม่มียีนควบคุมน้ำหนัก'),
        t('Every flock of this breed has h² = 0.4', 'ไก่พันธุ์นี้ทุกฝูงมี h² = 0.4'),
      ],
      answer: () => 0,
    },
  ],
  why: t(`<p>Narrow-sense heritability is <i>h</i><sup>2</sup> = V<sub>A</sub> / V<sub>P</sub>: the share of the phenotypic variance that is additive genetic, the part that parents pass on (Falconer and Mackay 1996). The slope of offspring on the average of the two parents estimates it.</p><p>Typical values: reproduction and survival low, growth medium, carcass and product traits high (Class 14). In chickens, body weight is often about 0.3 to 0.5. This game uses no dominance, so broad and narrow heritability are the same here.</p>`,
    `<p>อัตราพันธุกรรมอย่างแคบ <i>h</i><sup>2</sup> = V<sub>A</sub> / V<sub>P</sub> คือสัดส่วนของความแปรปรวนของลักษณะที่ปรากฏที่เป็นพันธุกรรมแบบบวก เป็นส่วนที่พ่อแม่ถ่ายทอดให้ลูกได้ (Falconer และ Mackay 1996) ความชันของค่าลูกเทียบกับค่าเฉลี่ยของพ่อแม่ใช้ประมาณค่านี้</p><p>ค่าที่พบทั่วไป ลักษณะการสืบพันธุ์และการรอดชีวิตต่ำ การเจริญเติบโตปานกลาง ลักษณะซากและผลผลิตสูง (ครั้งที่ 14) ในไก่ น้ำหนักตัวมักอยู่ราว 0.3 ถึง 0.5 เกมนี้ไม่มีผลของการข่ม อัตราพันธุกรรมอย่างกว้างและอย่างแคบจึงเท่ากัน</p>`),
  takeaway: t('h² = VA ÷ VP, the share of differences that is passed on. It belongs to one population in one environment.', 'h² = VA ÷ VP คือสัดส่วนของความแตกต่างที่ถ่ายทอดได้ เป็นค่าของประชากรหนึ่งในสิ่งแวดล้อมหนึ่ง'),
};

/* 3. The breeder's equation */
const qbreeder = {
  id: 'qbreeder', kind: 'quant', core: false, minutes: 8,
  title: t('The breeder\u2019s equation', 'สมการของนักปรับปรุงพันธุ์'),
  goal: t('Predict the response to selection with R = h² × S, then hatch the chicks and check.', 'ทำนายการตอบสนองต่อการคัดเลือกด้วย R = h² × S แล้วฟักลูกเพื่อตรวจสอบ'),
  steps: [
    {
      type: 'scene', id: 'meet',
      text: t(`<p>Forty young Leung Hang Khao birds, 20 roosters and 20 hens, weighed at 12 weeks. For this flock ${H2} = 0.4. You want heavier birds.</p>`,
        `<p>ไก่เหลืองหางขาวหนุ่มสาว 40 ตัว เป็นพ่อไก่ 20 ตัวและแม่ไก่ 20 ตัว ชั่งน้ำหนักเมื่ออายุ 12 สัปดาห์ ฝูงนี้มี ${H2} = 0.4 คุณต้องการไก่ที่หนักขึ้น</p>`),
      async do(ctx, api) { await api.newFlock({ h2: 0.4 }); api.view('dist'); await api.formation('line'); },
    },
    {
      type: 'predict', id: 'guess',
      text: t('<p>You keep the heaviest birds as parents. How heavy will their chicks be?</p>', '<p>คุณคัดไก่กลุ่มที่หนักที่สุดไว้เป็นพ่อแม่พันธุ์ ลูกของไก่กลุ่มนี้จะหนักเท่าไร</p>'),
      options: [
        t('As heavy as the parents', 'หนักเท่าพ่อแม่'),
        t('Heavier than the old flock, but lighter than the parents', 'หนักกว่าฝูงเดิม แต่เบากว่าพ่อแม่'),
        t('The same as the old flock', 'เท่ากับฝูงเดิม'),
        t('Lighter than the old flock', 'เบากว่าฝูงเดิม'),
      ],
    },
    {
      type: 'scene', id: 'keep',
      text: t('<p>You keep the <b>4 heaviest roosters</b> and the <b>10 heaviest hens</b>. They are gold on the card; the others are dimmed in the yard.</p>', '<p>คุณคัด<b>พ่อไก่ที่หนักที่สุด 4 ตัว</b>และ<b>แม่ไก่ที่หนักที่สุด 10 ตัว</b> ไก่กลุ่มนี้เป็นสีทองบนการ์ด ตัวอื่นในลานไก่จะดูจางลง</p>'),
      async do(ctx, api) { api.select('phenotype'); },
    },
    {
      type: 'number', id: 'S', points: 2, hide: ['S', 'pmean'],
      text: t('<p>Work out the <b>selection differential S</b> = parents\u2019 mean \u2212 flock mean. Each chick has one father and one mother, so the parents\u2019 mean is the average of the roosters\u2019 mean and the hens\u2019 mean.</p>',
        '<p>คำนวณ<b>ค่าความแตกต่างการคัดเลือก S</b> = ค่าเฉลี่ยพ่อแม่ \u2212 ค่าเฉลี่ยฝูง ลูกไก่แต่ละตัวมีพ่อหนึ่งตัวและแม่หนึ่งตัว ค่าเฉลี่ยพ่อแม่จึงเป็นค่าเฉลี่ยของค่าเฉลี่ยพ่อไก่และค่าเฉลี่ยแม่ไก่</p>'),
      unit: t('S (g)', 'S (กรัม)'),
      answer: ctx => shownS(last(ctx)), tol: 1.5,
      hints: [ctx => { const e = last(ctx); return t(`Parents\u2019 mean = (${f(e.meanKeptM)} + ${f(e.meanKeptF)}) \u00f7 2. Then take away ${f(e.meanP)}.`, `ค่าเฉลี่ยพ่อแม่ = (${f(e.meanKeptM)} + ${f(e.meanKeptF)}) \u00f7 2 แล้วลบด้วย ${f(e.meanP)}`); }],
    },
    {
      type: 'number', id: 'R', points: 2, hide: ['pred'],
      text: t(`<p>Predict the <b>response</b> R = ${H2} \u00d7 S.</p>`, `<p>ทำนาย<b>การตอบสนองต่อการคัดเลือก</b> R = ${H2} \u00d7 S</p>`),
      unit: t('R (g)', 'R (กรัม)'),
      answer: ctx => 0.4 * shownS(last(ctx)), tol: 1.5,
      hints: [t('Multiply your S by 0.4.', 'คูณค่า S ของคุณด้วย 0.4')],
    },
    {
      type: 'number', id: 'next', points: 2,
      text: t('<p>Predict the mean weight of the chicks: flock mean + R.</p>', '<p>ทำนายน้ำหนักเฉลี่ยของรุ่นลูก: ค่าเฉลี่ยฝูง + R</p>'),
      unit: t('g', 'กรัม'),
      answer: ctx => r0(last(ctx).meanP) + 0.4 * shownS(last(ctx)), tol: 2,
    },
    {
      type: 'run', id: 'hatch', button: t('Hatch the chicks', 'ฟักลูก'),
      text: t('<p>Hatch the chicks of the 14 parents and weigh them at 12 weeks.</p>', '<p>ฟักลูกจากพ่อแม่ 14 ตัว แล้วชั่งน้ำหนักเมื่ออายุ 12 สัปดาห์</p>'),
      after: t('<p>The new flock mean is on the card.</p>', '<p>ค่าเฉลี่ยของฝูงใหม่อยู่บนการ์ด</p>'),
    },
    {
      type: 'number', id: 'realR', points: 2, hide: ['R'],
      text: ctx => t(`<p>The old flock mean was <b>${f(prev(ctx).meanP)} g</b>. Work out the real response: chicks\u2019 mean \u2212 old flock mean.</p>`, `<p>ค่าเฉลี่ยฝูงเดิมคือ <b>${f(prev(ctx).meanP)} กรัม</b> คำนวณการตอบสนองที่เกิดจริง: ค่าเฉลี่ยลูก \u2212 ค่าเฉลี่ยฝูงเดิม</p>`),
      unit: t('R (g)', 'R (กรัม)'),
      answer: ctx => r0(last(ctx).meanP) - r0(prev(ctx).meanP), tol: 1,
    },
    {
      type: 'choice', id: 'gap', points: 1, shuffle: true,
      text: t('<p>The real R is not exactly the predicted R. Why?</p>', '<p>R ที่เกิดจริงไม่เท่ากับ R ที่ทำนายพอดี เพราะอะไร</p>'),
      options: [
        t('Chance: which gene copies each chick got, and each chick\u2019s environment. R = h² \u00d7 S predicts the average.', 'ความบังเอิญ คือยีนชุดใดที่ลูกแต่ละตัวได้รับ และสิ่งแวดล้อมของลูกแต่ละตัว R = h² \u00d7 S ทำนายค่าเฉลี่ย'),
        t('The equation does not work for chickens', 'สมการนี้ใช้กับไก่ไม่ได้'),
        t('The parents lost weight after they were chosen', 'พ่อแม่น้ำหนักลดลงหลังถูกคัด'),
        t('Selection changes the genes inside the parents', 'การคัดเลือกเปลี่ยนยีนในตัวพ่อแม่'),
      ],
      answer: () => 0,
    },
    {
      type: 'number', id: 'rh2', points: 2, hide: ['rh2'],
      text: t('<p>The <b>realised heritability</b> is R \u00f7 S, from what really happened. Work it out from your real R and S.</p>', '<p><b>อัตราพันธุกรรมที่เกิดจริง</b> = R \u00f7 S จากผลที่เกิดขึ้นจริง คำนวณจาก R ที่เกิดจริงและ S ของคุณ</p>'),
      answer: ctx => (r0(last(ctx).meanP) - r0(prev(ctx).meanP)) / shownS(prev(ctx)),
      tol: 0.02,
      hints: [t('Divide the real R by S. Round to two decimals.', 'หาร R ที่เกิดจริงด้วย S ปัดเป็นทศนิยมสองตำแหน่ง')],
      explain: t('<p>From one generation of 40 birds this number can be well away from 0.4. The next mission adds up many generations.</p>', '<p>จากการคัดเลือกรุ่นเดียวในฝูง 40 ตัว ค่านี้อาจห่างจาก 0.4 ได้มาก ภารกิจถัดไปจะรวมผลหลายรุ่น</p>'),
    },
  ],
  why: t(`<p>The breeder\u2019s equation <b>R = <i>h</i><sup>2</sup> S</b> (Lush 1937; Falconer and Mackay 1996). S is how much better the chosen parents are; <i>h</i><sup>2</sup> is the share of that advantage that is genetic and passed on; R is the gain in the offspring mean.</p><p>Here S is averaged over the two sexes, because each chick has one father and one mother. To lower a trait, such as backfat, S and R are negative.</p>`,
    `<p>สมการของนักปรับปรุงพันธุ์ <b>R = <i>h</i><sup>2</sup> S</b> (Lush 1937; Falconer และ Mackay 1996) S คือค่าที่พ่อแม่ที่คัดไว้เหนือกว่าค่าเฉลี่ยฝูง <i>h</i><sup>2</sup> คือสัดส่วนของความได้เปรียบนั้นที่เป็นพันธุกรรมและถ่ายทอดได้ R คือส่วนที่ค่าเฉลี่ยของรุ่นลูกเพิ่มขึ้น</p><p>ในเกมนี้ S เป็นค่าเฉลี่ยของสองเพศ เพราะลูกแต่ละตัวมีพ่อหนึ่งตัวและแม่หนึ่งตัว ถ้าต้องการลดลักษณะ เช่น ความหนาไขมันสันหลัง S และ R จะเป็นลบ</p>`),
  takeaway: t('R = h² × S. Chicks keep only part of their parents\u2019 advantage, and chance moves each generation around the prediction.', 'R = h² × S ลูกได้รับความได้เปรียบของพ่อแม่เพียงบางส่วน และความบังเอิญทำให้แต่ละรุ่นแกว่งรอบค่าทำนาย'),
};

/* 4. Many generations */
const qgens = {
  id: 'qgens', kind: 'quant', core: false, minutes: 7,
  title: t('Selection over many generations', 'คัดเลือกหลายรุ่น'),
  goal: t('Select for 8 generations beside a control line, and find the realised heritability.', 'คัดเลือก 8 รุ่นคู่กับสายควบคุม แล้วหาอัตราพันธุกรรมที่เกิดจริง'),
  steps: [
    {
      type: 'scene', id: 'two',
      text: t('<p>Two lines start from the same 40 birds. In the <b>selected line</b> you keep the 4 heaviest roosters and 10 heaviest hens every generation. In the <b>control line</b> the parents are chosen at random.</p>', '<p>ไก่สองสายเริ่มจากไก่ 40 ตัวชุดเดียวกัน ใน<b>สายคัดเลือก</b>คุณคัดพ่อไก่ที่หนักที่สุด 4 ตัวและแม่ไก่ที่หนักที่สุด 10 ตัวทุกรุ่น ใน<b>สายควบคุม</b>พ่อแม่ถูกสุ่มเลือก</p>'),
      async do(ctx, api) { await api.newFlock({ h2: 0.4 }); api.line('random'); api.view('resp'); await api.formation('line'); },
    },
    {
      type: 'predict', id: 'trend',
      text: t('<p>What will the control line do over 8 generations?</p>', '<p>ใน 8 รุ่น สายควบคุมจะเป็นอย่างไร</p>'),
      options: [
        t('Rise as fast as the selected line', 'เพิ่มขึ้นเร็วเท่าสายคัดเลือก'),
        t('Stay about the same, moving up and down by chance', 'คงเดิมโดยประมาณ ขึ้นลงตามความบังเอิญ'),
        t('Fall steadily', 'ลดลงเรื่อย ๆ'),
      ],
    },
    {
      type: 'run', id: 'eight', gens: 8, method: 'phenotype', button: t('Select and hatch for 8 generations', 'คัดเลือกและฟักลูก 8 รุ่น'),
      text: t('<p>Run both lines for 8 generations. The dashed line adds up h² \u00d7 S of each generation: the prediction.</p>', '<p>เลี้ยงทั้งสองสาย 8 รุ่น เส้นประคือผลรวมสะสมของ h² \u00d7 S ทีละรุ่น เป็นค่าทำนาย</p>'),
    },
    {
      type: 'number', id: 'sumR', points: 2, hide: ['totR'],
      text: t('<p>How much did the selected line gain in total? Last mean \u2212 first mean, from the table.</p>', '<p>สายคัดเลือกเพิ่มขึ้นทั้งหมดเท่าไร ค่าเฉลี่ยรุ่นสุดท้าย \u2212 ค่าเฉลี่ยรุ่นแรก จากตาราง</p>'),
      unit: t('total R (g)', 'R รวม (กรัม)'),
      answer: ctx => r0(last(ctx).meanP) - r0(ctx.flock.history[0].meanP), tol: 1,
    },
    {
      type: 'number', id: 'real', points: 2, hide: ['rh2', 'totR'],
      text: t('<p>The sum of S is under the table. Work out the realised heritability = total R \u00f7 total S.</p>', '<p>ผลรวม S อยู่ใต้ตาราง คำนวณอัตราพันธุกรรมที่เกิดจริง = R รวม \u00f7 S รวม</p>'),
      answer: ctx => (r0(last(ctx).meanP) - r0(ctx.flock.history[0].meanP)) / Math.round(ctx.flock.totals().S), tol: 0.02,
      explain: ctx => t(`<p>It is ${f(ctx.flock.totals().h2, 2)}. The flock started at h² = 0.4, but over 8 generations realised h² usually ends near 0.3. Selection uses up genetic variation: a little through the Bulmer effect (Bulmer 1971), and here mostly through inbreeding and drift, because only 4 roosters are kept each generation (<i>N</i><sub>e</sub> about 11).</p>`,
        `<p>ได้ ${f(ctx.flock.totals().h2, 2)} ฝูงเริ่มต้นที่ h² = 0.4 แต่เมื่อคัดเลือก 8 รุ่น อัตราพันธุกรรมที่เกิดจริงมักลดลงเหลือราว 0.3 เพราะการคัดเลือกทำให้ความแปรปรวนทางพันธุกรรมลดลง ส่วนน้อยมาจากปรากฏการณ์บูลเมอร์ (Bulmer 1971) ส่วนใหญ่มาจากเลือดชิดและดริฟต์ เพราะคัดพ่อไก่ไว้เพียง 4 ตัวในแต่ละรุ่น (<i>N</i><sub>e</sub> ประมาณ 11)</p>`),
    },
    {
      type: 'choice', id: 'control', points: 1, shuffle: true,
      text: t('<p>What does the control line tell you?</p>', '<p>สายควบคุมบอกอะไร</p>'),
      options: [
        t('Without selection the mean only wanders by chance, so the gain in the selected line comes from selection', 'ถ้าไม่คัดเลือก ค่าเฉลี่ยแค่แกว่งไปตามความบังเอิญ สิ่งที่เพิ่มขึ้นในสายคัดเลือกจึงมาจากการคัดเลือก'),
        t('Random parents improve a flock as well as chosen ones', 'พ่อแม่ที่สุ่มมาปรับปรุงฝูงได้ดีเท่าพ่อแม่ที่คัด'),
        t('Weight always rises over time, whatever the breeder does', 'น้ำหนักเพิ่มขึ้นเองเสมอตามเวลา ไม่ว่าผู้เลี้ยงจะทำอะไร'),
        t('The control line has a lower heritability', 'สายควบคุมมีอัตราพันธุกรรมต่ำกว่า'),
      ],
      answer: () => 0,
      explain: t('<p>On a real farm a control line also shows changes of feed, season and disease, which hit both lines alike.</p>', '<p>ในฟาร์มจริง สายควบคุมยังช่วยแยกผลของอาหาร ฤดูกาล และโรค ซึ่งกระทบทั้งสองสายเหมือนกัน</p>'),
    },
    {
      type: 'choice', id: 'peryear', points: 1, shuffle: true,
      text: t('<p>The generation interval L is about 1 year in chickens and was about 5 to 6 years in dairy cattle before genomic selection (Class 14). With the same R per generation, which improves faster per year?</p>', '<p>ช่วงชั่วอายุ L ของไก่ประมาณ 1 ปี ของโคนมก่อนมีการคัดเลือกจีโนมประมาณ 5 ถึง 6 ปี (ครั้งที่ 14) ถ้า R ต่อรุ่นเท่ากัน ชนิดใดมีความก้าวหน้าต่อปีเร็วกว่า</p>'),
      options: [
        t('Chickens, because gain per year = R \u00f7 L', 'ไก่ เพราะความก้าวหน้าต่อปี = R \u00f7 L'),
        t('Dairy cattle, because they live longer', 'โคนม เพราะมีอายุยืนกว่า'),
        t('Both the same, because R is the same', 'เท่ากัน เพราะ R เท่ากัน'),
      ],
      answer: () => 0,
    },
    {
      type: 'choice', id: 'fewer', points: 1, shuffle: true,
      text: t('<p>Why not keep only 1 rooster, to make S even bigger?</p>', '<p>ทำไมไม่คัดพ่อไก่ไว้ตัวเดียว เพื่อให้ S มากขึ้นอีก</p>'),
      options: [
        t('Fewer parents means a smaller Ne, more inbreeding and faster loss of genetic variation, so later progress slows', 'พ่อแม่น้อยลงทำให้ Ne เล็กลง เลือดชิดมากขึ้น และความแปรปรวนทางพันธุกรรมลดลงเร็วขึ้น ความก้าวหน้าในรุ่นหลังจึงช้าลง'),
        t('One rooster cannot have 40 chicks', 'พ่อไก่ตัวเดียวมีลูก 40 ตัวไม่ได้'),
        t('S would become smaller', 'S จะเล็กลง'),
        t('h² would become 0 at once', 'h² จะกลายเป็น 0 ทันที'),
      ],
      answer: () => 0,
      explain: t('<p>This is the trade-off between progress and diversity from Part 1 (the F and Ne mission). Try it in the Selection lab.</p>', '<p>นี่คือการได้อย่างเสียอย่างระหว่างความก้าวหน้ากับความหลากหลายจากภาค 1 (ภารกิจ F และ Ne) ลองได้ในห้องทดลองคัดเลือกพันธุ์</p>'),
    },
  ],
  why: t(`<p>Realised heritability is the total response divided by the total selection differential (Falconer and Mackay 1996). A control line from the same base, with random parents, separates the effect of selection from chance and from changes in the environment.</p><p>Selection creates negative linkage disequilibrium between the genes it favors, which lowers the genetic variance a little in the first generations (Bulmer 1971). Small groups of parents add inbreeding and drift.</p><p>Gain per year = R \u00f7 L, where L is the generation interval.</p>`,
    `<p>อัตราพันธุกรรมที่เกิดจริงคือการตอบสนองรวมหารด้วยค่าความแตกต่างการคัดเลือกรวม (Falconer และ Mackay 1996) สายควบคุมที่เริ่มจากฝูงเดียวกันและใช้พ่อแม่สุ่ม ช่วยแยกผลของการคัดเลือกออกจากความบังเอิญและการเปลี่ยนแปลงของสิ่งแวดล้อม</p><p>การคัดเลือกทำให้ยีนที่ถูกคัดเลือกเกิดความไม่สมดุลของการเชื่อมโยงแบบลบ (linkage disequilibrium) ความแปรปรวนทางพันธุกรรมจึงลดลงเล็กน้อยในรุ่นแรก ๆ (Bulmer 1971) พ่อแม่จำนวนน้อยยังเพิ่มเลือดชิดและดริฟต์</p><p>ความก้าวหน้าต่อปี = R \u00f7 L โดย L คือช่วงชั่วอายุ</p>`),
  takeaway: t('Response adds up over generations. Realised h² = total R ÷ total S. A control line shows what chance alone does.', 'การตอบสนองสะสมได้หลายรุ่น อัตราพันธุกรรมที่เกิดจริง = R รวม ÷ S รวม สายควบคุมแสดงผลของความบังเอิญเพียงอย่างเดียว'),
};

/* 5. Genomic selection */
const qgenomic = {
  id: 'qgenomic', kind: 'quant', core: false, minutes: 8,
  title: t('Genomic selection', 'การคัดเลือกจีโนม'),
  goal: t('Compare choosing parents on their own records with choosing them on genomic breeding values.', 'เปรียบเทียบการคัดพ่อแม่จากบันทึกของตัวเอง กับการคัดจากค่าการผสมพันธุ์จีโนม'),
  steps: [
    {
      type: 'scene', id: 'eggs',
      text: t(`<p>A new trait: <b>eggs laid to 40 weeks of age</b>, with ${H2} = 0.2. Hens line up by their egg records. Roosters do not lay, so they wait at the back.</p>`,
        `<p>ลักษณะใหม่: <b>จำนวนไข่ถึงอายุ 40 สัปดาห์</b> มี ${H2} = 0.2 แม่ไก่ยืนเรียงตามบันทึกจำนวนไข่ พ่อไก่ไม่ไข่ จึงรออยู่แถวหลัง</p>`),
      async do(ctx, api) { await api.newFlock({ trait: 'eggs', method: 'phenotype', acc: 0.6 }); api.rank('phenotype'); api.view('dist'); await api.formation('line'); },
    },
    {
      type: 'choice', id: 'roosters', points: 1, shuffle: true,
      text: t('<p>How can you choose roosters on their own egg records?</p>', '<p>จะคัดพ่อไก่จากบันทึกจำนวนไข่ของตัวเองได้อย่างไร</p>'),
      options: [
        t('You cannot: roosters have no egg record, so they are chosen at random, or on their sisters\u2019 records', 'ทำไม่ได้ พ่อไก่ไม่มีบันทึกไข่ จึงต้องสุ่ม หรือคัดจากบันทึกของพี่น้องเพศเมีย'),
        t('Pick the heaviest roosters', 'เลือกพ่อไก่ตัวที่หนักที่สุด'),
        t('Pick the roosters with the biggest combs', 'เลือกพ่อไก่ที่หงอนใหญ่ที่สุด'),
        t('Roosters do not affect egg number in their daughters', 'พ่อไก่ไม่มีผลต่อจำนวนไข่ของลูกสาว'),
      ],
      answer: () => 0,
      explain: t('<p>A rooster carries genes for egg number and passes them to his daughters, but he cannot show them. Egg number is a <b>sex-limited</b> trait.</p>', '<p>พ่อไก่มียีนที่มีผลต่อจำนวนไข่และถ่ายทอดให้ลูกสาว แต่แสดงออกเองไม่ได้ จำนวนไข่เป็น<b>ลักษณะจำกัดเพศ</b></p>'),
    },
    {
      type: 'number', id: 'acc', points: 2, hide: ['h2'],
      text: t('<p>A hen\u2019s own record is only a guide to her breeding value. Its <b>accuracy</b> (the correlation between the record and the true breeding value) is \u221ah\u00b2. Work it out for h\u00b2 = 0.2.</p>', '<p>บันทึกของแม่ไก่บอกค่าการผสมพันธุ์ได้เพียงคร่าว ๆ <b>ความแม่นยำ</b> (สหสัมพันธ์ระหว่างบันทึกกับค่าการผสมพันธุ์จริง) เท่ากับ \u221ah\u00b2 คำนวณเมื่อ h\u00b2 = 0.2</p>'),
      answer: () => Math.sqrt(0.2), tol: 0.006,
      hints: [t('Take the square root of 0.2.', 'หารากที่สองของ 0.2')],
    },
    {
      type: 'scene', id: 'chip',
      text: t(`<p>Now a <b>SNP chip</b> reads each bird\u2019s DNA at hatch. A prediction equation, built from a <b>reference population</b> with both chip results and egg records, gives every bird a <b>genomic breeding value (GEBV)</b>, roosters too (Meuwissen et al. 2001).</p><p>Here its accuracy is 0.6 (a teaching number). The birds line up again, by GEBV.</p>`,
        `<p>ตอนนี้ใช้<b>ชิปเอสเอ็นพี</b>อ่านดีเอ็นเอของไก่ทุกตัวตั้งแต่แรกฟัก สมการทำนายที่สร้างจาก<b>ประชากรอ้างอิง</b>ซึ่งมีทั้งข้อมูลชิปและบันทึกจำนวนไข่ ให้<b>ค่าการผสมพันธุ์จีโนม (GEBV)</b> กับไก่ทุกตัว รวมทั้งพ่อไก่ (Meuwissen และคณะ 2001)</p><p>ในเกมนี้ความแม่นยำเท่ากับ 0.6 (ตัวเลขสมมติเพื่อการสอน) ไก่ยืนเรียงใหม่ตาม GEBV</p>`),
      async do(ctx, api) { api.rank('gebv'); },
    },
    {
      type: 'predict', id: 'which',
      text: t('<p>Two lines start from the same birds. The <b>record line</b> keeps hens on their records and roosters at random. The <b>GEBV line</b> keeps hens and roosters on GEBV. Which will gain more eggs in 5 generations?</p>', '<p>ไก่สองสายเริ่มจากไก่ชุดเดียวกัน <b>สายบันทึก</b>คัดแม่ไก่จากบันทึกและสุ่มพ่อไก่ <b>สาย GEBV</b>คัดทั้งแม่ไก่และพ่อไก่จาก GEBV ใน 5 รุ่น สายใดจำนวนไข่เพิ่มขึ้นมากกว่า</p>'),
      options: [t('The record line', 'สายบันทึก'), t('The GEBV line', 'สาย GEBV'), t('About the same', 'ใกล้เคียงกัน')],
    },
    {
      type: 'scene', id: 'lines',
      text: t('<p>The yard shows the record line, lined up by egg records again. The <b>Response</b> card will show both lines. Egg records in a flock of 40 jump about by chance, so the card shows each line’s <b>true genetic mean</b>: the average breeding value, plus 55. A game can show it. A real breeder never sees it.</p>', '<p>ลานไก่แสดงสายบันทึก เรียงตามบันทึกจำนวนไข่อีกครั้ง การ์ด<b>การตอบสนอง</b>จะแสดงทั้งสองสาย บันทึกจำนวนไข่ในฝูง 40 ตัวแกว่งขึ้นลงตามความบังเอิญมาก การ์ดจึงแสดง<b>ค่าเฉลี่ยทางพันธุกรรมจริง</b>ของแต่ละสาย คือค่าเฉลี่ยของค่าการผสมพันธุ์บวก 55 เกมแสดงค่านี้ได้ แต่ในฟาร์มจริง ผู้ปรับปรุงพันธุ์มองไม่เห็นค่านี้</p>'),
      async do(ctx, api) { api.line('gebv'); api.rank('phenotype'); api.genetic(true); api.view('resp'); },
    },
    {
      type: 'run', id: 'five', gens: 5, method: 'phenotype', button: t('Run both lines for 5 generations', 'เลี้ยงทั้งสองสาย 5 รุ่น'),
      text: t('<p>Run both lines.</p>', '<p>เลี้ยงทั้งสองสาย</p>'),
    },
    {
      type: 'choice', id: 'gain', points: 1, shuffle: true,
      text: t('<p>Why did the GEBV line usually gain more?</p>', '<p>ทำไมสาย GEBV มักเพิ่มขึ้นมากกว่า</p>'),
      options: [
        t('It ranks roosters as well as hens, and 0.6 is more accurate than one record with h² = 0.2 (accuracy 0.45)', 'จัดอันดับได้ทั้งพ่อไก่และแม่ไก่ และความแม่นยำ 0.6 สูงกว่าบันทึกเดียวที่ h² = 0.2 (ความแม่นยำ 0.45)'),
        t('The SNP chip adds new genes to the birds', 'ชิปเอสเอ็นพีเพิ่มยีนใหม่ให้ไก่'),
        t('GEBV birds are fed better', 'ไก่สาย GEBV ได้อาหารดีกว่า'),
        t('GEBV raises the heritability of egg number', 'GEBV ทำให้อัตราพันธุกรรมของจำนวนไข่สูงขึ้น'),
      ],
      answer: () => 0,
      explain: t('<p>On average the GEBV line gains about three and a half times as much per generation here. With 40 birds chance matters too, so one run can differ.</p>', '<p>โดยเฉลี่ย สาย GEBV เพิ่มขึ้นต่อรุ่นประมาณสามเท่าครึ่งของสายบันทึกในเกมนี้ ในฝูง 40 ตัวความบังเอิญมีผลด้วย ผลของแต่ละครั้งจึงต่างกันได้</p>'),
    },
    {
      type: 'choice', id: 'needs', points: 1, shuffle: true,
      text: t('<p>What must exist before genomic selection can work?</p>', '<p>ต้องมีอะไรก่อน การคัดเลือกจีโนมจึงจะใช้ได้</p>'),
      options: [
        t('A reference population of animals with both SNP chip results and trait records', 'ประชากรอ้างอิงที่มีทั้งข้อมูลชิปเอสเอ็นพีและบันทึกลักษณะ'),
        t('A single gene with a large effect on the trait', 'ยีนเดี่ยวที่มีผลใหญ่ต่อลักษณะ'),
        t('A heritability above 0.5', 'อัตราพันธุกรรมสูงกว่า 0.5'),
        t('Animals that are all of one sex', 'สัตว์ที่เป็นเพศเดียวกันทั้งหมด'),
      ],
      answer: () => 0,
    },
    {
      type: 'choice', id: 'interval', points: 1, shuffle: true,
      text: t('<p>In US Holstein cattle, genomic selection cut the generation interval of the sires of bulls from about 7 years to under 2.5 years (Garc\u00eda-Ruiz et al. 2016). Why?</p>', '<p>ในโคนมโฮลสไตน์ของสหรัฐฯ การคัดเลือกจีโนมลดช่วงชั่วอายุของพ่อพันธุ์ที่ใช้ผลิตพ่อโค จากประมาณ 7 ปีเหลือไม่ถึง 2.5 ปี (Garc\u00eda-Ruiz และคณะ 2016) เพราะอะไร</p>'),
      options: [
        t('Young bulls can be ranked from DNA at birth, without waiting years for their daughters\u2019 milk records', 'จัดอันดับพ่อโคหนุ่มได้จากดีเอ็นเอตั้งแต่เกิด ไม่ต้องรอบันทึกน้ำนมของลูกสาวหลายปี'),
        t('The SNP chip makes calves grow up faster', 'ชิปเอสเอ็นพีทำให้ลูกโคโตเร็วขึ้น'),
        t('Cows give birth more often', 'แม่โคให้ลูกบ่อยขึ้น'),
        t('Bulls live shorter lives', 'พ่อโคอายุสั้นลง'),
      ],
      answer: () => 0,
    },
  ],
  why: t(`<p>Genomic selection predicts breeding values from thousands of SNP markers spread over the genome, with a prediction equation trained on a reference population (Meuwissen et al. 2001). It helps most where own records are weak: low-heritability traits, traits seen in one sex only, and traits measured late in life.</p><p>In US Holsteins the generation interval of sires of bulls fell from about 7 to under 2.5 years, and gains per year rose three to four times for low-heritability traits such as fertility (Garc\u00eda-Ruiz et al. 2016).</p><p>In this game a GEBV is the true breeding value plus an error, scaled so that its accuracy is exactly the one set. Real accuracies depend on the size of the reference population and on how related it is to the birds being ranked.</p>`,
    `<p>การคัดเลือกจีโนมทำนายค่าการผสมพันธุ์จากเครื่องหมาย SNP หลายพันตำแหน่งทั่วจีโนม ด้วยสมการทำนายที่สร้างจากประชากรอ้างอิง (Meuwissen และคณะ 2001) ได้ประโยชน์มากที่สุดเมื่อบันทึกของตัวเองบอกได้น้อย เช่น ลักษณะที่มีอัตราพันธุกรรมต่ำ ลักษณะที่แสดงในเพศเดียว และลักษณะที่วัดได้เมื่ออายุมาก</p><p>ในโคนมโฮลสไตน์ของสหรัฐฯ ช่วงชั่วอายุของพ่อพันธุ์ที่ใช้ผลิตพ่อโคลดจากประมาณ 7 ปีเหลือไม่ถึง 2.5 ปี และความก้าวหน้าต่อปีของลักษณะที่มีอัตราพันธุกรรมต่ำ เช่น ความสมบูรณ์พันธุ์ เพิ่มขึ้นสามถึงสี่เท่า (Garc\u00eda-Ruiz และคณะ 2016)</p><p>ในเกมนี้ GEBV คือค่าการผสมพันธุ์จริงบวกความคลาดเคลื่อน ปรับให้มีความแม่นยำตามที่กำหนดพอดี ความแม่นยำจริงขึ้นกับขนาดของประชากรอ้างอิง และความใกล้ชิดทางพันธุกรรมกับสัตว์ที่จะจัดอันดับ</p>`),
  takeaway: t('GEBV ranks animals from DNA: both sexes, at birth, and more accurately than one weak record. It needs a reference population first.', 'GEBV จัดอันดับสัตว์จากดีเอ็นเอได้ทั้งสองเพศ ตั้งแต่เกิด และแม่นยำกว่าบันทึกเดียวที่บอกได้น้อย แต่ต้องมีประชากรอ้างอิงก่อน'),
};

export const missions = [qgenes, qh2, qbreeder, qgens, qgenomic];

// why pages, glossary, references and about text for part 2 (merged into content.js by main.js)
export const whyPages = Object.fromEntries(missions.map(m => [m.id,
  t(`<h3>${m.title.en}</h3>${m.why.en}`, `<h3>${m.title.th}</h3>${m.why.th}`)]));

const term = (id, en, th, den, dth) => ({ id, term: t(en, th), def: t(den, dth) });
export const glossary = [
  term('qt', 'Quantitative trait', 'ลักษณะปริมาณ', 'A trait measured on a scale, set by many genes plus the environment.', 'ลักษณะที่วัดเป็นตัวเลข ถูกควบคุมด้วยยีนหลายคู่ร่วมกับสิ่งแวดล้อม'),
  term('pge', 'P = G + E', 'P = G + E', 'Phenotype = genetic value + environment.', 'ลักษณะที่ปรากฏ = พันธุกรรม + สิ่งแวดล้อม'),
  term('h2', 'Heritability (<i>h</i><sup>2</sup>)', 'อัตราพันธุกรรม (h²)', 'V<sub>A</sub> / V<sub>P</sub>: the share of the variance that parents pass on.', 'V<sub>A</sub> / V<sub>P</sub> สัดส่วนของความแปรปรวนที่พ่อแม่ถ่ายทอดให้ลูกได้'),
  term('S', 'Selection differential (S)', 'ค่าความแตกต่างการคัดเลือก (S)', 'Mean of the parents kept minus the mean of the flock.', 'ค่าเฉลี่ยของพ่อแม่ที่คัดไว้ ลบค่าเฉลี่ยของฝูง'),
  term('R', 'Response to selection (R)', 'การตอบสนองต่อการคัดเลือก (R)', 'Mean of the offspring minus the mean of the previous generation. R = h² S.', 'ค่าเฉลี่ยรุ่นลูก ลบค่าเฉลี่ยรุ่นก่อน R = h² S'),
  term('realised', 'Realised heritability', 'อัตราพันธุกรรมที่เกิดจริง', 'R / S from an actual selection experiment.', 'R / S จากผลการคัดเลือกที่เกิดขึ้นจริง'),
  term('L', 'Generation interval (L)', 'ช่วงชั่วอายุ (L)', 'Average age of the parents when their offspring are born.', 'อายุเฉลี่ยของพ่อแม่เมื่อลูกเกิด'),
  term('bv', 'Breeding value', 'ค่าการผสมพันธุ์', 'An animal\u2019s genetic worth as a parent: twice the expected advantage of its offspring.', 'คุณค่าทางพันธุกรรมของสัตว์เมื่อเป็นพ่อแม่ เท่ากับสองเท่าของความได้เปรียบที่คาดว่าลูกจะได้'),
  term('gebv', 'Genomic breeding value (GEBV)', 'ค่าการผสมพันธุ์จีโนม (GEBV)', 'A breeding value predicted from SNP markers.', 'ค่าการผสมพันธุ์ที่ทำนายจากเครื่องหมาย SNP'),
  term('ref', 'Reference population', 'ประชากรอ้างอิง', 'Animals with both SNP genotypes and records, used to build the prediction equation.', 'สัตว์ที่มีทั้งจีโนไทป์ SNP และบันทึกลักษณะ ใช้สร้างสมการทำนาย'),
  term('acc', 'Accuracy', 'ความแม่นยำ', 'Correlation between a predicted and the true breeding value.', 'สหสัมพันธ์ระหว่างค่าการผสมพันธุ์ที่ทำนายกับค่าจริง'),
  term('sexlim', 'Sex-limited trait', 'ลักษณะจำกัดเพศ', 'A trait shown by one sex only, such as egg number.', 'ลักษณะที่แสดงออกในเพศเดียว เช่น จำนวนไข่'),
];

const ref = (key, text, doi, url) => ({ key, text, doi: doi || null, url: doi ? `https://doi.org/${doi}` : url });
export const references = [
  ref('Bulmer', 'Bulmer MG. (1971). The effect of selection on genetic variability. The American Naturalist 105(943): 201.', '10.1086/282718'),
  ref('Dunnington', 'Dunnington EA, Honaker CF, McGilliard ML, Siegel PB. (2013). Phenotypic responses of chickens to long-term, bidirectional selection for juvenile body weight: historical perspective. Poultry Science 92(7): 1724.', '10.3382/ps.2013-03069'),
  ref('Falconer', 'Falconer DS, Mackay TFC. (1996). Introduction to quantitative genetics. 4th ed. Longman, Harlow.', null, null),
  ref('Flock', 'Flock DK, Ameli H, Glodek P. (1991). Inbreeding and heterosis effects on quantitative traits in a White Leghorn population under long-term reciprocal recurrent selection. British Poultry Science 32(3): 451.', '10.1080/00071669108417370'),
  ref('García-Ruiz', 'Garc\u00eda-Ruiz A, Cole JB, VanRaden PM, Wiggans GR, Ruiz-L\u00f3pez FJ, Van Tassell CP. (2016). Changes in genetic selection differentials and generation intervals in US Holstein dairy cattle as a result of genomic selection. PNAS 113(28): E3995.', '10.1073/pnas.1519061113'),
  ref('Lush', 'Lush JL. (1937). Animal breeding plans. Collegiate Press, Ames, Iowa.', null, null),
  ref('Meuwissen', 'Meuwissen THE, Hayes BJ, Goddard ME. (2001). Prediction of total genetic value using genome-wide dense marker maps. Genetics 157(4): 1819.', '10.1093/genetics/157.4.1819'),
];

export const about = t(`<p><b>Part 2, quantitative traits.</b> The birds are Leung Hang Khao ceramics from Chicken &amp; Egg. What this part simplifies:</p>
<ul>
<li>A trait is the sum of 100 unlinked genes of equal, additive effect, plus a normal environmental effect. No dominance, no epistasis.</li>
<li>Body weight at 12 weeks: mean 1,500 g, SD 180 g, h² 0.4. Eggs to 40 weeks: mean 55, SD 9, h² 0.2. These are teaching numbers, not records of the breed.</li>
<li>Roosters and hens have the same mean weight. Real roosters are heavier.</li>
<li>Hens have as near the same number of chicks as possible, and each rooster kept mates at random with the hens kept.</li>
<li>A GEBV has exactly the accuracy set. Real GEBV need a large reference population.</li>
<li>In the Breeder\u2019s challenge and the show "Too few roosters", inbreeding F is worked out from the pedigree, and each 1 % of F lowers egg number by 0.3 %. That figure is close to one for White Leghorns (Flock et al. 1991). It has not been measured in Thai native chickens. The missions and the lab leave this loss out.</li>
</ul>`,
`<p><b>ภาค 2 ลักษณะปริมาณ</b> ไก่ในภาคนี้เป็นตุ๊กตาเซรามิกไก่เหลืองหางขาวจาก Chicken &amp; Egg สิ่งที่ภาคนี้ทำให้ง่ายลง</p>
<ul>
<li>ลักษณะเป็นผลรวมของยีน 100 คู่ที่ไม่เชื่อมโยงกัน แต่ละคู่มีผลแบบบวกเท่ากัน บวกกับผลของสิ่งแวดล้อมที่แจกแจงปกติ ไม่มีผลของการข่มและเอพิสตาซิส</li>
<li>น้ำหนักตัวอายุ 12 สัปดาห์ เฉลี่ย 1,500 กรัม ส่วนเบี่ยงเบนมาตรฐาน 180 กรัม h² 0.4 จำนวนไข่ถึง 40 สัปดาห์ เฉลี่ย 55 ฟอง ส่วนเบี่ยงเบนมาตรฐาน 9 ฟอง h² 0.2 เป็นตัวเลขสมมติเพื่อการสอน ไม่ใช่บันทึกของพันธุ์นี้</li>
<li>พ่อไก่และแม่ไก่มีน้ำหนักเฉลี่ยเท่ากัน ของจริงพ่อไก่หนักกว่า</li>
<li>แม่ไก่แต่ละตัวมีลูกจำนวนเท่ากันหรือใกล้เคียงกันที่สุด และพ่อไก่ที่คัดไว้ผสมกับแม่ไก่ที่คัดไว้แบบสุ่ม</li>
<li>GEBV มีความแม่นยำตามที่กำหนดพอดี ของจริงต้องอาศัยประชากรอ้างอิงขนาดใหญ่</li>
<li>ในเกมประลองนักปรับปรุงพันธุ์และการสาธิต "พ่อไก่น้อยเกินไป" ค่าเลือดชิด F คำนวณจากพันธุ์ประวัติ และ F ทุก 1% ทำให้จำนวนไข่ลดลง 0.3% ตัวเลขนี้ใกล้เคียงค่าในไก่เล็กฮอร์นขาว (Flock และคณะ 1991) ยังไม่มีการวัดในไก่พื้นเมืองไทย ส่วนภารกิจและห้องทดลองไม่ได้รวมผลนี้</li>
</ul>`);
