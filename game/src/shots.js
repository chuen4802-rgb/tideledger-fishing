// Screenshot staging: ?shot=cover|fight|log|shop puts the real game into a
// genuine mid-to-late-day state — fish in the creel, coins earned, species in
// the logbook — so the screenshots show the game as it is actually played.
import { SPECIES_BY_ID } from './species.js';

function stagedFish(speciesId, kg, value) {
  const species = SPECIES_BY_ID[speciesId];
  const t = (kg - species.kg[0]) / (species.kg[1] - species.kg[0]);
  return {
    speciesId, kg, value,
    cm: Math.round(species.cm[0] + (species.cm[1] - species.cm[0]) * Math.min(1, Math.max(0, t))),
    trophy: t > 0.82,
  };
}

function stockTheDay(state, soldList, creelList, logbook) {
  state.sold = soldList.map(([id, kg, v]) => stagedFish(id, kg, v));
  state.creel = creelList.map(([id, kg, v]) => stagedFish(id, kg, v));
  state.logbook = {};
  for (const [id, count, bestKg] of logbook) {
    state.logbook[id] = { count, bestKg, firstMinute: 420 };
  }
}

const MORNING_SOLD = [
  ['perch', 0.62, 11], ['perch', 0.88, 16], ['minnow', 0.18, 2], ['bream', 1.34, 17],
  ['chub', 1.42, 29], ['trout', 1.18, 40], ['tench', 1.66, 41], ['carp', 2.84, 82],
  ['pike', 2.2, 83],
];
const AFTERNOON_CREEL = [
  ['bream', 1.72, 22], ['carp', 3.41, 99], ['tench', 2.05, 51],
  ['chub', 1.9, 39], ['koi', 2.66, 254],
];
const LOGBOOK_NINE = [
  ['minnow', 3, 0.24], ['perch', 5, 0.94], ['bream', 4, 1.86], ['chub', 3, 1.9],
  ['tench', 2, 2.05], ['trout', 2, 1.42], ['carp', 3, 3.41], ['pike', 1, 2.2], ['koi', 1, 2.66],
];

function equipMidGame(state) {
  state.gear = {
    rod: 'cane', bait: 'corn', bobber: 'painted',
    extras: ['hat'], owned: ['cane', 'corn', 'painted', 'hat'],
  };
}

function stageFight(state, speciesId, kg, value, dist, tension, leap, surge) {
  const species = SPECIES_BY_ID[speciesId];
  state.phase = 'fight';
  state.fight = {
    species, fish: stagedFish(speciesId, kg, value),
    dist, startDist: 18, tension, slackTime: 0, snapTime: 0,
    surge, surgeAt: state.animT + 99, telegraph: 0,
    leap, leapAt: state.animT + 99, reeling: true, reelClick: 0, t: 6,
  };
}

function stageWaterLife(state) {
  state.shadows = [
    { x: 700, y: 470, vx: 22, size: 62, wobble: 1.2 },
    { x: 940, y: 560, vx: -18, size: 84, wobble: 3.4 },
    { x: 520, y: 610, vx: 16, size: 48, wobble: 5.1 },
    { x: 1080, y: 440, vx: -24, size: 54, wobble: 2.2 },
  ];
  state.ripples = [
    { x: 610, y: 548, r: 30, maxR: 64, alpha: 0.4 },
    { x: 610, y: 548, r: 52, maxR: 88, alpha: 0.24 },
    { x: 880, y: 500, r: 18, maxR: 44, alpha: 0.34 },
  ];
  state.particles = [];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI - 0.2;
    state.particles.push({
      x: 610 + Math.cos(a) * (18 + (i % 5) * 13),
      y: 540 - Math.sin(a) * (26 + (i % 4) * 17),
      vx: 0, vy: 0, life: 1, t: 0.25, size: 2 + (i % 3),
    });
  }
}

export function applyShot(state, shot) {
  if (!shot) return false;
  state.frozen = true;
  state.animT = 40;
  equipMidGame(state);
  stockTheDay(state, MORNING_SOLD, AFTERNOON_CREEL, LOGBOOK_NINE);
  state.casts = 21;
  state.earnedToday = 321;
  state.coins = 214;
  state.messageUntil = 999;

  if (shot === 'cover') {
    // Dusk at Lily Cove: an ember koi leaps on a taut line, creel full.
    state.minute = 1125;               // 18:45
    state.spotId = 'lilies';
    state.weatherId = 'breeze';
    stageFight(state, 'koi', 4.62, 438, 7.6, 66, 0.46, 0);
    state.message = 'Ember Koi on the line! Hold to reel — ease off when it surges.';
    stageWaterLife(state);
  } else if (shot === 'fight') {
    // Morning at the Stone Jetty: a trout surging into the red.
    state.minute = 500;                // 08:20
    state.spotId = 'jetty';
    state.weatherId = 'clear';
    state.coins = 96;
    state.earnedToday = 61;
    stockTheDay(state, MORNING_SOLD.slice(0, 4), AFTERNOON_CREEL.slice(0, 2), LOGBOOK_NINE.slice(0, 6));
    stageFight(state, 'trout', 1.86, 63, 11.4, 87, 0.34, 1.1);
    state.message = 'Stone Trout surging! Give line or the tension snaps it.';
    stageWaterLife(state);
    state.ripples = [{ x: 748, y: 556, r: 36, maxR: 76, alpha: 0.42 }];
    state.particles = state.particles.map((p) => ({ ...p, x: p.x + 140, y: p.y + 14 }));
  } else if (shot === 'log') {
    state.minute = 1030;               // 17:10
    state.spotId = 'lilies';
    state.weatherId = 'breeze';
    stockTheDay(state, MORNING_SOLD,
      [...AFTERNOON_CREEL, ['eel', 0.92, 50], ['smelt', 0.44, 21]],
      [...LOGBOOK_NINE, ['eel', 1, 0.92], ['smelt', 2, 0.44]]);
    state.phase = 'log';
    state.message = '';
  } else if (shot === 'shop') {
    state.minute = 1000;               // 16:40
    state.spotId = 'jetty';
    state.weatherId = 'clear';
    state.coins = 342;
    state.phase = 'shop';
    state.message = '';
  } else {
    state.frozen = false;
    return false;
  }
  return true;
}
