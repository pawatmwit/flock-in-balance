// Quiet sounds from one sprite, and a music loop that is off until asked for. Nothing plays before a tap.
import { state } from './ui/store.js';

const CLIPS = {
  hen: [[.15, .27], [.51, .265], [.865, .24], [1.195, .25]], cackle: [[1.535, 1.49]], crow: [[3.895, 1.71]],
  peep: [[5.695, .155], [5.94, .18], [6.21, .135], [6.435, .2]], crack: [[7.77, .175], [8.035, .21]],
  flap: [[9.81, .32], [10.22, .4]], step: [[11.31, .088], [11.488, .095]], dish: [[13.464, .48], [14.034, .42]],
  wood: [[16.124, .16], [16.374, .16]], tick: [[16.874, .095], [17.059, .095]], paper: [[17.614, .42]],
  win: [[23.144, 2.16]], almost: [[27.744, 1.26]], pop: [[29.094, .23]], straw: [[29.414, .56]],
};
let ctx = null, buffer = null, loading = null, music = null, live = 0, tapped = false;

function start() {
  tapped = true;
  if (ctx || !state.sound) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  loading = fetch('./audio/sfx.mp3').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => { buffer = b; }).catch(() => {});
}
function startMusic() {
  if (!state.music || !tapped) { music?.pause(); return; }
  if (!music) { music = new Audio('./audio/music-3.mp3'); music.loop = true; music.volume = .22; }
  music.play().catch(() => {});
}
addEventListener('pointerdown', () => { const first = !tapped; start(); if (first) startMusic(); }, true);
addEventListener('keydown', () => { const first = !tapped; start(); if (first) startMusic(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) music?.pause(); else startMusic(); });

export function play(name, delay = 0, volume = .35) {
  if (!state.sound || !ctx || !buffer || live > 3) return;
  const list = CLIPS[name];
  if (!list) return;
  const [at, len] = list[Math.floor(Math.random() * list.length)];
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  src.buffer = buffer; gain.gain.value = volume; src.connect(gain).connect(ctx.destination);
  live++; src.onended = () => { live--; };
  ctx.resume?.();
  src.start(ctx.currentTime + delay, at, len);
}
export function setSound(on) { state.sound = on; if (on) start(); }
export function setMusic(on) { state.music = on; tapped = true; startMusic(); }
export const soundReady = () => loading;
