// Full pages over the flock: mission list, about, result file, and the "who is playing" form.
import { h, clear, $, announce } from './dom.js';
import { t, T } from '../strings.js';
import { state, save, missionPoints, clearAll } from './store.js';
import { maxPoints } from './runner.js';
import { shows } from '../quant/qshows.js';
import { buildResult, asText, makePdf, saveFile } from '../result.js';

const page = () => $('#page');
function frame(title, go, cls = '') {
  const p = clear(page());
  const head = h('div', { class: 'pagehead' }, h('button', { class: 'btn small', onclick: go.home }, '← ' + t('back')),
    h('div', {}, h('button', { class: 'link', 'aria-label': t('langLabel'), onclick: go.lang }, t('otherLang'))));
  const h1 = h('h1', { tabindex: -1 }, title);
  const sheet = h('div', { class: 'sheet ' + cls }, head, h1);
  p.append(sheet);
  return sheet;
}

export function assumptionsPage(content, missions, go) {
  const sheet = frame(t('fiveTitle'), go);
  if (!content?.assumptions) { sheet.append(h('p', {}, t('missing'))); return; }
  sheet.append(h('p', { style: 'margin-top:8px' }, t('fiveIntro')),
    h('ol', { class: 'mlist' }, content.assumptions.map((a, i) => {
      const m = missions.find(x => x.id === a.mission);
      return h('li', { class: 'assume' }, h('h3', { html: T(a.name) }), h('p', { html: T(a.breaks) }),
        m && h('button', { class: 'link', onclick: () => go.open(m) }, t('mission') + ': ', h('span', { html: T(m.title) })));
    })));
}

export function listPage(missions, go) {
  const sheet = frame(t('missions'), go);
  sheet.append(h('p', { class: 'small', style: 'margin-top:8px' }, t('listIntro', { n: missions.filter(m => m.core && m.kind !== 'quant').length })),
    h('button', { class: 'link', id: 'b-five', style: 'padding:0', onclick: go.five }, t('fiveTitle')));
  const item = (m, i) => {
    const rec = state.missions[m.id];
    const status = rec?.done ? t('done') : rec && Object.keys(rec.steps).length ? t('started') : '';
    return h('li', {}, h('button', { onclick: () => go.open(m) },
      h('span', { class: 'num' }, String(i + 1)),
      h('span', {}, h('span', { class: 'mt', html: T(m.title) }),
        h('span', { class: 'mg' }, `${m.minutes} ${t('minutes')}`, m.core ? h('span', { class: 'core' }, '  ·  ' + t('core')) : null)),
      h('span', { class: 'meta' }, status && h('span', { class: 'done' }, (rec?.done ? '✓ ' : '') + status), `${missionPoints(m.id)} / ${maxPoints(m)} ${t('points')}`)));
  };
  // part 1: Hardy-Weinberg; part 2: quantitative traits (numbered on from part 1)
  const one = missions.filter(m => m.kind !== 'quant'), two = missions.filter(m => m.kind === 'quant');
  if (two.length) sheet.append(h('h2', { class: 'part' }, t('part1')));
  sheet.append(h('ol', { class: 'mlist' }, one.map((m) => item(m, missions.indexOf(m)))));
  sheet.append(h('div', { class: 'row' }, h('button', { class: 'btn', onclick: go.lab }, t('freeLab'))));
  if (two.length) {
    sheet.append(h('h2', { class: 'part', id: 'part2' }, t('part2')), h('p', { class: 'small' }, t('part2Intro')),
      h('ol', { class: 'mlist' }, two.map((m) => item(m, missions.indexOf(m)))),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: go.qlab }, t('qLab')), h('button', { class: 'btn', id: 'b-game', onclick: go.game }, t('game'))),
      h('h3', {}, t('shows')), h('p', { class: 'small' }, t('showsIntro')),
      h('div', { class: 'row' }, shows.map(s => h('button', { class: 'btn small', id: 'b-show-' + s.id, onclick: () => go.shows(s.id) }, T(s.title)))));
  }
  sheet.append(h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: go.result }, t('result'))));
}

// content.js exports are shown whatever their exact shape: text, {title, html}, or lists of them
function prose(x) {
  if (x == null) return [];
  if (Array.isArray(x)) return x.flatMap(prose);
  if (typeof x === 'string') return [h('div', { html: x })];
  if (x.en !== undefined || x.th !== undefined) return [h('div', { html: T(x) })];
  const head = x.title ?? x.term ?? x.name;
  const body = x.html ?? x.body ?? x.text ?? x.def ?? x.definition ?? x.meaning;
  if (head !== undefined || body !== undefined) {
    return [head !== undefined && h('h3', { html: T(head) }), ...prose(body), x.url && h('p', {}, h('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.url))].filter(Boolean);
  }
  return Object.values(x).flatMap(prose);
}
export function aboutPage(content, go) {
  const sheet = frame(t('aboutTitle'), go);
  if (!content) { sheet.append(h('p', {}, t('missing'))); return; }
  sheet.append(h('img', { class: 'seal', src: './about/seal.jpeg', alt: 'Silpakorn University', width: 120, height: 104 }), ...prose(content.about));
  const more = (title, x) => x && sheet.append(h('details', { class: 'group' }, h('summary', {}, h('span', { class: 'name' }, title)), h('div', {}, prose(x))));
  sheet.append(h('div', { style: 'margin-top:24px' }));
  more(t('whyTitle'), content.whyPages);
  more(t('glossary'), content.glossary);
  more(t('references'), content.references);
}

const idFields = () => {
  const make = (key, label, extra) => h('label', {}, label, h('input', { name: key, value: state.id?.[key] || '', maxlength: 60, ...extra }));
  return [make('name', t('name'), { autocomplete: 'name' }), make('id', t('sid'), { autocomplete: 'off' }), make('group', t('group'), { autocomplete: 'off' })];
};
const readId = form => Object.fromEntries(['name', 'id', 'group'].map(k => [k, form.querySelector(`[name=${k}]`).value.trim()]));

// asked once, before the first mission
export function whoPage(go, then) {
  const sheet = frame(t('whoTitle'), go);
  const done = id => {
    // the ID sets the numbers, unless answers were already given with another seed
    if (!Object.keys(state.missions).length) state.seed = null;
    state.id = id; save(); then();
  };
  const form = h('form', { class: 'idform', onsubmit: ev => { ev.preventDefault(); done(readId(ev.target)); } }, idFields(),
    h('div', { class: 'row' }, h('button', { class: 'btn main', type: 'submit' }, t('saveStart')),
      h('button', { class: 'btn', type: 'button', onclick: () => done({ name: '', id: '', group: '' }) }, t('skip'))));
  // a form may not be submitted in a sandboxed frame, so the button works without it
  form.querySelector('[type=submit]').addEventListener('click', ev => { ev.preventDefault(); done(readId(form)); });
  sheet.append(h('p', {}, t('whoLine')), form);
}

export function resultPage(missions, go) {
  const sheet = frame(t('result'), go, 'wide');
  const res = buildResult(missions);
  const status = h('p', { class: 'small', role: 'status' });
  const say = key => { status.textContent = t(key); announce(t(key)); };
  const fallback = h('textarea', { rows: 10, style: 'width:100%', readonly: true, hidden: true });
  const pdfBtn = h('button', { class: 'btn main', onclick: async () => {
    pdfBtn.disabled = true;
    try { const r = buildResult(missions); await saveFile(await makePdf(r), r.fileName); say('saved'); }
    catch (e) { console.info('save:', e.message); say('saveFail'); }
    pdfBtn.disabled = false;
  } }, t('savePdf'));
  const copyBtn = h('button', { class: 'btn', onclick: async () => {
    const text = asText(buildResult(missions));
    try { await navigator.clipboard.writeText(text); say('copied'); }
    catch { fallback.hidden = false; fallback.value = text; fallback.select(); say('copyFail'); }
  } }, t('copyText'));
  let sure = false;
  const clearBtn = h('button', { class: 'link', onclick: () => {
    if (!sure) { sure = true; clearBtn.textContent = t('clearSure'); return; }
    clearAll(); resultPage(missions, go);
  } }, t('clearAll'));

  const who = h('form', { class: 'idform', hidden: true }, idFields(),
    h('button', { class: 'btn', type: 'button', onclick: () => { state.id = readId(who); save(); resultPage(missions, go); } }, t('saveStart').split(/ and |และ/)[0]));

  // readable preview: one section per mission
  const preview = h('div', { class: 'preview' });
  for (const b of res.blocks) {
    const tag = b.kind === 'title' ? 'h2' : b.kind === 'h' ? 'h3' : 'p';
    preview.append(h(tag, { class: b.kind === 'small' ? 'small' : '', style: (b.kind === 'title' ? 'margin-top:0;' : '') + 'white-space:pre-wrap' }, b.text));
  }
  sheet.append(h('p', { style: 'margin-top:8px' }, t('resultIntro')),
    h('div', { class: 'row' }, pdfBtn, copyBtn, h('button', { class: 'link', onclick: () => { who.hidden = !who.hidden; } }, t('editWho'))),
    status, who, fallback, preview, clearBtn);
}
