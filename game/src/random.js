// Deterministic seeded random: ?seed=N replays the same lake, weather and fish.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  // mulberry32 — small, fast, good enough for a lake.
  function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    // Weighted pick over [{w, ...}] entries; returns the entry.
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += Math.max(0, e.w);
      let roll = next() * total;
      for (const e of entries) { roll -= Math.max(0, e.w); if (roll <= 0) return e; }
      return entries[entries.length - 1];
    },
    // Bell-ish 0..1 for fish sizes: most fish are ordinary, a few are trophies.
    bell() { return (next() + next() + next()) / 3; },
  };
}

export function seedFromUrl() {
  const params = new URLSearchParams(location.search);
  const raw = parseInt(params.get('seed') || '', 10);
  return Number.isFinite(raw) ? raw : 20261213;
}

export function shotFromUrl() {
  const params = new URLSearchParams(location.search);
  return params.get('shot') || '';
}
