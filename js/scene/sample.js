// Which birds of a large flock stand on the dish. Pure, so that node can test it.

export function hash(v) {
  const s = String(v);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}

const ALL_UP_TO = 5; // this few roosters or mutants are all shown

// At most `max` birds. Every genotype and sex that exists gets at least one, few roosters and mutants are all
// there, and the other places keep the genotype proportions (largest remainder). has(bird): already on the dish.
export function sample(list, max, has = () => false) {
  if (list.length <= max) return list.slice();
  const rank = (b) => (has(b) ? 0 : b.mutant || b.migrant ? 1 : 2);
  const ranked = list.slice().sort((a, b) => rank(a) - rank(b) || hash(a.id) - hash(b.id));
  const must = new Set();
  ranked.filter((b) => b.mutant).slice(0, ALL_UP_TO).forEach((b) => must.add(b));
  const roosters = ranked.filter((b) => b.sex === 'm');
  if (roosters.length <= ALL_UP_TO) roosters.forEach((b) => must.add(b));
  for (const g of [0, 1, 2]) for (const sex of ['f', 'm']) {
    const kind = ranked.filter((b) => b.g === g && b.sex === sex);
    if (kind.length && !kind.some((b) => must.has(b))) must.add(kind[0]);
  }

  // places per genotype: largest remainder, then never fewer than the birds that must be there
  const groups = [0, 1, 2].map((g) => ranked.filter((b) => b.g === g));
  const exact = groups.map((g) => (g.length / list.length) * max);
  const quota = exact.map(Math.floor);
  let left = max - quota.reduce((a, b) => a + b, 0);
  [0, 1, 2].sort((a, b) => (exact[b] - quota[b]) - (exact[a] - quota[a])).forEach((g) => { if (left-- > 0) quota[g]++; });
  const held = groups.map((g) => g.filter((b) => must.has(b)).length);
  for (let g = 0; g < 3; g++) quota[g] = Math.max(quota[g], held[g]);
  while (quota[0] + quota[1] + quota[2] > max) {
    const over = [0, 1, 2].filter((g) => quota[g] > held[g]).sort((a, b) => (quota[b] - exact[b]) - (quota[a] - exact[a]) || quota[b] - quota[a]);
    if (!over.length) break;
    quota[over[0]]--;
  }

  const pick = [];
  groups.forEach((group, g) => {
    const mine = group.filter((b) => must.has(b));
    const rest = { f: [], m: [] };
    group.filter((b) => !must.has(b)).forEach((b) => rest[b.sex].push(b));
    const more = quota[g] - mine.length;
    const hens = group.filter((b) => b.sex === 'f').length;
    // keep the share of hens inside each genotype
    let nf = Math.round((hens / Math.max(1, group.length)) * quota[g]) - mine.filter((b) => b.sex === 'f').length;
    nf = Math.max(0, more - rest.m.length, Math.min(nf, more, rest.f.length));
    pick.push(...mine, ...rest.f.slice(0, nf), ...rest.m.slice(0, more - nf));
  });
  return pick;
}
