// Tiny DOM helpers.
export const $ = (s, el = document) => el.querySelector(s);
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || (v === false && !k.startsWith('aria-'))) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k.startsWith('aria-')) el.setAttribute(k, String(v));
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return el;
}
export const clear = el => { el.textContent = ''; return el; };
// html of a content string to plain text (for the PDF, the copy button and aria labels)
export function plain(html) {
  const s = String(html ?? '')
    .replace(/<sup>\s*\+\s*<\/sup>/g, '⁺').replace(/<sup>\s*2\s*<\/sup>/g, '²')
    .replace(/<(br|\/p|\/li|\/tr|\/h\d)[^>]*>/g, '\n').replace(/<\/t[dh]>/g, ' ');
  const d = new DOMParser().parseFromString(s, 'text/html');
  return d.body.textContent.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function announce(text) { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = text; }, 30); }
