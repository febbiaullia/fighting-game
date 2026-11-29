// A tiny seeded random generator (mulberry32). The game seeds it from the
// ?seed= query parameter so screenshot scenes and AI choices repeat exactly
// run after run; live matches seed it from the clock at page load.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromQuery(search) {
  const params = new URLSearchParams(search || '');
  const raw = Number.parseInt(params.get('seed') || '', 10);
  return Number.isFinite(raw) ? raw : 20261129;
}

export function pick(rng, items) {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}
