// Four fishing spots around Larkmere Lake. Where you stand and when you cast
// decide what can bite: depth, snags and the species table all change per spot.
import { SPECIES } from './species.js';

export const SPOTS = [
  { id: 'reeds', key: '1', name: 'Reed Shallows', depth: 1.2, snag: 0.25, castBonus: 0,
    tagline: 'Warm shallows · dawn pike',
    scenery: { reeds: 1.0, lilies: 0.15, rocks: 0.1, trees: 0.7 } },
  { id: 'jetty', key: '2', name: 'Stone Jetty', depth: 2.8, snag: 0.1, castBonus: 0.12,
    tagline: 'Cold stone · trout & chub',
    scenery: { reeds: 0.25, lilies: 0.0, rocks: 1.0, trees: 0.35 } },
  { id: 'lilies', key: '3', name: 'Lily Cove', depth: 1.6, snag: 0.45, castBonus: -0.05,
    tagline: 'Lily pads · carp & koi',
    scenery: { reeds: 0.55, lilies: 1.0, rocks: 0.05, trees: 0.85 } },
  { id: 'channel', key: '4', name: 'Deep Channel', depth: 4.6, snag: 0.05, castBonus: 0.18,
    tagline: 'Old river bed · the King',
    scenery: { reeds: 0.1, lilies: 0.0, rocks: 0.4, trees: 0.5 } },
];

export const SPOT_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

// How strongly a species wants this cast: spot affinity, feeding hours,
// depth match, weather and bait all multiply in. Zero means it cannot bite.
export function biteWeight(species, spot, minute, weather, bait, castDepth) {
  const affinity = species.spots[spot.id] || 0;
  if (affinity <= 0) return 0;
  const [from, to] = species.hours;
  let timeFactor;
  if (minute >= from && minute <= to) timeFactor = 1.6;
  else {
    const dist = minute < from ? from - minute : minute - to;
    timeFactor = Math.max(0.12, 1.1 - dist / 300);
  }
  const depthFactor = Math.max(0.25, 1.25 - Math.abs(castDepth - species.depth) * 0.32);
  const baitFactor = bait && bait.attracts.includes(species.id) ? bait.power : 1;
  const rarityFactor = [0, 1, 0.62, 0.34, 0.16, 0.05][species.rarity];
  return affinity * timeFactor * depthFactor * baitFactor * rarityFactor * weather.bite;
}

// Pick the fish that will bite this cast, or null for a quiet wait.
export function chooseBiter(rng, spot, minute, weather, bait, castDepth) {
  const entries = SPECIES.map((species) => ({
    species, w: biteWeight(species, spot, minute, weather, bait, castDepth),
  })).filter((e) => e.w > 0);
  if (!entries.length) return null;
  return rng.weighted(entries).species;
}

// What is biting here right now, for the spot card in the HUD.
export function bitingNow(spot, minute, weather, bait) {
  return SPECIES
    .map((species) => ({ species, w: biteWeight(species, spot, minute, weather, bait, spot.depth) }))
    .filter((e) => e.w > 0.4)
    .sort((a, b) => b.w - a.w)
    .slice(0, 4)
    .map((e) => e.species.name);
}
