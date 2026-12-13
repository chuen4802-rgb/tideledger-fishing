// The fourteen fish of Larkmere Lake. Each species carries its own body plan,
// colours, bite style and habits, so the logbook, the fight and the drawing
// all read from one table.
//
// bite:  'nibble' = shy taps, strike on the true dip
//        'plunge' = bobber vanishes, strike fast
//        'drag'   = bobber slides away sideways, strike as it commits
// shape: 'deep' | 'slender' | 'long' | 'catfish' | 'koi' | 'pike'
// spots: affinity per fishing spot id (0 = never there)
// hours: [from, to] minutes when it feeds hardest; depth: metres it prefers

export const SPECIES = [
  { id: 'minnow', name: 'Reed Minnow', rarity: 1, priceKg: 6, kg: [0.05, 0.3], cm: [8, 16],
    bite: 'nibble', shape: 'slender', pattern: 'plain', strength: 0.25, window: 1.15,
    body: '#9db8a4', belly: '#e8f0e2', fin: '#7d9c84', mark: '#5d7d66',
    spots: { reeds: 10, jetty: 4, lilies: 8, channel: 1 }, hours: [360, 1200], depth: 0.6,
    note: 'Bold little thief. Steals bait for sport.' },
  { id: 'perch', name: 'Dawn Perch', rarity: 1, priceKg: 14, kg: [0.2, 1.1], cm: [16, 34],
    bite: 'plunge', shape: 'deep', pattern: 'bands', strength: 0.45, window: 0.95,
    body: '#5f9e57', belly: '#eef3d8', fin: '#d96f32', mark: '#2e5d3a',
    spots: { reeds: 7, jetty: 8, lilies: 5, channel: 4 }, hours: [360, 600], depth: 1.2,
    note: 'First to the table at first light, gone by nine.' },
  { id: 'bream', name: 'Sunscale Bream', rarity: 1, priceKg: 11, kg: [0.4, 2.2], cm: [24, 48],
    bite: 'nibble', shape: 'deep', pattern: 'scales', strength: 0.5, window: 1.2,
    body: '#c8a24a', belly: '#f4e6bc', fin: '#a87f34', mark: '#8a6420',
    spots: { reeds: 5, jetty: 5, lilies: 9, channel: 6 }, hours: [540, 1080], depth: 1.8,
    note: 'Turns sideways to the sun and flashes like a coin.' },
  { id: 'chub', name: 'Copper Chub', rarity: 2, priceKg: 18, kg: [0.5, 2.6], cm: [28, 52],
    bite: 'plunge', shape: 'slender', pattern: 'scales', strength: 0.65, window: 0.9,
    body: '#b06a3b', belly: '#f2ddc4', fin: '#8a4f28', mark: '#6e3c1c',
    spots: { reeds: 4, jetty: 9, lilies: 3, channel: 7 }, hours: [600, 1140], depth: 1.6,
    note: 'Lives under the stone jetty and hits like a dropped brick.' },
  { id: 'tench', name: 'Velvet Tench', rarity: 2, priceKg: 22, kg: [0.6, 3.0], cm: [30, 55],
    bite: 'drag', shape: 'deep', pattern: 'plain', strength: 0.7, window: 1.05,
    body: '#4a6b46', belly: '#cfd8a8', fin: '#38543a', mark: '#c8432b',
    spots: { reeds: 6, jetty: 2, lilies: 10, channel: 3 }, hours: [420, 780], depth: 1.4,
    note: 'Red-eyed and unhurried. Slides the bobber away like a secret.' },
  { id: 'trout', name: 'Stone Trout', rarity: 2, priceKg: 30, kg: [0.4, 2.4], cm: [26, 50],
    bite: 'plunge', shape: 'slender', pattern: 'spots', strength: 0.85, window: 0.8,
    body: '#7d8a94', belly: '#f0e6da', fin: '#c86a4a', mark: '#3c4a54',
    spots: { reeds: 1, jetty: 10, lilies: 1, channel: 8 }, hours: [360, 660], depth: 2.6,
    note: 'Cold-water sprinter. The first run is the whole argument.' },
  { id: 'carp', name: 'Lily Carp', rarity: 3, priceKg: 26, kg: [1.2, 6.5], cm: [40, 78],
    bite: 'drag', shape: 'koi', pattern: 'scales', strength: 1.05, window: 1.0,
    body: '#a8843c', belly: '#f2e2b8', fin: '#8a6a2c', mark: '#6e521e',
    spots: { reeds: 5, jetty: 3, lilies: 10, channel: 5 }, hours: [660, 1200], depth: 1.5,
    note: 'Roots among the lily stems. Heavy, patient, then suddenly not.' },
  { id: 'pike', name: 'Mist Pike', rarity: 3, priceKg: 34, kg: [1.0, 5.5], cm: [45, 92],
    bite: 'plunge', shape: 'pike', pattern: 'spots', strength: 1.15, window: 0.75,
    body: '#5d7350', belly: '#e6ecd4', fin: '#46583c', mark: '#d8e2bc',
    spots: { reeds: 8, jetty: 4, lilies: 6, channel: 6 }, hours: [360, 540], depth: 1.1,
    note: 'A grin with fins. Ambushes at dawn in the mist.' },
  { id: 'eel', name: 'Glass Eel', rarity: 3, priceKg: 48, kg: [0.3, 1.4], cm: [40, 85],
    bite: 'drag', shape: 'long', pattern: 'plain', strength: 0.8, window: 0.85,
    body: '#b8cdd4', belly: '#f2f8f8', fin: '#8fb2bc', mark: '#5d8894',
    spots: { reeds: 4, jetty: 6, lilies: 4, channel: 9 }, hours: [1080, 1320], depth: 3.2,
    note: 'Nearly transparent. You see the lake through it.' },
  { id: 'smelt', name: 'Starlight Smelt', rarity: 3, priceKg: 42, kg: [0.15, 0.7], cm: [14, 28],
    bite: 'nibble', shape: 'slender', pattern: 'spots', strength: 0.4, window: 0.8,
    body: '#4a5d8a', belly: '#dfe8f8', fin: '#7d94c4', mark: '#f2d06b',
    spots: { reeds: 2, jetty: 7, lilies: 2, channel: 10 }, hours: [1140, 1320], depth: 3.6,
    note: 'Only rises after dark, speckled like the sky it mirrors.' },
  { id: 'koi', name: 'Ember Koi', rarity: 4, priceKg: 85, kg: [1.5, 7.0], cm: [45, 85],
    bite: 'drag', shape: 'koi', pattern: 'patches', strength: 1.25, window: 0.9,
    body: '#f2ead8', belly: '#fdf8ec', fin: '#e4572e', mark: '#d9431f',
    spots: { reeds: 3, jetty: 2, lilies: 9, channel: 4 }, hours: [1020, 1230], depth: 1.3,
    note: 'An escaped garden fish, orange as a coal at dusk.' },
  { id: 'catfish', name: 'Moon Catfish', rarity: 4, priceKg: 55, kg: [2.0, 11.0], cm: [55, 120],
    bite: 'drag', shape: 'catfish', pattern: 'plain', strength: 1.45, window: 1.1,
    body: '#4a4a63', belly: '#c9c9d8', fin: '#36364c', mark: '#8a8aa8',
    spots: { reeds: 2, jetty: 5, lilies: 4, channel: 10 }, hours: [1140, 1320], depth: 4.2,
    note: 'Whiskers first, questions later. Owns the deep channel at night.' },
  { id: 'sturgeon', name: 'Old King Sturgeon', rarity: 5, priceKg: 120, kg: [6.0, 18.0], cm: [95, 165],
    bite: 'nibble', shape: 'long', pattern: 'bands', strength: 1.8, window: 1.25,
    body: '#6b7268', belly: '#e2e0d2', fin: '#4f554c', mark: '#33382f',
    spots: { reeds: 0, jetty: 3, lilies: 0, channel: 10 }, hours: [480, 1080], depth: 4.8,
    note: 'Older than the dock. Armoured, slow, and worth a week of rent.' },
  { id: 'ledger', name: 'Golden Ledgerfish', rarity: 5, priceKg: 200, kg: [0.8, 3.2], cm: [34, 62],
    bite: 'nibble', shape: 'deep', pattern: 'patches', strength: 1.0, window: 0.7,
    body: '#f2b33d', belly: '#fff0c4', fin: '#d98a1f', mark: '#17303b',
    spots: { reeds: 2, jetty: 2, lilies: 3, channel: 3 }, hours: [1080, 1200], depth: 2.2,
    note: 'The lake keeps its accounts in gold. One dusk a year, maybe.' },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

export function rarityStars(rarity) { return '★'.repeat(rarity) + '☆'.repeat(5 - rarity); }

export function rarityLabel(rarity) {
  return ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'][rarity] || '';
}

// Roll one fish of a species: size on a bell curve, price from weight and rarity.
export function rollFish(rng, species) {
  const t = Math.pow(rng.bell(), 1.35);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const cm = species.cm[0] + (species.cm[1] - species.cm[0]) * Math.min(1, t * 1.05);
  const value = Math.max(1, Math.round(kg * species.priceKg * (0.85 + t * 0.5)));
  return { speciesId: species.id, kg: Math.round(kg * 100) / 100, cm: Math.round(cm), value, trophy: t > 0.82 };
}
