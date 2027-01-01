// Words of the quantitative part, in English and Thai. Thai terms follow the glossary of the Class 14 slides.
import { addStrings } from '../strings.js';

addStrings({
  // cover, list, lab
  qLab: ['Selection lab', 'ห้องทดลองคัดเลือกพันธุ์'],
  part1: ['Part 1. One gene in a flock: Hardy-Weinberg', 'ภาค 1 ยีนหนึ่งคู่ในฝูง: ฮาร์ดี-ไวน์เบิร์ก'],
  part2: ['Part 2. Many genes: heritability and selection', 'ภาค 2 ยีนหลายคู่: อัตราพันธุกรรมและการคัดเลือก'],
  part2Intro: ['A new flock of Leung Hang Khao chickens. Body weight and egg number come from many genes plus the environment.', 'ฝูงใหม่เป็นไก่เหลืองหางขาว น้ำหนักตัวและจำนวนไข่ถูกควบคุมด้วยยีนหลายคู่ร่วมกับสิ่งแวดล้อม'],
  // data card
  dist: ['Flock', 'ฝูง'], resp: ['Response', 'การตอบสนอง'], po: ['Parents and chicks', 'พ่อแม่กับลูก'],
  // formations
  line: ['Line up', 'เรียงแถว'], lineLong: ['Birds line up by their value: a living histogram', 'ให้ไก่ยืนเรียงตามค่าของลักษณะ เป็นฮิสโทแกรมที่มีชีวิต'],
  // traits and units
  tr_weight: ['Body weight at 12 weeks', 'น้ำหนักตัวอายุ 12 สัปดาห์'], tr_eggs: ['Eggs laid to 40 weeks', 'จำนวนไข่ถึงอายุ 40 สัปดาห์'],
  u_g: ['g', 'กรัม'], u_eggs: ['eggs', 'ฟอง'],
  byRecord: ['own record', 'บันทึกของตัวเอง'], byGebv: ['genomic value (GEBV)', 'ค่าการผสมพันธุ์จีโนม (GEBV)'],
  rankBy: ['Birds line up by', 'ไก่เรียงตาม'],
  noRecord: ['no record', 'ไม่มีบันทึก'],
  noRecordM: ['Roosters do not lay, so they have no egg record.', 'พ่อไก่ไม่ไข่ จึงไม่มีบันทึกจำนวนไข่'],
  flockMean: ['Flock mean', 'ค่าเฉลี่ยฝูง'], sdWord: ['Standard deviation', 'ส่วนเบี่ยงเบนมาตรฐาน'],
  keptM: ['Roosters kept, mean', 'พ่อไก่ที่คัดไว้ เฉลี่ย'], keptF: ['Hens kept, mean', 'แม่ไก่ที่คัดไว้ เฉลี่ย'],
  parentsMean: ['Parents\u2019 mean', 'ค่าเฉลี่ยพ่อแม่'], Sword: ['Selection differential S', 'ค่าความแตกต่างการคัดเลือก S'],
  h2word: ['Heritability h\u00b2', 'อัตราพันธุกรรม h\u00b2'], predR: ['Predicted response R = h\u00b2 \u00d7 S', 'การตอบสนองที่ทำนาย R = h\u00b2 \u00d7 S'],
  parentsRule: ['Each chick has one father and one mother, so the parents\u2019 mean is the average of the two means.', 'ลูกไก่แต่ละตัวมีพ่อหนึ่งตัวและแม่หนึ่งตัว ค่าเฉลี่ยพ่อแม่จึงเป็นค่าเฉลี่ยของสองค่านี้'],
  noneKept: ['No parents kept yet.', 'ยังไม่ได้คัดพ่อแม่พันธุ์'],
  histAlt: ['Histogram of the flock', 'ฮิสโทแกรมของฝูง'], respAlt: ['Mean of each generation', 'ค่าเฉลี่ยของแต่ละรุ่น'], poAlt: ['Chicks against their parents\u2019 average', 'ลูกเทียบกับค่าเฉลี่ยของพ่อแม่'],
  keptKey: ['kept as parents', 'คัดเป็นพ่อแม่พันธุ์'], otherKey: ['not kept', 'ไม่ได้คัด'],
  genCol: ['Gen', 'รุ่น'], meanCol: ['Mean', 'เฉลี่ย'], Rcol: ['R', 'R'], Scol: ['S', 'S'],
  totalS: ['Sum of S', 'ผลรวม S'], totalR: ['Sum of R', 'ผลรวม R'], realised: ['Realised h\u00b2 = sum R \u00f7 sum S', 'อัตราพันธุกรรมที่เกิดจริง = ผลรวม R \u00f7 ผลรวม S'],
  predLine: ['predicted, starting h\u00b2 \u00d7 S each generation', 'ค่าทำนาย h\u00b2 เริ่มต้น \u00d7 S ทุกรุ่น'],
  h2start: ['Heritability h\u00b2 used to predict (at the start)', 'อัตราพันธุกรรม h\u00b2 ที่ใช้ทำนาย (ค่าเริ่มต้น)'], thisLine: ['this flock', 'ฝูงนี้'],
  ln_random: ['random parents (control)', 'พ่อแม่สุ่ม (สายควบคุม)'], ln_phenotype: ['selected on records', 'คัดจากบันทึก'], ln_gebv: ['selected on GEBV', 'คัดจาก GEBV'],
  geneticMean: ['true genetic mean', 'ค่าเฉลี่ยทางพันธุกรรมจริง'], showGenetic: ['Show the true genetic mean', 'แสดงค่าเฉลี่ยทางพันธุกรรมจริง'],
  slopeWord: ['Slope of the line', 'ความชันของเส้น'], chickAxis: ['chick', 'ลูก'], parentsAxis: ['parents\u2019 average', 'ค่าเฉลี่ยพ่อแม่'],
  poFirst: ['Hatch a generation first. Then each chick is plotted against its parents\u2019 average.', 'ให้ฟักลูกหนึ่งรุ่นก่อน แล้วลูกแต่ละตัวจะถูกพล็อตเทียบกับค่าเฉลี่ยของพ่อแม่'],
  poEggs: ['Roosters have no egg record, so this view needs body weight.', 'พ่อไก่ไม่มีบันทึกจำนวนไข่ มุมมองนี้จึงใช้ได้เฉพาะน้ำหนักตัว'],
  poNote: ['The slope estimates h\u00b2. A slope of 0.4 means chicks kept about 40 % of their parents\u2019 advantage.', 'ความชันใช้ประมาณค่า h\u00b2 เช่น ความชัน 0.4 หมายความว่าลูกได้รับส่วนที่พ่อแม่เหนือกว่าค่าเฉลี่ยฝูงไปประมาณ 40%'],
  // bird card
  weightWord: ['Body weight', 'น้ำหนักตัว'], eggsWord: ['Eggs to 40 weeks', 'ไข่ถึง 40 สัปดาห์'], gebvWord: ['Genomic value (GEBV)', 'ค่าการผสมพันธุ์จีโนม (GEBV)'],
  keptYes: ['Kept as a parent', 'คัดเป็นพ่อแม่พันธุ์แล้ว'], keepB: ['Keep as a parent', 'คัดเป็นพ่อแม่พันธุ์'], unkeepB: ['Do not keep', 'ไม่คัด'],
  damW: ['Mother', 'แม่'], sireW: ['Father', 'พ่อ'],
  gebvNote: ['Predicted from a SNP chip, against the flock average.', 'ทำนายจากชิปเอสเอ็นพี เทียบกับค่าเฉลี่ยของฝูง'],
  // lab
  qLabIntro: ['Choose the parents, hatch the chicks, and watch the mean move. Every setting is open.', 'เลือกพ่อแม่พันธุ์ ฟักลูก แล้วดูค่าเฉลี่ยเปลี่ยน ปรับค่าได้ทุกอย่าง'],
  c_trait: ['Trait', 'ลักษณะ'], c_h2: ['Heritability h\u00b2', 'อัตราพันธุกรรม h\u00b2'], c_keepM: ['Roosters kept (of 20)', 'จำนวนพ่อไก่ที่คัด (จาก 20)'], c_keepF: ['Hens kept (of 20)', 'จำนวนแม่ไก่ที่คัด (จาก 20)'],
  c_method: ['Choose parents by', 'คัดพ่อแม่จาก'], c_acc: ['Accuracy of GEBV', 'ความแม่นยำของ GEBV'],
  m_phenotype: ['Their own record', 'บันทึกของตัวเอง'], m_gebv: ['Genomic value (GEBV)', 'ค่าการผสมพันธุ์จีโนม (GEBV)'], m_random: ['At random', 'สุ่ม'], m_hand: ['By hand: tap birds', 'เลือกเอง: แตะที่ไก่'],
  selectB: ['Choose parents', 'คัดพ่อแม่'], hatchB: ['Hatch chicks', 'ฟักลูก'], run5: ['5 generations', '5 รุ่น'],
  controlB: ['Run a control line beside it', 'เลี้ยงสายควบคุมคู่กัน'], compareB: ['Run a line on the other method beside it', 'เลี้ยงอีกสายที่คัดด้วยวิธีอื่นคู่กัน'],
  handNote: ['Tap a bird, then "Keep as a parent". Keep at least one rooster and one hen.', 'แตะที่ไก่ แล้วกด "คัดเป็นพ่อแม่พันธุ์" ต้องมีพ่อไก่และแม่ไก่อย่างน้อยอย่างละหนึ่งตัว'],
  handCount: ['Kept: {m} roosters, {f} hens', 'คัดแล้ว: พ่อไก่ {m} ตัว แม่ไก่ {f} ตัว'],
  h2Note: ['Changing h\u00b2 changes the environment: the genes stay, the spread from feed, heat and chance grows or shrinks.', 'การเปลี่ยน h\u00b2 คือการเปลี่ยนสิ่งแวดล้อม ยีนเหมือนเดิม แต่ความแปรปรวนจากอาหาร ความร้อน และความบังเอิญ จะเพิ่มขึ้นหรือลดลง'],
  accNote: ['Accuracy is the correlation of GEBV with the true breeding value. It needs a large reference population with both SNP chips and records.', 'ความแม่นยำคือสหสัมพันธ์ระหว่าง GEBV กับค่าการผสมพันธุ์จริง ต้องอาศัยประชากรอ้างอิงขนาดใหญ่ที่มีทั้งข้อมูลชิปเอสเอ็นพีและบันทึกลักษณะ'],
  qLabNext: ['Try: keep 1 rooster instead of 4 and run 10 generations. The mean rises fast at first, then the flock runs short of variation.', 'ลองดู: คัดพ่อไก่ 1 ตัวแทน 4 ตัว แล้วเลี้ยง 10 รุ่น ค่าเฉลี่ยขึ้นเร็วในช่วงแรก แล้วฝูงจะเหลือความแปรปรวนน้อยลง'],
  genLimitQ: ['This lab stops at 200 generations.', 'ห้องทดลองนี้หยุดที่ 200 รุ่น'],
});
