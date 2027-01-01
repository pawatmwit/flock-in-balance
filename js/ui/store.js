// Saved progress. localStorage may be blocked in a sandbox, so every access is in try/catch.
const KEY = 'flock-in-balance';
const fresh = () => ({ lang: (navigator.language || '').toLowerCase().startsWith('th') ? 'th' : 'en',
  sound: true, music: false, big: false, id: null, seed: null, missions: {} });

function load() {
  const hot = window.claude?.hot?.data;
  if (hot && hot.missions) return { ...fresh(), ...hot };
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return fresh(); }
}
export const state = load();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* blocked: memory only */ } }
try { window.claude?.hot?.snapshot(() => state); } catch { /* not in a claude artifact */ }

// The seed code fixes a student's random numbers, so the teacher can repeat them.
export function seedCode() {
  if (!state.seed) {
    const id = state.id?.id?.trim();
    state.seed = id || Math.random().toString(36).slice(2, 8);
    save();
  }
  return state.seed;
}
export function missionRecord(id) {
  return state.missions[id] || (state.missions[id] = { steps: {}, done: false });
}
export const missionPoints = id => Object.values(state.missions[id]?.steps || {}).reduce((s, x) => s + (x.points || 0), 0);
export function clearAll() {
  const keep = { lang: state.lang, sound: state.sound, music: state.music, big: state.big };
  Object.assign(state, fresh(), keep);
  save();
}
