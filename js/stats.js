// Population genetics statistics. Pure functions: no screen, no randomness.
// p = frequency of Bl, q = 1 - p = frequency of bl+.
// Every array by genotype is [black, blue, splash] = 0, 1, 2 copies of Bl.
//
// Beyond the contract: erfc(x), chiSquareP(chi2) (df = 1).

// Critical value of chi-square, df = 1, 5 % level.
export const CHI_CRIT = 3.841;

const sum = (a) => a[0] + a[1] + a[2];

// Allele frequency of Bl by counting alleles (no Hardy-Weinberg assumption).
export function alleleP(counts) {
  const n = sum(counts);
  return n > 0 ? (counts[1] + 2 * counts[2]) / (2 * n) : 0;
}

// Hardy-Weinberg genotype proportions [q², 2pq, p²].
export function hwFreq(p) {
  const q = 1 - p;
  return [q * q, 2 * p * q, p * p];
}

// Expected numbers of birds under Hardy-Weinberg, with p taken from the same counts.
export function hwCounts(counts) {
  const n = sum(counts);
  return hwFreq(alleleP(counts)).map((f) => f * n);
}

// Complementary error function, close to machine precision.
export function erfc(x) {
  if (Number.isNaN(x)) return NaN;
  if (x < 0) return 2 - erfc(-x);
  if (x < 2) {
    // series for erf
    let term = x, s = x;
    for (let k = 1; k < 200; k++) {
      term *= -x * x / k;
      const add = term / (2 * k + 1);
      s += add;
      if (Math.abs(add) < 1e-17) break;
    }
    return 1 - (2 / Math.sqrt(Math.PI)) * s;
  }
  // continued fraction for large x
  let f = 0;
  for (let k = 80; k >= 1; k--) f = (k / 2) / (x + f);
  return Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f);
}

// P value of a chi-square statistic with 1 degree of freedom.
export function chiSquareP(chi2) {
  return chi2 > 0 ? erfc(Math.sqrt(chi2 / 2)) : 1;
}

// Chi-square goodness of fit to Hardy-Weinberg.
// df = 3 classes − 1 − 1 estimated p = 1.
// reason 'fixed': one allele is missing, nothing to test.
// reason 'small': an expected count is below 5, the P value is only rough.
export function chiSquare(counts) {
  const n = sum(counts);
  const p = alleleP(counts);
  const expected = hwCounts(counts);
  const fixed = n === 0 || counts[1] + 2 * counts[2] === 0 || counts[1] + 2 * counts[0] === 0;
  const parts = expected.map((e, i) => (!fixed && e > 0 ? (counts[i] - e) ** 2 / e : 0));
  const chi2 = fixed ? 0 : sum(parts);
  const reason = fixed ? 'fixed' : expected.some((e) => e < 5 - 1e-9) ? 'small' : null;
  return { chi2, df: 1, pValue: chiSquareP(chi2), expected, parts, ok: reason === null, reason, p };
}

// F = 1 − Hobs/Hexp. Positive: too few heterozygotes. Negative: too many.
// null when only one allele is left.
export function fStat(counts) {
  const n = sum(counts);
  const p = alleleP(counts);
  const hexp = 2 * p * (1 - p);
  if (n === 0 || hexp <= 0) return null;
  return 1 - counts[1] / n / hexp;
}

// Effective population size with unequal numbers of the sexes.
export function Ne(males, females) {
  return males > 0 && females > 0 ? (4 * males * females) / (males + females) : 0;
}

// Expected rise of inbreeding (loss of heterozygosity) per generation.
export function dF(ne) {
  return 1 / (2 * ne);
}

// p after one generation in a very large, randomly mating flock.
// Same order as the life cycle: mutation, selection, migration.
export function nextP(p, { w = [1, 1, 1], u = 0, v = 0, m = 0, pm = 0.5 } = {}) {
  let x = p * (1 - v) + (1 - p) * u;
  const f = hwFreq(x);
  const mean = f[0] * w[0] + f[1] * w[1] + f[2] * w[2];
  if (mean > 0) x = (f[2] * w[2] + 0.5 * f[1] * w[1]) / mean;
  return (1 - m) * x + m * pm;
}

// Chance that a neutral allele is the one that takes over in the end.
export function fixProb(p) {
  return p;
}

// Mean fitness of a flock in Hardy-Weinberg proportions.
export function meanFitness(p, w) {
  const f = hwFreq(p);
  return f[0] * w[0] + f[1] * w[1] + f[2] * w[2];
}

// Number as text with a true minus sign. '?' when there is no value.
export function fmt(x, digits = 2) {
  if (x === null || x === undefined || !Number.isFinite(x)) return '?';
  const s = x.toFixed(digits);
  if (Number(s) === 0) return s.replace('-', '');
  return s.replace('-', '\u2212');
}
