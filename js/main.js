// Boot, screens, toolbar, layout and keys.
import { h, clear, $, plain, announce } from './ui/dom.js';
import { t, T, geno, genoHTML, alleleHTML } from './strings.js';
import { state, save, seedCode } from './ui/store.js';
import { Flock } from './sim.js';
import { app, setFormation, sexes } from './ui/app.js';
import { stage } from './ui/stage.js';
import { buildDataCard, drawData, setTab, foldData, tabsNow } from './ui/datacard.js';
import './quant/qstrings.js';
import { q, setQFormation, toggleHand } from './quant/qapp.js';
import './quant/qextras-strings.js';
import { startShow, stopShow, renderShow, drawShowChart, presetShow, currentShow } from './quant/qshows.js';
import { startGame, stopGame, renderGame, presetGame, currentGame } from './quant/qgame.js';
import { startQLab, stopQLab, renderQLab, qlabStep, presetQLab } from './quant/qlab.js';
import { num, unitOf } from './quant/qcharts.js';
import * as runner from './ui/runner.js';
import { startLab, stopLab, renderLab, labStep } from './ui/lab.js';
import { listPage, assumptionsPage, aboutPage, resultPage, whoPage } from './ui/screens.js';
import { play, setSound, setMusic } from './audio.js';
import * as stats from './stats.js';

let missions = [], content = null, mission = null, progress = 0;
const narrow = () => innerWidth < 900;

let qmissions = [], qcontent = null;
const ready = Promise.all([
  import('./missions.js').then(m => { missions = m.missions; }).catch(e => console.error(e)),
  import('./content.js').then(m => { content = m; }).catch(e => console.warn('content.js', e.message)),
  import('./quant/qmissions.js').then(m => { qmissions = m.missions; qcontent = m; }).catch(e => console.error(e)),
]).then(() => {
  // part 2 follows part 1 in one list, one result file
  missions = [...missions, ...qmissions];
  if (content && qcontent) content = { ...content, whyPages: { ...content.whyPages, ...qcontent.whyPages },
    glossary: [...(content.glossary || []), ...(qcontent.glossary || [])], references: [...(content.references || []), ...(qcontent.references || [])],
    about: [content.about, qcontent.about] };
});

/* ---------- toolbar ---------- */
const ICON = {
  back: 'M15 5l-7 7 7 7', next: 'M6 5l8 7-8 7M17 5v14', sound: 'M4 9h4l5-4v14l-5-4H4zM17 9c1.5 2 1.5 4 0 6', more: 'M5 12h.01M12 12h.01M19 12h.01',
};
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICON[name]); s.append(p);
  return s;
}
const tool = (id, label, kids, fn, attrs = {}) => h('button', { class: 'tool', id: 't-' + id, 'aria-label': label, title: label, onclick: fn, ...attrs }, kids);

function formationAllowed(name) {
  if (app.quant) return name === 'free' || name === 'line';
  return name !== 'line' && !(name === 'square' && app.mask.has('p'));
}
const FORMATIONS = () => (app.quant ? [['free', 'free', 'freeLong'], ['line', 'line', 'lineLong']] : [['free', 'free', 'freeLong'], ['rows', 'rows', 'rowsLong'], ['square', 'squareBtn', 'squareLong']]);
const form = name => (app.quant ? setQFormation(name) : setFormation(name));
function buildToolbar() {
  const bar = $('#toolbar');
  const small = narrow();
  const focus = bar.contains(document.activeElement) ? document.activeElement.id : null;
  const seg = h('span', { class: 'seg', role: 'group' }, FORMATIONS().map(([name, label, long]) =>
    h('button', { id: 't-f-' + name, 'aria-pressed': app.formation === name, title: t(long), disabled: !formationAllowed(name), onclick: () => { play('straw', 0, .25); form(name); } }, t(label))));
  const next = (app.mode === 'lab' || app.mode === 'qlab') && tool('next', t('nextGen'), [icon('next'), !small && h('span', {}, t('nextGen'))], () => (app.mode === 'qlab' ? qlabStep(1) : labStep(1)), { disabled: app.busy > 0 });
  const right = small
    ? [tool('more', t('more'), icon('more'), ev => menu(ev.currentTarget))]
    : [tool('sound', t('sound'), icon('sound'), ev => soundMenu(ev.currentTarget)),
       tool('lang', t('langLabel'), t('otherLang'), switchLang),
       tool('big', t('big'), h('span', { 'aria-hidden': true }, 'A+'), toggleBig, { 'aria-pressed': state.big, class: 'tool' + (state.big ? ' on' : '') }),
       innerWidth > 1100 && tool('help', t('help'), '?', ev => helpMenu(ev.currentTarget))];
  clear(bar).append(...[tool('back', t('back'), icon('back'), back), seg, next, h('span', { class: 'spacer' }), ...right].filter(Boolean));
  if (focus) document.getElementById(focus)?.focus();
}
function popover(anchor, ...kids) {
  const pop = $('#pop');
  if (!pop.hidden && pop.dataset.for === anchor.id) return closePop();
  clear(pop).append(...kids);
  pop.hidden = false; pop.dataset.for = anchor.id;
  const r = anchor.getBoundingClientRect();
  pop.style.top = r.bottom + 6 + 'px';
  pop.style.left = Math.max(10, Math.min(innerWidth - pop.offsetWidth - 10, r.right - pop.offsetWidth)) + 'px';
  pop.querySelector('input,button')?.focus();
}
const closePop = () => { $('#pop').hidden = true; };
const toggle = (label, on, fn) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on, onchange: ev => fn(ev.target.checked) }), label);
const soundRows = () => [toggle(t('sfx'), state.sound, v => { setSound(v); save(); }), toggle(t('music'), state.music, v => { setMusic(v); save(); })];
const soundMenu = a => popover(a, ...soundRows());
const menu = a => popover(a, ...soundRows(), toggle(t('big'), state.big, toggleBig),
  h('button', { class: 'btn small', onclick: () => { closePop(); switchLang(); } }, t('language') + ': ' + t('otherLang')));
const helpRows = () => [h('h3', {}, t('keysTitle')), h('table', {}, h('tbody', {}, [['Space', 'kSpace'], ['1 2 3 4', 'kTabs'], ['S R F', 'kForm'], ['Esc', 'kEsc']].map(([k, d]) =>
  h('tr', {}, h('td', {}, h('kbd', {}, k)), h('td', {}, t(d))))))];
const helpMenu = a => popover(a, ...helpRows());

function toggleBig() {
  state.big = !state.big; save(); closePop();
  document.body.classList.toggle('big', state.big);
  // on a small projector screen the big card would crowd the birds, so it starts folded
  if (!narrow() && innerWidth < 1600) foldData(state.big);
  render(true);
}
function switchLang() {
  state.lang = state.lang === 'th' ? 'en' : 'th'; save();
  render(true);
}

/* ---------- screens ---------- */
const go = {
  home: () => show('cover'),
  list: () => show('list'),
  lab: () => show('lab'),
  qlab: () => show('qlab'),
  shows: id => { if (id) presetShow(id); show('show'); },
  game: () => show('game'),
  result: () => show('result'),
  about: () => show('about'),
  five: () => show('five'),
  lang: () => switchLang(),
  open: m => { mission = m; if (!state.id) { app.mode = 'who'; render(true); } else show('mission'); },
};
function back() {
  play('paper', 0, .25);
  show(['mission', 'show', 'game'].includes(app.mode) ? 'list' : 'cover');
}
async function show(mode) {
  closePop(); closeBird(); runner.stopMission(); stopLab(); stopQLab(); stopShow(); stopGame();
  app.epoch++; app.busy = 0; app.peek = false;
  app.mode = mode; app.sheet = 'main';
  stage.bridge(false);
  app.quant = ['qlab', 'show', 'game'].includes(mode) || (mode === 'mission' && mission?.kind === 'quant');
  if (app.quant && !['dist', 'resp', 'po'].includes(app.tab)) app.tab = 'dist';
  if (!app.quant && !['square', 'graph', 'test', 'fne'].includes(app.tab)) app.tab = 'square';
  render(true);
  if (mode === 'cover') {
    await coverFlock();
  } else if (mode === 'mission') {
    await ready;
    await runner.startMission(mission, { missions, peek: peekGraph, more: content?.whyPages, list: go.list, result: go.result, open: go.open });
  } else if (mode === 'lab') {
    await ready;
    await startLab(content?.assumptions);
  } else if (mode === 'qlab') {
    await ready;
    await startQLab();
  } else if (mode === 'show') {
    await ready;
    if (app.mode === mode) await startShow();
  } else if (mode === 'game') {
    await ready;
    if (app.mode === mode) await startGame();
  } else if (mode === 'list' || mode === 'about' || mode === 'five' || mode === 'result') {
    await ready;
    if (app.mode !== mode) return;
    render(true);
    $('#page h1')?.focus({ preventScroll: true });
  }
}
// phones: show the graph while a run draws it, with a button back to the step
function peekGraph() {
  const k = app.quant ? 'resp' : 'graph';
  if (!narrow()) { app.tab = k; return; }
  app.tab = app.sheet = k;
  app.peek = true;
  render();
  $('#data .dbody').scrollTop = 0;
}
async function coverFlock() {
  app.quant = false;
  app.flock = new Flock({ N: 40, roosters: 12, counts: [14, 18, 8] }, 'cover');
  app.mask = new Set(); app.formation = 'free';
  stage.setBirds(app.flock.birds);
  stage.formation('free', {});
}

const isPlay = () => app.mode === 'mission' || app.mode === 'lab' || app.mode === 'qlab' || app.mode === 'show' || app.mode === 'game';
const isPage = () => ['list', 'about', 'five', 'result', 'who'].includes(app.mode);

function renderCover() {
  document.title = t('title');
  $('#cover-title').textContent = 'Flock in Balance';
  $('#cover-sub').textContent = 'ฝูงไก่ในสมดุล';
  $('#cover-line').textContent = t('coverLine');
  $('#loading').textContent = progress >= 1 ? (stage.flat ? t('flatMode') : '') : t('loading') + ' ' + Math.round(progress * 100) + '%';
  $('#loadbar').hidden = progress >= 1;
  clear($('#cover-buttons')).append(h('button', { class: 'btn main', onclick: () => show('list') }, t('missions')),
    h('button', { class: 'btn', onclick: () => show('lab') }, t('freeLab')),
    h('button', { class: 'btn', id: 'b-qlab', onclick: () => show('qlab') }, t('qLab')));
  clear($('#cover-links')).append(h('button', { class: 'link', id: 'b-game', onclick: go.game }, t('game')), h('button', { class: 'link', id: 'b-shows', onclick: () => go.shows() }, t('shows')),
    h('button', { class: 'link', onclick: () => show('about') }, t('about')),
    h('button', { class: 'link', 'aria-label': t('langLabel'), onclick: switchLang }, t('otherLang')));
}

function render(full) {
  document.documentElement.lang = state.lang;
  document.body.dataset.screen = app.mode;
  document.body.classList.toggle('big', state.big);
  document.body.classList.toggle('narrow', narrow());
  document.body.classList.toggle('wide', !narrow());
  const playing = isPlay();
  $('#cover').hidden = app.mode !== 'cover';
  $('#page').hidden = !isPage();
  $('#stage').style.visibility = isPage() ? 'hidden' : '';
  $('#toolbar').hidden = !playing;
  $('#sheettabs').hidden = !playing || !narrow();
  $('#panel').hidden = !playing || (narrow() && app.sheet !== 'main');
  $('#data').hidden = !playing || (narrow() && app.sheet === 'main');
  if (isPage()) stage.pause(); else stage.resume();
  stage.cover(app.mode === 'cover');

  if (app.mode === 'cover') renderCover();
  if (app.mode === 'list') listPage(missions, go);
  if (app.mode === 'about') aboutPage(content, go);
  if (app.mode === 'five') assumptionsPage(content, missions, go);
  if (app.mode === 'result') resultPage(missions, go);
  if (app.mode === 'who') whoPage(go, () => show('mission'));
  if (playing && full) { buildDataCard(() => { layout(); drawData(); }); buildTabs(); }
  layout();
  if (playing) {
    buildToolbar();
    markTabs();
    drawData();
    if (full) { if (app.mode === 'lab') renderLab(); else if (app.mode === 'qlab') renderQLab(); else if (app.mode === 'show') renderShow(); else if (app.mode === 'game') renderGame(); else runner.render(); }
  }
  drawShown();
}

function buildTabs() {
  clear($('#sheettabs')).append(...['main', ...tabsNow()].map(k => h('button', { role: 'tab', 'data-sheet': k,
    onclick: () => { app.sheet = k; if (k !== 'main') app.tab = k; play('tick', 0, .2); render(); } },
    k === 'main' ? t(app.mode === 'show' ? 'showWord' : app.mode === 'lab' || app.mode === 'qlab' || app.mode === 'game' ? 'controls' : 'mission') : t(k))));
}
function markTabs() {
  for (const b of $('#sheettabs').children) b.setAttribute('aria-selected', b.dataset.sheet === app.sheet);
}

// "48 of 400 birds shown", tucked under the toolbar
const shownNote = h('div', { id: 'shown', class: 'small', style: 'position:fixed;z-index:5;pointer-events:none;background:var(--paper);border-radius:12px;padding:1px 10px' });
document.body.append(shownNote);
function drawShown() {
  const total = (app.flock?.birds.length || 0) + (app.quant && q.pair ? q.pair.birds.length : 0), shown = stage.shown(total);
  shownNote.hidden = !isPlay() || (!app.flock.gen && shown === total) || app.mask.has('counts');
  if (shownNote.hidden) return;
  const text = shown < total ? t('shown', { shown, total }) : '';
  const [m, f] = sexes();
  shownNote.textContent = [t('genShort', { g: app.flock.gen }), text].filter(Boolean).join('. ');
  shownNote.style.left = '12px';
  shownNote.style.top = '58px';
  if (!narrow()) shownNote.style.left = freeBox.left + 12 + 'px';
}

/* ---------- layout: the dish sits in the part no panel covers ---------- */
let freeBox = { left: 0 };
function layout() {
  const root = document.documentElement.style;
  const stageEl = $('#stage');
  const playing = isPlay();
  const small = narrow();
  root.setProperty('--stageh', Math.max(260, Math.round(innerHeight * .46)) + 'px');
  stageEl.classList.toggle('split', playing && small);
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  freeBox = { left: 0 };
  if (app.mode === 'cover') {
    const head = $('.cover-head').getBoundingClientRect(), foot = $('.cover-foot').getBoundingClientRect();
    insets = { top: Math.round(head.bottom), right: 0, bottom: Math.round(innerHeight - foot.top), left: 0 };
  } else if (playing && small) {
    insets.top = 84;
  } else if (playing) {
    const panel = $('#panel').getBoundingClientRect(), data = $('#data').getBoundingClientRect();
    const right = Math.round(innerWidth - panel.left + 8);
    root.setProperty('--panelw', right + 'px');
    insets = { top: 84, right, bottom: 8, left: 0 };
    const closed = $('#data').classList.contains('closed');
    // the card sits beside the dish when there is room, otherwise the dish sits above it
    const beside = !closed && innerWidth - right - data.right > 440;
    document.body.classList.toggle('below', !beside);
    if (beside) insets.left = Math.round(data.right + 8);
    else insets.bottom = Math.round(innerHeight - $('#data').getBoundingClientRect().top + 8);
    freeBox = { left: insets.left };
  }
  stage.resize();
  stage.setInsets(insets);
}

app.onSheet = () => { render(); $('#panel .btn.main:not(:disabled)')?.focus({ preventScroll: true }); };
app.onChange = () => {
  if (!isPlay()) return;
  if (!app.quant && app.mask.has('p') && app.formation === 'square') { app.formation = 'free'; stage.formation('free', {}); }
  stage.bridge(!app.quant && app.flock.params.m > 0 && app.flock.params.mating !== 'family');
  buildToolbar();
  drawData();
  if (app.mode === 'show') drawShowChart();
  drawShown();
  updateBird();
};

/* ---------- bird card ---------- */
let bird = null, follow = 0;
function closeBird() {
  if (!bird) return;
  bird = null; clearInterval(follow);
  $('#birdcard').hidden = true;
  stage.select(null);
}
// Thai puts the sex first, then the color: แม่ไก่สีดำ, แม่ไก่สแปลช
function birdName(b) {
  const sex = t(b.sex === 'm' ? 'male' : 'female');
  return state.lang === 'th' ? sex + (b.g === 2 ? '' : 'สี') + geno(b.g) : `${geno(b.g)} ${sex}`;
}
// a bird of the quantitative part: its record, genomic value, parents and (in the lab, by hand) a keep button
function fillQBird() {
  const d = bird, b = d.q, f = app.flock, P = f.params, card = clear($('#birdcard'));
  const sex = t(b.sex === 'm' ? 'male' : 'female');
  const dl = rows => h('dl', {}, rows.filter(Boolean).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
  const unit = unitOf(P);
  const val = x => (x === null || x === undefined ? t('noRecord') : `${num(x, P)} ${unit}`);
  const gebvShown = q.rank === 'gebv' || app.mode === 'qlab';
  const hand = app.mode === 'qlab' && $('#q-method')?.value === 'hand' && !f.keep.m.length && f.birds.includes(b);
  card.append(...[h('div', { class: 'cardhead' }, h('h3', { id: 'bird-title' }, (state.lang === 'th' ? sex + 'เหลืองหางขาว' : 'Leung Hang Khao ' + sex)),
    h('button', { class: 'x', 'aria-label': t('close'), onclick: closeBird }, '×')),
    dl([[t(P.trait === 'weight' ? 'weightWord' : 'eggsWord'), app.mask.has('values') ? t('yourTurn') : val(b.P)],
      gebvShown && !P.demoSpan && [t('gebvWord'), (b.gebv > 0 ? '+' : '') + num(b.gebv, P, 1) + ' ' + unit],
      b.dam !== null && [t('damW'), val(b.damP)], b.sire !== null && [t('sireW'), val(b.sireP)]]),
    gebvShown && !P.demoSpan ? h('p', { class: 'small' }, t('gebvNote')) : null,
    b.kept ? h('p', { class: 'mark' }, t('keptYes')) : null,
    hand ? h('button', { class: 'btn small' + (q.hand.has(b.id) ? '' : ' main'), id: 'b-keep', onclick: () => { toggleHand(b.id); renderQLab(); fillQBird(); } }, q.hand.has(b.id) ? t('unkeepB') : t('keepB')) : null].filter(Boolean));
}
function fillBird() {
  if (bird?.q) return fillQBird();
  const b = bird, card = clear($('#birdcard'));
  const parent = x => x ? h('span', { html: genoHTML(x.g) }) : t('founder');
  const dl = rows => h('dl', {}, rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
  card.append(...[h('div', { class: 'cardhead' }, h('h3', { id: 'bird-title' }, birdName(b)),
    h('button', { class: 'x', 'aria-label': t('close'), onclick: closeBird }, '×')),
    dl([[t('genoWord'), h('span', { html: genoHTML(b.g) })],
      [t('fromDam'), h('span', { html: alleleHTML(b.a[0]) })],
      [t('fromSire'), h('span', { html: alleleHTML(b.a[1]) })],
      [t('dam'), parent(b.dam)], [t('sire'), parent(b.sire)],
      [t('pedF'), app.mask.has('F') ? t('yourTurn') : b.Fped === null ? t('fpedNone') : stats.fmt(b.Fped, 3)]]),
    b.migrant && h('p', { class: 'mark' }, t('migrant')),
    b.mutant && h('p', { class: 'mark' }, t('mutant'))].filter(Boolean));
}
function placeBird() {
  if (!bird) return;
  const card = $('#birdcard');
  const at = stage.screenOf(bird.id);
  if (!at) return;
  const r = card.getBoundingClientRect();
  let x = at.x + 40, y = at.y - r.height / 2;
  const maxX = narrow() ? innerWidth : $('#panel').getBoundingClientRect().left;
  if (x + r.width > maxX - 8) x = at.x - 40 - r.width;
  x = Math.max(8, Math.min(x, innerWidth - r.width - 8));
  y = Math.max(60, Math.min(y, innerHeight - r.height - 8));
  const z = state.big ? (narrow() ? 1.2 : 1.35) : 1;
  card.style.left = x / z + 'px'; card.style.top = y / z + 'px';
}
function openBird(b) {
  if (!b || !isPlay()) return closeBird();
  bird = b;
  stage.select(b.id);
  play('pop', 0, .3); play('hen', .15, .2);
  fillBird();
  $('#birdcard').hidden = false;
  placeBird();
  clearInterval(follow);
  follow = setInterval(placeBird, 200);
  announce(plain($('#birdcard').innerHTML));
}
function updateBird() {
  if (!bird) return;
  const alive = bird.q ? app.flock.birds.includes(bird.q) || !!q.pair?.birds.includes(bird.q) : app.flock.birds.includes(bird);
  if (!alive) closeBird(); else fillBird();
}
stage.onPick(openBird);

/* ---------- input ---------- */
addEventListener('pointerdown', ev => {
  if (!$('#pop').hidden && !ev.target.closest('#pop') && !ev.target.closest('#t-' + $('#pop').dataset.for?.slice(2))) closePop();
  if (bird && !ev.target.closest('#birdcard') && !ev.target.closest('#stage')) closeBird();
});
addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { if (!$('#pop').hidden) closePop(); else closeBird(); return; }
  if (!isPlay() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const tag = ev.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (ev.code === 'Space') {
    if (tag === 'BUTTON' || tag === 'SUMMARY') return; // the button takes it
    ev.preventDefault();
    if (app.mode === 'lab') labStep(1); else if (app.mode === 'qlab') qlabStep(1); else runner.primary();
  } else if ('1234'.includes(ev.key) && ev.key && tabsNow()[+ev.key - 1]) {
    const k = tabsNow()[+ev.key - 1];
    if (narrow()) app.sheet = k;
    setTab(k); render();
  } else {
    const f = { KeyS: 'square', KeyR: 'rows', KeyF: 'free', KeyL: 'line' }[ev.code];
    if (f && formationAllowed(f)) form(f);
  }
});

let resizing = 0, wasNarrow = narrow();
addEventListener('resize', () => {
  clearTimeout(resizing);
  resizing = setTimeout(() => {
    const full = wasNarrow !== narrow();
    wasNarrow = narrow();
    if (full) app.sheet = 'main';
    if (isPlay()) { render(full); } else { document.body.classList.toggle('narrow', narrow()); document.body.classList.toggle('wide', !narrow()); layout(); }
  }, 120);
});

/* ---------- links from a lab worksheet ---------- */
// ?m=<mission id> opens that mission, ?open=list|lab|qlab opens that screen (with &trait=weight|eggs for qlab),
// ?open=game&code=KHAO opens the Breeder's challenge on a class code, ?open=show&show=bell|tenth|lines|dna|roosters a lecture show,
// ?lang=en|th sets the language.
// The worksheet and the game share this site's storage, so the worksheet reads the results by itself.
function linkIn() {
  let p;
  try { p = new URLSearchParams(location.search); } catch { return; }
  const lang = p.get('lang'), m = p.get('m'), open = p.get('open');
  if (lang === 'en' || lang === 'th') { state.lang = lang; save(); }
  if (!m && !open) return;
  ready.then(() => {
    const mi = m && missions.find(x => x.id === m);
    if (mi) go.open(mi);
    else if (['list', 'lab', 'qlab', 'show', 'game'].includes(open)) {
      if (open === 'show') presetShow(p.get('show'));
      if (open === 'game') presetGame(p.get('code'));
      if (open === 'qlab' && p.get('trait')) presetQLab({ trait: p.get('trait') });
      show(open);
    }
  });
}

/* ---------- start ---------- */
document.body.classList.toggle('big', state.big);
if (state.big && !narrow() && innerWidth < 1600) foldData(true);
render(true);
coverFlock();
linkIn();
stage.init(p => { progress = Math.min(1, p); if (app.mode === 'cover') renderCover(); })
  .catch(e => console.error(e))
  .finally(() => { progress = 1; if (app.mode === 'cover') { renderCover(); layout(); } else if (isPlay()) { layout(); drawData(); } });
document.fonts?.ready.then(() => { layout(); if (isPlay()) drawData(); });
window.flockDebug = { app, state, show, go, seedCode, stage, get missions() { return missions; }, current: runner.current, currentShow, currentGame, q };
