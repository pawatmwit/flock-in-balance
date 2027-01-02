// The Breeder's challenge: ten generations of selection for egg number, with a class code for a shared flock.
import { h, clear, $, announce } from '../ui/dom.js';
import { t } from '../strings.js';
import * as stats from '../stats.js';
import { state, save } from '../ui/store.js';
import { app, changed } from '../ui/app.js';
import { play } from '../audio.js';
import { q, useQFlock, hatch, setRank, setQFormation } from './qapp.js';
import { GAME, gameFlock, playRound, gameScore } from './qpedigree.js';

const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const newCode = () => Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
const tidy = s => String(s || '').trim().toUpperCase();
const valid = s => /^[A-Z0-9]{2,8}$/.test(s);
const signed = x => (x > 0 ? '+' : '') + stats.fmt(x, 1);
let G = null, code = newCode();
export const currentGame = () => G;
export const presetGame = c => { if (valid(tidy(c))) code = tidy(c); };
export function stopGame() { G = null; }

async function flockFor(c) {
  await useQFlock(gameFlock(c));
  q.rank = 'phenotype';
  q.label = { en: t('gameYou'), th: t('gameYou') };
  await setQFormation('line');
}
export async function startGame() {
  app.quant = true; app.mask = new Set(); app.sheet = 'main'; app.tab = 'resp'; app.formation = 'line'; app.showGenetic = false;
  G = { phase: 'intro', plan: [], m: 4, f: 10, by: 'phenotype' };
  const me = G;
  await flockFor(code);
  if (me === G) renderGame();
}
async function begin(c, warnOnly) {
  c = tidy(c);
  if (!valid(c)) { G.warn = t('gameBad'); return renderGame(); }
  code = c;
  const me = G = { phase: 'play', plan: [], m: 4, f: 10, by: 'phenotype' };
  app.sheet = 'main';
  await flockFor(c);
  if (me === G) renderGame();
}
const kitsLeft = () => GAME.kits - G.plan.filter(p => p.by === 'gebv').length;
async function go() {
  const me = G;
  if (app.busy || me.phase !== 'play') return;
  const p = { m: me.m, f: me.f, by: me.by };
  me.plan.push(p);
  Object.assign(q.flock.params, { keepM: p.m, keepF: p.f, method: p.by });
  setRank(p.by);
  const run = hatch(1, 'quick', p.by);
  renderGame();
  await run;
  if (me !== G) return;
  if (!kitsLeft()) me.by = 'phenotype';
  if (me.plan.length >= GAME.rounds) finish();
  renderGame();
}
// what other plans do with the same founders
const others = {
  gameRandom: () => ({ m: 10, f: 10, by: 'random' }),
  gameOne: r => ({ m: 1, f: 8, by: r < GAME.kits ? 'gebv' : 'phenotype' }),
  gameSteady: r => ({ m: 6, f: 8, by: r < GAME.kits ? 'gebv' : 'phenotype' }),
};
// each is the average of 20 repeats, so that luck in one run does not mislead
function averageOf(plan) {
  let s = 0;
  for (let k = 0; k < 20; k++) {
    const f = gameFlock(code);
    for (let b = 0; b < k; b++) f.rng();
    for (let r = 0; r < GAME.rounds; r++) playRound(f, plan(r));
    s += gameScore(f);
  }
  return s / 20;
}
function finish() {
  G.phase = 'end'; G.score = gameScore(q.flock);
  G.others = Object.entries(others).map(([k, plan]) => [k, averageOf(plan)]);
  const best = (state.game = state.game || {});
  if (best[code] === undefined || G.score > best[code]) best[code] = Math.round(G.score * 10) / 10;
  save();
  play('win', 0, .3);
  announce(t('gameScore', { x: signed(G.score) }));
}
const planText = () => G.plan.map(p => `${p.m}/${p.f}${p.by === 'gebv' ? 'D' : ''}`).join('  ');

const slider = (id, label, max, value, on) => h('div', { class: 'ctl' }, h('label', { for: 'g-' + id }, h('span', {}, label), h('output', { id: 'go-' + id }, String(value))),
  h('input', { type: 'range', id: 'g-' + id, min: 1, max, step: 1, value, oninput: ev => { $('#go-' + id).textContent = ev.target.value; on(+ev.target.value); } }));

export function renderGame() {
  if (app.mode !== 'game' || !G || !q.flock) return;
  const panel = $('#panel'), busy = app.busy > 0, e = q.flock.last, start = q.flock.history[0];
  const focus = panel.contains(document.activeElement) ? document.activeElement.id : null;
  const scroll = panel.dataset.at === 'game' + G.phase ? panel.scrollTop : 0;
  clear(panel); panel.dataset.at = 'game' + G.phase;
  const btn = (id, label, fn, cls = '', off = false) => h('button', { class: 'btn ' + cls, id: 'b-g' + id, onclick: fn, disabled: off }, label);
  const best = c => (state.game?.[c] !== undefined ? h('p', { class: 'small' }, t('gameBest', { c, x: signed(state.game[c]) })) : null);
  const add = (...kids) => panel.append(...kids.filter(Boolean));
  if (G.phase === 'intro') {
    add(h('h2', {}, t('game')), h('p', {}, t('gameIntro')),
      h('ul', { class: 'rules' }, h('li', {}, t('gameRule1')), h('li', {}, t('gameRule2', { n: GAME.kits })), h('li', {}, t('gameRule3'))),
      h('div', { class: 'field' }, h('label', { for: 'g-code' }, h('b', {}, t('gameCode'))),
        h('input', { type: 'text', id: 'g-code', value: code, maxlength: 8, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', onkeydown: ev => { if (ev.key === 'Enter') begin($('#g-code').value); } })),
      h('p', { class: 'small' }, t('gameCodeNote')), G.warn ? h('p', { class: 'warn', role: 'alert' }, G.warn) : null, best(code),
      h('div', { class: 'row' }, btn('start', t('gameStart'), () => begin($('#g-code').value), 'main'), btn('code', t('gameNewCode'), () => { code = newCode(); G.warn = null; renderGame(); })));
  } else if (G.phase === 'play') {
    const k = kitsLeft(), round = Math.min(GAME.rounds, e.gen + 1);
    add(h('div', { class: 'mhead' }, h('h2', {}, t('gameRound', { g: round, n: GAME.rounds })), h('span', { class: 'small' }, code)),
      h('ol', { class: 'dots', 'aria-hidden': 'true' }, Array.from({ length: GAME.rounds }, (_, i) => h('li', { class: i === round - 1 ? 'now' : i < round - 1 ? 'past' : '' }))),
      h('div', { class: 'tiles3' }, ...[[t('gameNow'), stats.fmt(e.level, 1)], [t('gameGain'), signed(e.level - start.level)], [t('gameF'), stats.fmt(e.F, 2)]].map(([l, v]) => h('div', {}, h('b', {}, v), h('span', {}, l)))),
      slider('m', t('gameM'), GAME.maxM, G.m, v => { G.m = v; }), slider('f', t('gameH'), GAME.maxF, G.f, v => { G.f = v; }),
      h('div', { class: 'ctl' }, h('label', {}, t('gameBy')), h('span', { class: 'seg', role: 'group' },
        [['phenotype', t('gameRec')], ['gebv', t('gameDna', { n: k })]].map(([m, l]) => h('button', { id: 'g-by-' + m, 'aria-pressed': G.by === m, disabled: m === 'gebv' && !k, onclick: () => { G.by = m; setRank(m); renderGame(); } }, l)))),
      h('p', { class: 'small' }, G.by === 'phenotype' ? t('noRecordM') : t('gebvNote')),
      h('div', { class: 'row' }, btn('go', t('gameGo'), go, 'main', busy)),
      G.plan.length ? h('p', { class: 'small' }, t('gamePlan') + ': ' + planText()) : null);
  } else {
    const rows = [['gameYou', G.score], ...G.others], max = Math.max(1, ...rows.map(r => r[1]));
    const result = () => `${t('game')} ${code}: ${signed(G.score)} ${t('u_eggs')}, F ${stats.fmt(e.F, 2)}. ${planText()}`;
    add(h('h2', {}, t('gameOver', { n: GAME.rounds })), h('p', { class: 'bigscore' }, t('gameScore', { x: signed(G.score) })),
      h('p', {}, `${t('gameCode')}: `, h('b', {}, code), `    F = ${stats.fmt(e.F, 2)}`), best(code),
      h('p', { class: 'small' }, h('b', {}, t('gamePlan') + ': '), planText(), h('br'), t('gamePlanKey')),
      h('h3', {}, t('gameCompare')),
      h('div', { class: 'bars' }, rows.map(([k, v]) => h('div', { class: k === 'gameYou' ? 'you' : '' }, h('span', {}, t(k)), h('i', { style: `width:${Math.max(0, v / max) * 100}%` }), h('b', {}, signed(v))))),
      h('p', {}, t('gameLesson')), h('p', { class: 'small' }, t('gameLuck')),
      h('div', { class: 'row' }, btn('again', t('gameAgain'), () => begin(code), 'main'), btn('code', t('gameNewCode'), () => { code = newCode(); startGame(); }),
        btn('copy', t('gameCopy'), async ev => { const b = ev.currentTarget; try { await navigator.clipboard.writeText(result()); b.textContent = t('gameCopied'); } catch { window.prompt(t('gameCopy'), result()); } }, 'small')));
  }
  panel.scrollTop = scroll;
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
