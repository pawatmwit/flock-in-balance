// Every word of the shell, in English and Thai.
import { state } from './ui/store.js';

const S = {
  title: ['Flock in Balance', 'ฝูงไก่ในสมดุล'],
  coverLine: ['Breed a flock of chickens and find out what changes its genes, and what does not.', 'เพาะเลี้ยงฝูงไก่ แล้วดูว่าอะไรทำให้ยีนในฝูงเปลี่ยน และอะไรไม่ทำให้เปลี่ยน'],
  loading: ['Loading the flock', 'กำลังโหลดฝูงไก่'],
  ready: ['The flock is ready', 'ฝูงไก่พร้อมแล้ว'],
  flatMode: ['3D is not available here. A flat view of the flock is used instead.', 'อุปกรณ์นี้แสดงภาพ 3 มิติไม่ได้ จึงใช้ภาพฝูงไก่แบบแบนแทน'],
  missions: ['Missions', 'ภารกิจ'], freeLab: ['Free lab', 'ห้องทดลองอิสระ'], about: ['About', 'เกี่ยวกับ'],
  result: ['Result file', 'ไฟล์ผลภารกิจ'], otherLang: ['ไทย', 'EN'], langLabel: ['เปลี่ยนเป็นภาษาไทย', 'Switch to English'],
  back: ['Back', 'กลับ'], home: ['Title page', 'หน้าแรก'], close: ['Close', 'ปิด'], next: ['Next', 'ต่อไป'], forward: ['Forward', 'ถัดไป'],
  listIntro: ['Open any mission at any time. The {n} marked "one hour class" fit a single class period.', 'เลือกทำภารกิจใดก่อนก็ได้ {n} ภารกิจที่มีป้าย "ชั่วโมงเรียน" ทำได้ครบในหนึ่งคาบ'],
  core: ['one hour class', 'ชั่วโมงเรียน'], minutes: ['min', 'นาที'], done: ['Done', 'ทำแล้ว'], started: ['Started', 'เริ่มแล้ว'], points: ['points', 'คะแนน'],
  mission: ['Mission', 'ภารกิจ'], controls: ['Controls', 'ปรับค่า'], square: ['Square', 'ตาราง'], graph: ['Graph', 'กราฟ'], test: ['Test', 'ทดสอบ'], fne: ['F and Ne', 'F และ Ne'],
  fold: ['Hide the data card', 'ซ่อนการ์ดข้อมูล'], unfold: ['Show the data card', 'แสดงการ์ดข้อมูล'],
  free: ['Free', 'เดิน'], rows: ['Rows', 'แถว'], squareBtn: ['Square', 'ตาราง'],
  freeLong: ['Birds walk freely', 'ให้ไก่เดินอิสระ'], rowsLong: ['Birds stand in rows by color', 'ให้ไก่ยืนเป็นแถวตามสี'], squareLong: ['Birds stand on the Hardy-Weinberg square', 'ให้ไก่ยืนบนตารางฮาร์ดี-ไวน์เบิร์ก'],
  nextGen: ['Next generation', 'รุ่นต่อไป'], nextShort: ['Next', 'รุ่นต่อไป'],
  sound: ['Sound', 'เสียง'], sfx: ['Sound effects', 'เสียงประกอบ'], music: ['Music', 'ดนตรี'], big: ['Big text', 'ตัวอักษรใหญ่'], help: ['Keys', 'ปุ่มลัด'], more: ['More', 'เพิ่มเติม'], language: ['Language', 'ภาษา'],
  shown: ['{shown} of {total} birds shown', 'แสดงไก่ {shown} จาก {total} ตัว'],
  genShort: ['Generation {g}', 'รุ่นที่ {g}'],

  black: ['black', 'ดำ'], blue: ['blue', 'เทาฟ้า'], splash: ['splash', 'สแปลช'],
  female: ['hen', 'แม่ไก่'], male: ['rooster', 'พ่อไก่'],
  yourTurn: ['your turn', 'ให้คุณคิด'],
  covered: ['Your turn first. This appears after your answer.', 'ลองคิดก่อน แล้วข้อมูลจะปรากฏหลังส่งคำตอบ'],
  adult: ['Adults', 'ตัวโต'], hatch: ['At hatch', 'แรกฟัก'], census: ['Counting', 'นับเมื่อ'],
  noHatch: ['The founders were brought in as adults. Run one generation to count chicks.', 'ไก่รุ่นแรกนำเข้ามาตอนโตแล้ว ให้เลี้ยงต่อหนึ่งรุ่นจึงจะนับลูกไก่ได้'],
  expected: ['expected', 'ค่าคาดหวัง'], observed: ['observed', 'ที่นับได้'], obsShort: ['Observed O', 'ที่นับได้ O'], expShort: ['Expected E', 'คาดหวัง E'],
  genotype: ['Genotype', 'จีโนไทป์'], colour: ['Color', 'สี'], total: ['Total', 'รวม'],
  obsExp: ['Observed and expected', 'ที่นับได้เทียบกับที่คาดหวัง'],
  squareAlt: ['Hardy-Weinberg square with sides p and q', 'ตารางฮาร์ดี-ไวน์เบิร์ก ด้านยาว p และ q'],
  generation: ['generation', 'รุ่น'], freqP: ['p, frequency of Bl', 'p ความถี่ของแอลลีล Bl'],
  shares: ['Show the three colors', 'แสดงสัดส่วนทั้งสามสี'], theory: ['Theory line', 'เส้นตามทฤษฎี'], ghosts: ['replicate flocks', 'ฝูงจำลองซ้ำ'], events: ['event', 'เหตุการณ์'],
  graphAlt: ['Graph of p over generations', 'กราฟค่า p ในแต่ละรุ่น'],
  df: ['Degrees of freedom', 'องศาอิสระ (df)'], crit: ['Critical value', 'ค่าวิกฤต'], pvalue: ['P value', 'ค่า P (P value)'],
  notRejected: ['No evidence against Hardy-Weinberg proportions', 'ยังไม่มีหลักฐานว่าสัดส่วนต่างจากฮาร์ดี-ไวน์เบิร์ก'],
  rejected: ['Evidence against Hardy-Weinberg proportions (5 % level)', 'มีหลักฐานว่าสัดส่วนต่างจากฮาร์ดี-ไวน์เบิร์ก (ระดับ 0.05)'],
  smallWarn: ['No verdict: an expected number is below 5, so the chi-square test is not valid here.', 'ไม่ตัดสินผล เพราะมีค่าคาดหวังต่ำกว่า 5 การทดสอบไคสแควร์จึงใช้ไม่ได้ในกรณีนี้'],
  fixedWarn: ['Only one allele is left in this count, so there is nothing to test.', 'เหลือแอลลีลเพียงแบบเดียว จึงไม่มีอะไรให้ทดสอบ'],
  testNote: ['This tests genotype proportions, not whether p is changing.', 'การทดสอบนี้ดูสัดส่วนจีโนไทป์ ไม่ได้ดูว่า p กำลังเปลี่ยนหรือไม่'],
  pHat: ['p is estimated from these counts.', 'ความถี่ p ประมาณจากจำนวนที่นับได้ชุดนี้'],
  hobs: ['Observed heterozygosity, Hobs', 'สัดส่วนเฮเทอโรไซโกตที่นับได้ Hobs'], hexp: ['Expected, Hexp = 2pq', 'ค่าคาดหวัง Hexp = 2pq'],
  fcolour: ['F = 1 − Hobs / Hexp', 'F = 1 − Hobs / Hexp'], fped: ['Mean F from the pedigree', 'ค่า F เฉลี่ยจากพันธุ์ประวัติ'],
  fpedNone: ['not tracked in a flock this large', 'ไม่ได้ติดตามเมื่อฝูงใหญ่ขนาดนี้'],
  neTitle: ['Effective population size', 'ขนาดประชากรประสิทธิผล (Ne)'], dfTitle: ['Expected rise in inbreeding each generation', 'การเพิ่มขึ้นของเลือดชิดที่คาดหวังต่อรุ่น'],
  roostersHens: ['{m} roosters and {f} hens', 'พ่อไก่ {m} ตัว แม่ไก่ {f} ตัว'],
  neFamily: ['The Ne formula assumes random mating. It does not apply to these brother and sister pens.', 'สูตร Ne ใช้กับการผสมพันธุ์แบบสุ่ม จึงใช้กับคอกพี่น้องเหล่านี้ไม่ได้'],
  neNote: ['This formula counts only the unequal numbers of roosters and hens.', 'สูตรนี้คิดเฉพาะผลจากจำนวนพ่อไก่และแม่ไก่ที่ไม่เท่ากัน'],

  fromDam: ['allele from the dam', 'แอลลีลจากแม่'], fromSire: ['allele from the sire', 'แอลลีลจากพ่อ'],
  parents: ['parents', 'พ่อแม่'], dam: ['dam', 'แม่'], sire: ['sire', 'พ่อ'], founder: ['not recorded', 'ไม่มีบันทึก'],
  pedF: ['pedigree F', 'F จากพันธุ์ประวัติ'], migrant: ['Came from the neighbor.', 'มาจากฟาร์มเพื่อนบ้าน'], mutant: ['Carries a new mutation.', 'มีการกลายพันธุ์ใหม่'],
  genoWord: ['genotype', 'จีโนไทป์'], sex: ['sex', 'เพศ'],

  hint: ['Hint', 'คำใบ้'], check: ['Check', 'ตรวจคำตอบ'], answer: ['Answer', 'คำตอบ'], yourAnswer: ['Your answer', 'คำตอบของคุณ'], correctIs: ['The answer is', 'คำตอบคือ'],
  right: ['That is right.', 'ถูกต้อง'], again: ['Not yet. Try once more, for half the points.', 'ยังไม่ใช่ ลองอีกครั้ง จะได้ครึ่งคะแนน'],
  shownNow: ['Not this time. Here is the answer.', 'ครั้งนี้ยังไม่ถูก ดูคำตอบด้านล่างได้เลย'],
  needNumber: ['Type a number first.', 'พิมพ์ตัวเลขก่อน'], needChoice: ['Choose one first.', 'เลือกหนึ่งข้อก่อน'],
  recorded: ['Your prediction is recorded. It is not graded.', 'บันทึกคำทำนายแล้ว ข้อนี้ไม่คิดคะแนน'],
  fraction: ['Write it as a fraction of 1, for example 0.25.', 'ตอบเป็นทศนิยมของ 1 เช่น 0.25'],
  running: ['Breeding the next generation', 'กำลังเลี้ยงรุ่นต่อไป'],
  fiveIntro: ['Hardy-Weinberg rests on five assumptions. Each has a mission that breaks it.', 'กฎฮาร์ดี-ไวน์เบิร์กตั้งอยู่บนข้อสมมติห้าข้อ แต่ละข้อมีภารกิจที่ลองทำให้ข้อนั้นไม่เป็นจริง'],
  fiveTitle: ['The five assumptions', 'ข้อสมมติห้าข้อ'],
  resume: ['Continue at step {n}', 'ทำต่อที่ขั้น {n}'], resumeNote: ['Your answers are saved. The flock is rebuilt as you left it.', 'คำตอบของคุณถูกบันทึกไว้แล้ว ฝูงไก่จะถูกสร้างกลับมาเหมือนเดิม'],
  backToStep: ['Continue', 'ทำภารกิจต่อ'],
  readMore: ['Read more', 'อ่านเพิ่ม'],
  whyTitle: ['Why?', 'ทำไมจึงเป็นเช่นนั้น'], takeaway: ['To take home', 'สิ่งที่ควรจำ'], score: ['Your score', 'คะแนนของคุณ'],
  nextMission: ['Next mission', 'ภารกิจต่อไป'], toList: ['All missions', 'ภารกิจทั้งหมด'], again2: ['Read from the start', 'อ่านใหม่ตั้งแต่ต้น'],
  reopened: ['You have answered this one. Your first result is kept.', 'คุณตอบข้อนี้แล้ว ระบบเก็บผลครั้งแรกไว้'],

  whoTitle: ['Who is playing?', 'ใครกำลังเล่น'],
  whoLine: ['Your student ID sets your own numbers, and your name goes on the result file. It stays on this device.', 'รหัสนักศึกษาใช้สร้างตัวเลขเฉพาะของคุณ และชื่อจะอยู่ในไฟล์ผลภารกิจ ข้อมูลเก็บไว้ในเครื่องนี้เท่านั้น'],
  name: ['Name', 'ชื่อ นามสกุล'], sid: ['Student ID', 'รหัสนักศึกษา'], group: ['Group', 'กลุ่มเรียน'],
  saveStart: ['Save and start', 'บันทึกและเริ่ม'], skip: ['Play without a name', 'เล่นโดยไม่ใส่ชื่อ'],
  resultIntro: ['Save this page as a PDF and send it to your teacher in Teams.', 'บันทึกหน้านี้เป็น PDF แล้วส่งให้อาจารย์ใน Teams'],
  savePdf: ['Save as PDF', 'บันทึกเป็น PDF'], copyText: ['Copy as text', 'คัดลอกเป็นข้อความ'], copied: ['Copied', 'คัดลอกแล้ว'],
  copyFail: ['Copying was blocked. Select the text below and copy it.', 'คัดลอกไม่ได้ ให้เลือกข้อความด้านล่างแล้วคัดลอกเอง'],
  saved: ['The file was saved.', 'บันทึกไฟล์แล้ว'], saveFail: ['The file could not be saved here. Use Copy as text.', 'บันทึกไฟล์ที่นี่ไม่ได้ ให้ใช้คัดลอกเป็นข้อความ'],
  editWho: ['Edit name and ID', 'แก้ชื่อและรหัส'], clearAll: ['Clear my name and progress', 'ลบชื่อและความก้าวหน้า'],
  clearSure: ['Press again to clear everything', 'กดอีกครั้งเพื่อลบทั้งหมด'],
  date: ['Date', 'วันที่'], seed: ['Seed code', 'รหัสสุ่ม'], checkCode: ['Check code', 'รหัสตรวจสอบ'], tries: ['tries: {n}', 'ตอบ {n} ครั้ง'],
  repeat: ['For the teacher. To repeat these numbers, press "Clear my name and progress", then start a mission and type {seed} as the student ID.', 'สำหรับอาจารย์ หากต้องการตัวเลขชุดเดียวกับนักศึกษาคนนี้ ให้กด "ลบชื่อและความก้าวหน้า" แล้วเริ่มภารกิจ โดยพิมพ์ {seed} ในช่องรหัสนักศึกษา'],
  prediction: ['prediction', 'คำทำนาย'], notStarted: ['not started', 'ยังไม่ได้ทำ'], correct: ['correct value', 'ค่าที่ถูก'], question: ['question', 'คำถาม'],

  newFlock: ['New flock', 'ฝูงใหม่'], run10: ['Run 10', 'เลี้ยง 10 รุ่น'], run50: ['Run 50', 'เลี้ยง 50 รุ่น'], playB: ['Play', 'เล่น'], pauseB: ['Pause', 'หยุด'], speed: ['Speed', 'ความเร็ว'],
  slow: ['slow', 'ช้า'], medium: ['medium', 'ปานกลาง'], fast: ['fast', 'เร็ว'],
  reps: ['10 replicate flocks', 'จำลอง 10 ฝูง'], clearReps: ['Clear lines', 'ลบเส้นจำลอง'], flood: ['Flood', 'น้ำท่วม'], survivors: ['Survivors of a flood', 'จำนวนไก่ที่รอดจากน้ำท่วม'], reset: ['Reset', 'ตั้งค่าใหม่'],
  presets: ['Presets', 'ชุดค่าสำเร็จรูป'], choose: ['Choose a preset', 'เลือกชุดค่า'],
  labIntro: ['Hardy-Weinberg rests on five assumptions. Open one to break it.', 'กฎฮาร์ดี-ไวน์เบิร์กตั้งอยู่บนข้อสมมติห้าข้อ เปิดข้อใดก็ได้เพื่อลองทำให้ข้อนั้นไม่เป็นจริง'],
  labNext: ['Changes act from the next generation. New flock starts again with these settings.', 'ค่าที่ปรับจะมีผลตั้งแต่รุ่นต่อไป กดฝูงใหม่เพื่อเริ่มใหม่ด้วยค่านี้'],
  aSize: ['Very large flock', 'ฝูงมีขนาดใหญ่มาก'], aSel: ['No selection', 'ไม่มีการคัดเลือก'], aMut: ['No mutation', 'ไม่มีการกลาย'], aMig: ['No migration', 'ไม่มีการย้ายเข้าออก'], aMate: ['Random mating', 'ผสมพันธุ์แบบสุ่ม'],
  kept: ['kept', 'เป็นจริง'], nearly: ['nearly kept', 'เกือบเป็นจริง'], broken: ['broken', 'ไม่เป็นจริง'],
  driftNote: ['Every real flock has some drift. It fades as Ne grows.', 'ฝูงจริงทุกฝูงมีการเปลี่ยนแปลงโดยบังเอิญบ้าง และจะน้อยลงเมื่อ Ne ใหญ่ขึ้น'],
  extinct: ['No chick could survive, so the old birds stay.', 'ไม่มีลูกไก่รอดได้ ไก่ชุดเดิมจึงยังอยู่'],
  genLimit: ['Stopped after 2000 generations. Make a new flock to go on.', 'หยุดที่ 2000 รุ่น กดฝูงใหม่เพื่อทดลองต่อ'],

  c_p0: ['Starting p (new flock)', 'ค่า p เริ่มต้น (ฝูงใหม่)'], c_N: ['Flock size N', 'ขนาดฝูง N'], c_roosters: ['Roosters', 'จำนวนพ่อไก่'],
  c_w0: ['Survival of black chicks', 'การรอดของลูกไก่สีดำ'], c_w1: ['Survival of blue chicks', 'การรอดของลูกไก่สีเทาฟ้า'], c_w2: ['Survival of splash chicks', 'การรอดของลูกไก่สแปลช'],
  c_u: ['Mutation bl⁺ to Bl, per gene copy', 'การกลายจาก bl⁺ เป็น Bl ต่อยีนหนึ่งชุด'], c_v: ['Mutation Bl to bl⁺, per gene copy', 'การกลายจาก Bl เป็น bl⁺ ต่อยีนหนึ่งชุด'],
  c_m: ['Share of birds from the neighbor each generation', 'สัดส่วนไก่จากเพื่อนบ้านในแต่ละรุ่น'], c_pm: ['p in the neighbor\'s flock', 'ค่า p ของฝูงเพื่อนบ้าน'],
  c_mating: ['Mating', 'รูปแบบการผสม'], c_strength: ['How often a hen takes her own color', 'โอกาสที่แม่ไก่เลือกพ่อไก่สีเดียวกัน'],
  mRandom: ['Random', 'สุ่ม'], mColour: ['Same color', 'สีเดียวกัน'], mFamily: ['Brother and sister pens', 'คอกพี่น้อง'],
  familyNote: ['Each pen holds one rooster and one hen, so roosters are half the flock and no birds come from the neighbor.', 'แต่ละคอกมีพ่อไก่หนึ่งตัวและแม่ไก่หนึ่งตัว พ่อไก่จึงเป็นครึ่งฝูง และไม่รับไก่จากเพื่อนบ้าน'],

  pr_balance: ['In balance', 'ฝูงสมดุล'], pr_small: ['Small flock', 'ฝูงเล็ก'], pr_few: ['Few roosters', 'พ่อไก่น้อย'], pr_hawk: ['The hawk', 'เหยี่ยว'], pr_blue: ['Only blue', 'เก็บแต่สีเทาฟ้า'],
  pr_nb: ['Neighbor\'s roosters', 'ไก่จากเพื่อนบ้าน'], pr_colour: ['Same color mating', 'ผสมสีเดียวกัน'], pr_family: ['Brother and sister', 'พี่น้องผสมกัน'], pr_half: ['Half black, half splash', 'ดำครึ่ง สแปลชครึ่ง'],

  keysTitle: ['Keys', 'ปุ่มลัด'], kSpace: ['Next generation, or the next step in a mission', 'รุ่นต่อไป หรือขั้นต่อไปในภารกิจ'], kTabs: ['Data views', 'มุมมองข้อมูล'], kForm: ['Square, rows, free', 'ตาราง แถว เดินอิสระ'], kEsc: ['Close', 'ปิด'],
  aboutTitle: ['About', 'เกี่ยวกับ'], glossary: ['Words used here', 'คำศัพท์'], references: ['Sources', 'แหล่งอ้างอิง'],
  missing: ['This part could not be loaded. Please reload the page.', 'โหลดส่วนนี้ไม่สำเร็จ ลองโหลดหน้าใหม่อีกครั้ง'],
};

// other parts of the game add their own words (js/quant/qstrings.js)
export function addStrings(more) { Object.assign(S, more); }

export function t(key, vars) {
  let s = S[key]?.[state.lang === 'th' ? 1 : 0] ?? key;
  for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}
export const both = key => ({ en: S[key][0], th: S[key][1] });
export const T = o => (o == null ? '' : typeof o === 'string' ? o : o[state.lang] ?? o.en ?? '');
export const alleleHTML = a => (a ? '<i>Bl</i>' : '<i>bl</i><sup>+</sup>');
export const genoHTML = g => [alleleHTML(0) + '/' + alleleHTML(0), alleleHTML(1) + '/' + alleleHTML(0), alleleHTML(1) + '/' + alleleHTML(1)][g];
export const genoText = g => ['bl⁺/bl⁺', 'Bl/bl⁺', 'Bl/Bl'][g];
export const geno = g => t(['black', 'blue', 'splash'][g]);
