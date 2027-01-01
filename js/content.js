// Reading matter: why pages, glossary, assumptions, references, about.
// Science and wording checked against docs/FACTS.md. Strings are trusted html.

import { missions } from './missions.js';

// the Thai word for allele must not be split across lines
const whole = s => s.replace(/แอลลีล(?!<\/span>)/g, '<span style="white-space:nowrap">แอลลีล</span>');
const t = (en, th) => ({ en, th: whole(th) });

const pages = {
  count: t(
    `<p>Each bird carries two alleles. Counting them gives ${'<i>p</i>'} without assuming anything about how the birds were bred.</p>
<p>Blue plumage is a classic case of incomplete dominance (Lippincott 1918, 1921; Smith 1969). The DNA change behind it in chickens is not yet confirmed (Minvielle et al. 2010).</p>
<p><b>On a farm.</b> A keeper of black, blue and splash chickens can estimate allele frequencies from a head count alone.</p>`,
    `<p>ไก่แต่ละตัวมีสองแอลลีล การนับแอลลีลให้ค่า <i>p</i> ได้โดยไม่ต้องสมมติว่าไก่ผสมกันมาอย่างไร</p>
<p>สีเทาฟ้าของไก่เป็นตัวอย่างคลาสสิกของการข่มแบบไม่สมบูรณ์ (Lippincott 1918, 1921 และ Smith 1969) ส่วนการเปลี่ยนแปลงของดีเอ็นเอที่ทำให้เกิดสีนี้ยังไม่ได้รับการยืนยัน (Minvielle และคณะ 2010)</p>
<p><b>ในฟาร์ม</b> ผู้เลี้ยงไก่ที่มีสีดำ เทาฟ้า และสแปลช ประมาณความถี่แอลลีลได้จากการนับตัวไก่เท่านั้น</p>`),
  balance: t(
    `<p>Hardy (1908) and Weinberg (1908) showed that random mating gives the proportions <i>q</i><sup>2</sup>, 2<i>pq</i>, <i>p</i><sup>2</sup>. Castle (1903) had worked on the same question. See Mayo (2008) for the history.</p>
<p>The chi-square test has limits. A small value is not proof, and proportions can appear without random mating (Stark 2006). With rare alleles an exact test is better (Wigginton et al. 2005; Waples 2015).</p>
<p><b>In research.</b> DNA marker data are routinely checked against these proportions. A large misfit can point to inbreeding, mixed groups or typing errors.</p>`,
    `<p>Hardy (1908) และ Weinberg (1908) แสดงว่าการผสมแบบสุ่มให้สัดส่วน <i>q</i><sup>2</sup>, 2<i>pq</i>, <i>p</i><sup>2</sup> ก่อนหน้านั้น Castle (1903) ก็ศึกษาคำถามเดียวกัน อ่านประวัติได้ใน Mayo (2008)</p>
<p>การทดสอบไคสแควร์มีข้อจำกัด ค่าที่น้อยไม่ใช่การพิสูจน์ และสัดส่วนนี้เกิดได้แม้ไม่ได้ผสมแบบสุ่ม (Stark 2006) ถ้ามีแอลลีลหายาก ควรใช้การทดสอบแบบแม่นตรง (exact test) (Wigginton และคณะ 2005 และ Waples 2015)</p>
<p><b>ในงานวิจัย</b> ข้อมูลเครื่องหมายดีเอ็นเอมักถูกตรวจเทียบกับสัดส่วนนี้ ถ้าต่างมากอาจมาจากเลือดชิด การปนกันของกลุ่ม หรือการอ่านจีโนไทป์ผิด</p>`),
  flood: t(
    `<p>Drift is chance in which alleles reach the next generation (Wright 1931). A neutral allele ends up fixed with a chance equal to its frequency now (Kimura 1962).</p>
<p>Students often expect drift to have a direction (Andrews et al. 2012). Rerun it and it goes another way.</p>
<p><b>On a farm.</b> A flood or a disease outbreak can leave a backyard flock with very few breeders. Breeding up from the survivors raises the number, but does not bring back lost alleles. Birds from another flock can.</p>`,
    `<p>ดริฟต์คือความบังเอิญว่าแอลลีลใดได้ส่งต่อไปรุ่นถัดไป (Wright 1931) แอลลีลที่เป็นกลางถูกตรึงด้วยโอกาสเท่ากับความถี่ของมันในตอนนี้ (Kimura 1962)</p>
<p>นักศึกษามักคิดว่าดริฟต์มีทิศทาง (Andrews และคณะ 2012) ลองทดลองซ้ำจะเห็นว่าไปอีกทาง</p>
<p><b>ในฟาร์ม</b> น้ำท่วมหรือโรคระบาดอาจทำให้ไก่หลังบ้านเหลือพ่อแม่พันธุ์น้อยมาก การขยายฝูงจากไก่ที่รอดช่วยเพิ่มจำนวน แต่ไม่ทำให้แอลลีลที่หายไปกลับมา ไก่จากฝูงอื่นอาจนำกลับมาได้</p>`),
  hawk: t(
    `<p>Next generation <i>p</i>\u2032 = (<i>p</i><sup>2</sup><i>w</i><sub>splash</sub> + <i>pq</i><i>w</i><sub>blue</sub>) / mean fitness (Felsenstein). Dominance alone does not make an allele spread (Klymkowsky 2023).</p>
<p>This hawk story is invented. Birds of prey do take free range hens (Bestman and Bikker-Ouwejan 2020, Dutch farms), but we do not know that they prefer any of these colors.</p>
<p><b>On a farm.</b> Choosing which birds to breed is selection too. Its effect on a color gene can be worked out in the same way.</p>`,
    `<p><i>p</i> รุ่นถัดไป <i>p</i>\u2032 = (<i>p</i><sup>2</sup><i>w</i><sub>splash</sub> + <i>pq</i><i>w</i><sub>blue</sub>) / ค่าความเหมาะสมเฉลี่ย (Felsenstein) การเป็นยีนข่มอย่างเดียวไม่ทำให้แอลลีลแพร่ขึ้น (Klymkowsky 2023)</p>
<p>เรื่องเหยี่ยวในภารกิจนี้สมมติขึ้น นกล่าเหยื่อจับแม่ไก่เลี้ยงปล่อยจริง (Bestman และ Bikker-Ouwejan 2020 ข้อมูลฟาร์มในเนเธอร์แลนด์) แต่เราไม่รู้ว่าเหยี่ยวเลือกสีใดในสามสีนี้</p>
<p><b>ในฟาร์ม</b> การเลือกว่าจะเก็บไก่ตัวไหนทำพันธุ์ก็เป็นการคัดเลือก คำนวณผลต่อยีนสีได้แบบเดียวกัน</p>`),
  blue: t(
    `<p>When the heterozygote is the only parent kept, <i>p</i> goes to 0.5 and stays there. The chicks are always 1 : 2 : 1.</p>
<p>Real Blue Andalusians have dark feather edges from other genes (Campo and Alvarez 1991). The plain birds in this game are a simplification.</p>
<p><b>On a farm.</b> To sell only blue chicks, keep a black line and a splash line and cross them. The blue offspring are for sale, not for fixing a blue line.</p>`,
    `<p>ถ้าเก็บเฉพาะเฮเทอโรไซโกตเป็นพ่อแม่ <i>p</i> จะเป็น 0.5 และคงอยู่อย่างนั้น ลูกไก่ได้ 1 : 2 : 1 เสมอ</p>
<p>ไก่ Blue Andalusian จริงมีขอบขนสีเข้มจากยีนอื่น (Campo และ Alvarez 1991) ไก่สีเรียบในเกมเป็นการทำให้ง่ายลง</p>
<p><b>ในฟาร์ม</b> ถ้าต้องการขายลูกไก่สีเทาฟ้าทั้งหมด ให้เลี้ยงสายดำกับสายสแปลชแล้วผสมข้ามกัน ลูกสีเทาฟ้ามีไว้ขาย ไม่ใช่ใช้สร้างสายเทาฟ้าตรงพันธุ์</p>`),
  rooster: t(
    `<p>Migration changes <i>p</i> by <i>m</i> × (neighbor's <i>p</i> \u2212 your <i>p</i>) (Wright 1937). Counting two groups together gives too few heterozygotes (Wahlund 1928; De Meeûs 2018).</p>
<p><b>Near home.</b> Genes from village chickens have moved into wild red junglefowl (Wu et al. 2023). A study of local chickens in Vietnam recommends exchanging birds between flocks as part of managing each breed (Pham et al. 2013).</p>
<p>Bringing in roosters adds diversity, but it can also wash out the traits that make a local strain special.</p>`,
    `<p>การย้ายถิ่นเปลี่ยน <i>p</i> เท่ากับ <i>m</i> × (<i>p</i> ของเพื่อนบ้าน \u2212 <i>p</i> ของคุณ) (Wright 1937) ถ้านับสองกลุ่มรวมกันจะได้เฮเทอโรไซโกตน้อยกว่าคาด (Wahlund 1928 และ De Meeûs 2018)</p>
<p><b>ใกล้ตัว</b> ยีนจากไก่บ้านเข้าไปอยู่ในไก่ป่าแล้ว (Wu และคณะ 2023) การศึกษาไก่พื้นเมืองในเวียดนามชิ้นหนึ่งแนะนำให้แลกเปลี่ยนไก่ระหว่างฝูง เป็นส่วนหนึ่งของการจัดการแต่ละพันธุ์ (Pham และคณะ 2013)</p>
<p>การนำพ่อไก่จากที่อื่นเข้ามาเพิ่มความหลากหลาย แต่ก็อาจทำให้ลักษณะเด่นของไก่สายท้องถิ่นจางไป</p>`),
  feather: t(
    `<p>In chickens, a given DNA letter changes about 3 or 4 times in a billion per generation (López-Cortegano et al. 2026). The rate of a visible change in one gene is a different number, and we give none.</p>
<p>The rates in this mission are made up and very high, so that you can see something happen.</p>
<p><b>On a farm.</b> Breeders cannot wait for mutation. They work mostly with the variation that their flocks already carry.</p>`,
    `<p>ในไก่ ดีเอ็นเอตำแหน่งหนึ่งเปลี่ยนประมาณ 3 ถึง 4 ครั้งในพันล้านต่อรุ่น (López-Cortegano และคณะ 2026) ส่วนอัตราการเปลี่ยนที่เห็นได้ของยีนหนึ่งยีนเป็นอีกตัวเลข เราจึงไม่ระบุ</p>
<p>อัตราในภารกิจนี้สมมติให้สูงมาก เพื่อให้เห็นผลได้</p>
<p><b>ในฟาร์ม</b> นักปรับปรุงพันธุ์รอการกลายไม่ได้ จึงใช้ความหลากหลายที่ฝูงมีอยู่แล้วเป็นหลัก</p>`),
  feathersame: t(
    `<p><i>F</i> from genotypes measures a shortage of heterozygotes. <i>F</i> from a pedigree is the chance that two alleles descend from one ancestral copy. They agree on average, not flock by flock.</p>
<p><b>On a farm.</b> In one White Leghorn study, each 10% more inbreeding went with about 6 to 7% lower hatchability and about 3% lower production (Flock et al. 1991). Lines differ a lot (Sewalem et al. 1999). Livestock in general shows such losses (Doekes et al. 2021).</p>
<p>Records of parents and exchange of breeding birds help a small native flock avoid close matings.</p>`,
    `<p><i>F</i> จากจีโนไทป์วัดการขาดของเฮเทอโรไซโกต ส่วน <i>F</i> จากพันธุ์ประวัติคือโอกาสที่สองแอลลีลสืบมาจากแอลลีลบรรพบุรุษชุดเดียวกัน สองค่านี้ตรงกันโดยเฉลี่ย ไม่ใช่ทุกฝูง</p>
<p><b>ในฟาร์ม</b> การศึกษาไก่ White Leghorn ชิ้นหนึ่งพบว่า เลือดชิดเพิ่มขึ้นทุก 10% สัมพันธ์กับอัตราการฟักลดลงราว 6 ถึง 7% และผลผลิตลดลงราว 3% (Flock และคณะ 1991) แต่ละสายพันธุ์ต่างกันมาก (Sewalem และคณะ 1999) ปศุสัตว์โดยทั่วไปก็พบความเสียหายแบบนี้ (Doekes และคณะ 2021)</p>
<p>การจดพ่อแม่และการแลกเปลี่ยนพ่อแม่พันธุ์ช่วยให้ไก่พื้นเมืองฝูงเล็กเลี่ยงการผสมในญาติใกล้ชิดได้</p>`),
  few: t(
    `<p>With unequal sexes, <i>N</i><sub>e</sub> = 4<i>N</i><sub>m</sub><i>N</i><sub>f</sub> / (<i>N</i><sub>m</sub> + <i>N</i><sub>f</sub>) (Wright 1931). The formula assumes equal chances within each sex and a constant flock.</p>
<p>FAO (2013) gives an <i>N</i><sub>e</sub> of 50 as a short term goal for conservation programmes, and advises \u0394<i>F</i> of 1% or less for breeds at high risk.</p>
<p><b>On a farm.</b> Keeping more roosters, and giving each a similar number of chicks, slows inbreeding in a conservation flock of Thai native chickens.</p>`,
    `<p>เมื่อสองเพศไม่เท่ากัน <i>N</i><sub>e</sub> = 4<i>N</i><sub>m</sub><i>N</i><sub>f</sub> / (<i>N</i><sub>m</sub> + <i>N</i><sub>f</sub>) (Wright 1931) สูตรนี้สมมติว่าไก่เพศเดียวกันมีโอกาสให้ลูกเท่ากัน และขนาดฝูงคงที่</p>
<p>FAO (2013) ให้ <i>N</i><sub>e</sub> เท่ากับ 50 เป็นเป้าระยะสั้นของโครงการอนุรักษ์ และแนะนำ \u0394<i>F</i> ไม่เกิน 1% สำหรับพันธุ์ที่เสี่ยงสูง</p>
<p><b>ในฟาร์ม</b> การเลี้ยงพ่อไก่ให้มากขึ้น และให้แต่ละตัวมีลูกใกล้เคียงกัน ช่วยชะลอเลือดชิดในฝูงอนุรักษ์ไก่พื้นเมืองไทย</p>`),
  detective: t(
    `<p>Different causes can give the same counts. Change over time, repeated runs, and chicks against adults tell more than one census (Waples 2015).</p>
<p><b>On a farm.</b> Before you name a cause, ask for the records: how many birds bred, which birds came in, which chicks died, and how pairs were chosen.</p>`,
    `<p>สาเหตุต่างกันอาจให้จำนวนเหมือนกันได้ การเปลี่ยนตามเวลา การทดลองซ้ำ และการเทียบลูกไก่กับไก่โต บอกได้มากกว่าการนับครั้งเดียว (Waples 2015)</p>
<p><b>ในฟาร์ม</b> ก่อนสรุปสาเหตุ ให้ถามข้อมูลก่อน มีพ่อแม่พันธุ์กี่ตัว มีไก่จากไหนเข้ามา ลูกไก่ตายแบบไหน และจับคู่กันอย่างไร</p>`),
};

// One page per mission, headed by the mission's title: { missionId: {en, th} }
export const whyPages = Object.fromEntries(missions.map(m => [m.id,
  t(`<h3>${m.title.en}</h3>${pages[m.id].en}`, `<h3>${m.title.th}</h3>${pages[m.id].th}`)]));

const term = (id, en, th, den, dth) => ({ id, term: t(en, th), def: t(den, dth) });
export const glossary = [
  term('gene', 'Gene', 'ยีน', 'A stretch of DNA that affects a trait.', 'ช่วงของดีเอ็นเอที่มีผลต่อลักษณะ'),
  term('locus', 'Locus', 'โลคัส', 'The place of a gene on a chromosome.', 'ตำแหน่งของยีนบนโครโมโซม'),
  term('allele', 'Allele', 'แอลลีล', 'One version of a gene. Here <i>Bl</i> and <i>bl</i><sup>+</sup>.', 'รูปแบบหนึ่งของยีน ในเกมคือ <i>Bl</i> และ <i>bl</i><sup>+</sup>'),
  term('genotype', 'Genotype', 'จีโนไทป์', 'The pair of alleles that a bird carries.', 'คู่แอลลีลที่ไก่ตัวหนึ่งมี'),
  term('phenotype', 'Phenotype', 'ฟีโนไทป์', 'What you can see or measure, such as plumage color.', 'ลักษณะที่เห็นหรือวัดได้ เช่น สีขน'),
  term('incomplete', 'Incomplete dominance', 'การข่มแบบไม่สมบูรณ์', 'The heterozygote looks different from both homozygotes.', 'เฮเทอโรไซโกตมีลักษณะต่างจากฮอมอไซโกตทั้งสองแบบ'),
  term('homozygote', 'Homozygote', 'ฮอมอไซโกต', 'A bird with two copies of the same allele.', 'ไก่ที่มีแอลลีลเหมือนกันสองชุด'),
  term('heterozygote', 'Heterozygote', 'เฮเทอโรไซโกต', 'A bird with two different alleles.', 'ไก่ที่มีแอลลีลต่างกันสองชุด'),
  term('allelefreq', 'Allele frequency', 'ความถี่แอลลีล', 'The share of one allele among all allele copies.', 'สัดส่วนของแอลลีลหนึ่งจากแอลลีลทั้งหมด'),
  term('genofreq', 'Genotype frequency', 'ความถี่จีโนไทป์', 'The share of birds with one genotype.', 'สัดส่วนของไก่ที่มีจีโนไทป์หนึ่ง'),
  term('hwe', 'Hardy-Weinberg equilibrium', 'สมดุลฮาร์ดี-ไวน์เบิร์ก', 'A model state: allele frequencies stay, and genotypes are <i>q</i><sup>2</sup>, 2<i>pq</i>, <i>p</i><sup>2</sup>.', 'สภาวะตามแบบจำลองที่ความถี่แอลลีลคงที่ และจีโนไทป์เป็น <i>q</i><sup>2</sup>, 2<i>pq</i>, <i>p</i><sup>2</sup>'),
  term('chisq', 'Chi-square test', 'การทดสอบไคสแควร์', 'Compares observed counts with expected counts.', 'เทียบจำนวนที่สังเกตได้กับจำนวนที่คาดหวัง'),
  term('drift', 'Genetic drift', 'การเปลี่ยนความถี่ยีนแบบสุ่ม (genetic drift)', 'Change in allele frequency by chance.', 'การเปลี่ยนความถี่แอลลีลโดยความบังเอิญ'),
  term('fixation', 'Fixation', 'แอลลีลถูกตรึง (fixation)', 'One allele is the only one left at the locus.', 'เหลือแอลลีลเดียวที่โลคัสนั้น'),
  term('selection', 'Selection', 'การคัดเลือก', 'Genotypes differ in survival or breeding.', 'จีโนไทป์ต่างกันในการรอดหรือการให้ลูก'),
  term('fitness', 'Fitness', 'ค่าความเหมาะสม (fitness)', 'How well a genotype passes on alleles, compared with others.', 'ความสามารถของจีโนไทป์ในการส่งต่อแอลลีลเมื่อเทียบกับแบบอื่น'),
  term('flow', 'Gene flow', 'การไหลของยีน (gene flow)', 'Alleles move between flocks with birds or their gametes.', 'แอลลีลย้ายระหว่างฝูงไปกับตัวไก่หรือเซลล์สืบพันธุ์'),
  term('mutation', 'Mutation', 'การกลาย', 'A change in DNA that can make a new allele.', 'การเปลี่ยนแปลงของดีเอ็นเอซึ่งอาจเกิดแอลลีลใหม่'),
  term('random', 'Random mating', 'การผสมพันธุ์แบบสุ่ม', 'Mates are paired without regard to this gene.', 'การจับคู่โดยไม่ขึ้นกับยีนที่สนใจ'),
  term('inbreeding', 'Inbreeding', 'การผสมเลือดชิด', 'Mating between relatives.', 'การผสมระหว่างญาติ'),
  term('f', 'Inbreeding coefficient (F)', 'อัตราเลือดชิด (F)', 'The chance that two alleles of a bird come from one ancestral copy.', 'โอกาสที่สองแอลลีลของไก่สืบมาจากแอลลีลบรรพบุรุษชุดเดียวกัน'),
  term('ne', 'Effective population size (<i>N</i><sub>e</sub>)', 'ขนาดประชากรประสิทธิผล (Ne)', 'The size of an ideal flock that would drift as much as this one.', 'ขนาดของฝูงในอุดมคติที่เกิดดริฟต์เท่ากับฝูงจริง'),
  term('wahlund', 'Wahlund effect', 'ปรากฏการณ์วาห์ลุนด์', 'Too few heterozygotes when different groups are counted together.', 'เฮเทอโรไซโกตน้อยกว่าคาดเมื่อนับกลุ่มที่ต่างกันรวมกัน'),
];

export const assumptions = [
  { id: 'selection', mission: 'hawk', name: t('No selection', 'ไม่มีการคัดเลือก'),
    breaks: t('Genotypes differ in survival or breeding, as with the hawk.', 'จีโนไทป์รอดหรือให้ลูกไม่เท่ากัน เช่น ถูกเหยี่ยวเลือกจับ') },
  { id: 'mutation', mission: 'feather', name: t('No mutation', 'ไม่มีการกลาย'),
    breaks: t('One allele changes into the other. The effect on <i>p</i> is usually very slow.', 'แอลลีลหนึ่งกลายเป็นอีกแบบ โดยทั่วไปเปลี่ยน <i>p</i> ช้ามาก') },
  { id: 'migration', mission: 'rooster', name: t('No migration', 'ไม่มีการย้ายเข้าออก'),
    breaks: t('Birds arrive from a flock with another <i>p</i>.', 'มีไก่จากฝูงที่ <i>p</i> ต่างกันเข้ามา') },
  { id: 'large', mission: 'flood', name: t('A very large population', 'ประชากรมีขนาดใหญ่มาก'),
    breaks: t('In a small flock, or with very few roosters, chance moves <i>p</i> (genetic drift).', 'ฝูงเล็ก หรือมีพ่อไก่น้อยมาก ความบังเอิญทำให้ <i>p</i> เปลี่ยน (genetic drift)') },
  { id: 'random', mission: 'feathersame', name: t('Random mating', 'การผสมพันธุ์แบบสุ่ม'),
    breaks: t('Birds choose mates by color, or relatives mate. Genotype frequencies change, <i>p</i> need not.', 'ไก่เลือกคู่ตามสี หรือญาติผสมกัน ความถี่จีโนไทป์เปลี่ยน แต่ <i>p</i> ไม่จำเป็นต้องเปลี่ยน') },
];

// Each entry is cited in a why page or in "about". key = the name used in the text.
const ref = (key, text, doi, url) => ({ key, text, doi: doi || null, url: doi ? `https://doi.org/${doi}` : url });
export const references = [
  ref('Andrews', 'Andrews TM, Price RM, Mead LS, et al. (2012). Biology undergraduates\u2019 misconceptions about genetic drift. CBE Life Sciences Education 11(3): 248.', '10.1187/cbe.11-12-0107'),
  ref('Bestman', 'Bestman M, Bikker-Ouwejan J. (2020). Predation in organic and free-range egg production. Animals 10(2): 177.', '10.3390/ani10020177'),
  ref('Campo', 'Campo JL, Alvarez C. (1991). Further study on the plumage pattern of the Blue Andalusian breed. Poultry Science 70(1): 1.', '10.3382/ps.0700001'),
  ref('Castle', 'Castle WE. (1903). The laws of heredity of Galton and Mendel, and some laws governing race improvement by selection. Proceedings of the American Academy of Arts and Sciences 39(8): 223.', '10.2307/20021870'),
  ref('Meeûs', 'De Meeûs T. (2018). Revisiting FIS, FST, Wahlund effects, and null alleles. Journal of Heredity 109(4): 446.', '10.1093/jhered/esx106'),
  ref('Doekes', 'Doekes HP, Bijma P, Windig JJ. (2021). How depressing is inbreeding? A meta-analysis of 30 years of research on the effects of inbreeding in livestock. Genes 12(6): 926.', '10.3390/genes12060926'),
  ref('FAO', 'FAO. (2013). In vivo conservation of animal genetic resources. FAO Animal Production and Health Guidelines No. 14. Rome.', null, 'https://www.fao.org/4/i3327e/i3327e.pdf'),
  ref('Felsenstein', 'Felsenstein J. (2019). Theoretical evolutionary genetics. Free online book.', null, 'https://felsenst.github.io/pgbook/pgbook.pdf'),
  ref('Flock', 'Flock DK, Ameli H, Glodek P. (1991). Inbreeding and heterosis effects on quantitative traits in a White Leghorn population under long-term reciprocal recurrent selection. British Poultry Science 32(3): 451.', '10.1080/00071669108417370'),
  ref('Hardy', 'Hardy GH. (1908). Mendelian proportions in a mixed population. Science 28(706): 49.', '10.1126/science.28.706.49'),
  ref('Jones', 'Jones TC, Laughlin TF. (2010). PopGen Fishbowl: a free online simulation model of microevolutionary processes. The American Biology Teacher 72(2): 100.', '10.1525/abt.2010.72.2.9'),
  ref('Kimura', 'Kimura M. (1962). On the probability of fixation of mutant genes in a population. Genetics 47(6): 713.', '10.1093/genetics/47.6.713'),
  ref('Klymkowsky', 'Klymkowsky MW. (2023). Rethinking (again) Hardy-Weinberg and genetic drift in undergraduate biology. Frontiers in Genetics 14: 1199739.', '10.3389/fgene.2023.1199739'),
  ref('Lippincott', 'Lippincott WA. (1918). The case of the Blue Andalusian. The American Naturalist 52(614): 95.', '10.1086/279658'),
  ref('Lippincott', 'Lippincott WA. (1921). Further data on the inheritance of blue in poultry. The American Naturalist 55(639): 289.', '10.1086/279815'),
  ref('López-Cortegano', 'López-Cortegano E, Sosa-Madrid BS, Kranis A. (2026). The rate and spectrum of germline mutations in chicken from a commercial pedigree line. Genetics Selection Evolution 58(1).', '10.1186/s12711-026-01085-2'),
  ref('Mayo', 'Mayo O. (2008). A century of Hardy-Weinberg equilibrium. Twin Research and Human Genetics 11(3): 249.', '10.1375/twin.11.3.249'),
  ref('Minvielle', 'Minvielle F, Bed\u2019hom B, Coville JL, et al. (2010). The "silver" Japanese quail and the MITF gene: causal mutation, associated traits and homology with the "blue" chicken plumage. BMC Genetics 11: 15.', '10.1186/1471-2156-11-15'),
  ref('Pham', 'Pham MH, Berthouly-Salazar C, Tran XH, et al. (2013). Genetic diversity of Vietnamese domestic chicken populations as decision-making support for conservation strategies. Animal Genetics 44(5): 509.', '10.1111/age.12045'),
  ref('Sewalem', 'Sewalem A, Johansson K, Wilhelmson M, Lillpers K. (1999). Inbreeding and inbreeding depression on reproduction and production traits of White Leghorn lines selected for egg production traits. British Poultry Science 40(2): 203.', '10.1080/00071669987601'),
  ref('Smith', 'Smith LT. (1969). On the allelism of blue plumage and dominant white. Poultry Science 48(1): 346.', '10.3382/ps.0480346'),
  ref('Stark', 'Stark AE. (2006). A clarification of the Hardy-Weinberg law. Genetics 174(3): 1695.', '10.1534/genetics.106.057042'),
  ref('Wahlund', 'Wahlund S. (1928). Zusammensetzung von Populationen und Korrelationserscheinungen vom Standpunkt der Vererbungslehre aus betrachtet. Hereditas 11(1): 65.', '10.1111/j.1601-5223.1928.tb02483.x'),
  ref('Waples', 'Waples RS. (2015). Testing for Hardy-Weinberg proportions: have we lost the plot? Journal of Heredity 106(1): 1.', '10.1093/jhered/esu062'),
  ref('Weinberg', 'Weinberg W. (1908). Über den Nachweis der Vererbung beim Menschen. Jahreshefte des Vereins für vaterländische Naturkunde in Württemberg 64: 369.', null, null),
  ref('Wigginton', 'Wigginton JE, Cutler DJ, Abecasis GR. (2005). A note on exact tests of Hardy-Weinberg equilibrium. American Journal of Human Genetics 76(5): 887.', '10.1086/429864'),
  ref('Wright', 'Wright S. (1931). Evolution in Mendelian populations. Genetics 16(2): 97.', '10.1093/genetics/16.2.97'),
  ref('Wright', 'Wright S. (1937). The distribution of gene frequencies in populations. Science 85(2212): 504.', '10.1126/science.85.2212.504'),
  ref('Wu', 'Wu MY, Forcina G, Low GW, et al. (2023). Historic samples reveal loss of wild genotype through domestic chicken introgression during the Anthropocene. PLoS Genetics 19(1): e1010551.', '10.1371/journal.pgen.1010551'),
];

export const aboutSeal = 'about/seal.jpeg';

export const about = t(
  `<p>Made by Asst. Prof. Pawat Seritrakul, Faculty of Animal Sciences and Agricultural Technology, Silpakorn University, with Claude.</p>
<p>The idea comes from PopGen Fishbowl (Jones and Laughlin 2010). The ceramic birds and the sounds are shared with his game Chicken &amp; Egg.</p>
<p><b>Music and sound.</b> "Quiet Porcelain", by Pawat Seritrakul with Google Flow (Lyria). Bird calls are CC0 recordings, other sounds are computer made. Full credits: <a href="audio/CREDITS.txt" target="_blank" rel="noopener">audio/CREDITS.txt</a>.</p>
<p><b>What the model simplifies.</b></p>
<ul>
<li>Generations do not overlap.</li>
<li>The flock size is held constant, except just after a flood.</li>
<li>Only one gene is followed, on an autosome.</li>
<li>In large flocks the screen shows only a sample of the birds. Counts use all of them.</li>
<li>Survival and mutation numbers are invented for the exercises.</li>
<li>All birds are plain black based. Chicks show their color at once. Real down color can be harder to judge.</li>
</ul>`,
  `<p>จัดทำโดย ผศ.ดร.ภวัต เสรีตระกูล คณะสัตวศาสตร์และเทคโนโลยีการเกษตร มหาวิทยาลัยศิลปากร ร่วมกับ Claude</p>
<p>ได้แนวคิดจาก PopGen Fishbowl (Jones และ Laughlin 2010) ไก่เซรามิกและเสียงใช้ร่วมกับเกม Chicken &amp; Egg ของผู้จัดทำ</p>
<p><b>ดนตรีและเสียง</b> เพลง "Quiet Porcelain" โดย ภวัต เสรีตระกูล ทำด้วย Google Flow (Lyria) เสียงไก่เป็นเสียงบันทึกแบบ CC0 เสียงอื่นสร้างด้วยคอมพิวเตอร์ เครดิตทั้งหมดอยู่ที่ <a href="audio/CREDITS.txt" target="_blank" rel="noopener">audio/CREDITS.txt</a></p>
<p><b>สิ่งที่แบบจำลองทำให้ง่ายลง</b></p>
<ul>
<li>รุ่นไม่ซ้อนกัน</li>
<li>ขนาดฝูงคงที่ ยกเว้นช่วงหลังน้ำท่วม</li>
<li>ติดตามยีนเดียว ซึ่งอยู่บนออโตโซม</li>
<li>ฝูงใหญ่จะแสดงไก่บนจอเพียงตัวอย่างหนึ่ง แต่การนับใช้ไก่ทุกตัว</li>
<li>ตัวเลขการรอดและอัตราการกลายสมมติขึ้นเพื่อฝึก</li>
<li>ไก่ทุกตัวมีพื้นสีดำเรียบ ลูกไก่เห็นสีได้ทันที แต่ของจริงสีขนอุยอาจแยกยากกว่า</li>
</ul>`);
