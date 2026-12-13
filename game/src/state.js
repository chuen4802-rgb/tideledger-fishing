// One day on the lake: clock, weather, creel, coins, logbook and gear.
// Everything the HUD, the log and the shop read lives in this one object.
import { DAY_START_MIN, DAY_END_MIN, RENT_GOAL, WEATHERS } from './config.js';
import { SPOT_BY_ID } from './spots.js';
import { SPECIES_BY_ID } from './species.js';
import { saleMultiplier } from './gear.js';

export function newDay(rng) {
  return {
    rng,
    minute: DAY_START_MIN,
    weatherId: 'clear',
    weatherUntil: DAY_START_MIN + 150,
    spotId: 'reeds',
    phase: 'aim',            // aim | charge | fly | wait | bite | fight | landed | log | shop | dayend
    phaseBeforePanel: 'aim',
    coins: 35,
    earnedToday: 0,
    casts: 0,
    creel: [],               // fish caught, not yet sold
    sold: [],                // fish sold today
    logbook: {},             // speciesId -> {count, bestKg, firstMinute}
    gear: { rod: 'twig', bait: 'worm', bobber: 'cork', extras: [], owned: [] },
    aimX: 760,
    power: 0,
    powerDir: 1,
    cast: null,              // {x, depth, species, nibbles, biteAt, ...}
    fight: null,             // {species, fish, dist, tension, surge, ...}
    landed: null,            // {fish, isNewSpecies, isRecord}
    message: 'A new day on Larkmere Lake. Earn 300 coins for the boat by 22:00.',
    messageUntil: 6,
    hint: '',
    animT: 0,
    frozen: false,           // screenshot staging holds the scene still
    muted: false,
    uiHits: [],              // clickable rows recorded by the renderer
    particles: [],
    ripples: [],
    shadows: [],             // fish silhouettes cruising under the surface
    dayOver: false,
  };
}

export function spotOf(state) { return SPOT_BY_ID[state.spotId]; }
export function weatherOf(state) { return WEATHERS[state.weatherId]; }

export function say(state, text, seconds = 4) {
  state.message = text;
  state.messageUntil = state.animT + seconds;
}

// Advance the clock; returns true when the day has ended.
export function advanceClock(state, minutes) {
  state.minute = Math.min(DAY_END_MIN, state.minute + minutes);
  if (state.minute >= state.weatherUntil && state.minute < DAY_END_MIN) {
    const ids = ['clear', 'breeze', 'clear', 'rain', 'breeze', 'mist'];
    state.weatherId = state.rng.pick(ids);
    state.weatherUntil = state.minute + state.rng.int(110, 190);
    say(state, `The weather turns: ${weatherOf(state).label.toLowerCase()} over the lake.`, 4);
  }
  if (state.minute >= DAY_END_MIN && !state.dayOver) {
    state.dayOver = true;
    return true;
  }
  return false;
}

export function creelValue(state) {
  const mult = saleMultiplier(state);
  return state.creel.reduce((sum, f) => sum + Math.round(f.value * mult), 0);
}

export function caughtToday(state) { return state.creel.length + state.sold.length; }

export function caughtWeight(state) {
  return [...state.creel, ...state.sold].reduce((sum, f) => sum + f.kg, 0);
}

export function bestFishToday(state) {
  const all = [...state.creel, ...state.sold];
  return all.length ? all.reduce((a, b) => (b.value > a.value ? b : a)) : null;
}

export function speciesUnlocked(state) { return Object.keys(state.logbook).length; }

// Record a landed fish in the creel and logbook; flags drive the catch card.
export function recordCatch(state, fish) {
  const entry = state.logbook[fish.speciesId];
  const isNewSpecies = !entry;
  const isRecord = !!entry && fish.kg > entry.bestKg;
  if (isNewSpecies) {
    state.logbook[fish.speciesId] = { count: 1, bestKg: fish.kg, firstMinute: state.minute };
  } else {
    entry.count += 1;
    entry.bestKg = Math.max(entry.bestKg, fish.kg);
  }
  state.creel.push(fish);
  return { isNewSpecies, isRecord };
}

// Sell the whole creel at the shop. Returns coins gained.
export function sellCreel(state) {
  const gained = creelValue(state);
  state.sold.push(...state.creel);
  state.creel = [];
  state.coins += gained;
  state.earnedToday += gained;
  return gained;
}

export function dayGrade(state) {
  const worth = state.earnedToday + creelValue(state);
  const kinds = speciesUnlocked(state);
  if (worth >= RENT_GOAL * 2 && kinds >= 10) return ['S', 'Legend of Larkmere'];
  if (worth >= RENT_GOAL) return ['A', 'Rent paid, with style'];
  if (worth >= RENT_GOAL * 0.7) return ['B', 'Nearly there'];
  if (worth >= RENT_GOAL * 0.4) return ['C', 'A modest day'];
  return ['D', 'The fish won today'];
}

export function fishName(fish) { return SPECIES_BY_ID[fish.speciesId].name; }
