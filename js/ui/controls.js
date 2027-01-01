// Sliders and selects, shared by the free lab and the "set" steps of missions.
import { h } from './dom.js';
import { t } from '../strings.js';

const Ns = [10, 12, 14, 16, 18, 20, 24, 30, 36, 40, 50, 60, 70, 80, 90, 100, 120, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000];
const rates = [0, 1e-6, 2e-6, 5e-6, 1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 1e-2];
const nearest = (list, x) => list.reduce((best, v, i) => (Math.abs(v - x) < Math.abs(list[best] - x) ? i : best), 0);
export function rateText(x) {
  if (!x) return '0';
  const e = Math.floor(Math.log10(x) + 1e-9), m = Math.round(x / 10 ** e);
  return `${m === 1 ? '' : m + ' × '}10<sup>−${-e}</sup>`;
}
const dec = x => x.toFixed(2);

function slider(label, { min = 0, max, step = 1, value, show, set, id }) {
  const out = h('output', { html: show(value) });
  const input = h('input', { type: 'range', id: 'c-' + id, min, max, step, value, 'aria-valuetext': String(out.textContent),
    oninput: ev => { const v = +ev.target.value; out.innerHTML = show(v); ev.target.setAttribute('aria-valuetext', out.textContent); },
    onchange: ev => set(+ev.target.value) });
  return h('div', { class: 'ctl' }, h('label', { for: 'c-' + id }, h('span', { html: label }), out), input);
}

// names: p0 N roosters w u v m pm mating strength. get() gives the params, set(partial) changes them.
export function controls(names, get, set) {
  const P = get();
  const simple = (name, max, step, show = dec) => slider(t('c_' + name), { id: name, max, step, value: P[name], show, set: v => set({ [name]: v }) });
  return names.map(name => {
    if (name === 'N') return slider(t('c_N'), { id: 'N', max: Ns.length - 1, value: nearest(Ns, P.N), show: i => String(Ns[i]), set: i => set({ N: Ns[i] }) });
    if (name === 'roosters') {
      if (P.mating === 'family') return h('p', { class: 'small' }, t('familyNote'));
      return slider(t('c_roosters'), { id: 'roosters', min: 1, max: P.N - 1, value: P.roosters, show: String, set: v => set({ roosters: v }) });
    }
    if (name === 'w') return [0, 1, 2].map(g => slider(t('c_w' + g), { id: 'w' + g, max: 1, step: .05, value: get().w[g], show: dec,
      set: v => { const w = [...get().w]; w[g] = v; set({ w }); } }));
    if (name === 'u' || name === 'v') return slider(t('c_' + name), { id: name, max: rates.length - 1, value: nearest(rates, P[name]),
      show: i => rateText(rates[i]), set: i => set({ [name]: rates[i] }) });
    if (name === 'm') return P.mating === 'family' ? null : simple('m', .5, .01);
    if (name === 'pm') return P.mating === 'family' ? null : simple('pm', 1, .05);
    if (name === 'p0') return simple('p0', 1, .05);
    if (name === 'strength') return P.mating === 'colour' ? simple('strength', 1, .05) : null;
    if (name === 'mating') return h('div', { class: 'ctl' }, h('label', { for: 'c-mating' }, t('c_mating')),
      h('select', { id: 'c-mating', onchange: ev => set({ mating: ev.target.value }) },
        [['random', 'mRandom'], ['colour', 'mColour'], ['family', 'mFamily']].map(([v, k]) => h('option', { value: v, selected: P.mating === v }, t(k)))),
      P.mating === 'family' && h('p', { class: 'small', style: 'margin-top:6px' }, t('familyNote')));
    return null;
  }).flat();
}
