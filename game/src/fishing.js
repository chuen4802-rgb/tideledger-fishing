// The fishing itself: charge and cast, read the bobber, strike in the window,
// then work the tension bar until the fish is in the net — or gone.
import { clamp, CAST_MINUTES, FIGHT_MINUTES, ROD_TIP } from './config.js';
import { chooseBiter } from './spots.js';
import { rollFish } from './species.js';
import { rodOf, baitOf, bobberOf, trophyBoost } from './gear.js';
import { spotOf, weatherOf, say, advanceClock, recordCatch } from './state.js';
import { sfx } from './audio.js';

export const WATER_LEFT = 330;    // nearest castable water
export const WATER_RIGHT = 1210;  // far bank of the castable water

export function maxCastX(state) {
  const reach = rodOf(state).cast * (1 + spotOf(state).castBonus);
  return WATER_LEFT + (WATER_RIGHT - WATER_LEFT) * clamp(reach, 0.4, 1);
}

// Depth at a landing point: further out is deeper, scaled by the spot.
export function depthAtX(state, x) {
  const t = clamp((x - WATER_LEFT) / (WATER_RIGHT - WATER_LEFT), 0, 1);
  return 0.4 + spotOf(state).depth * (0.35 + t * 0.85);
}

export function beginCharge(state) {
  if (state.phase !== 'aim') return;
  state.phase = 'charge';
  state.power = 0;
  state.powerDir = 1;
}

export function updateCharge(state, dt) {
  state.power += state.powerDir * dt * 95;
  if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
  if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
}

// Release: the bobber flies to a point set by power and rod reach.
export function releaseCast(state) {
  if (state.phase !== 'charge') return;
  const frac = state.power / 100;
  const targetX = WATER_LEFT + (maxCastX(state) - WATER_LEFT) * (0.15 + frac * 0.85);
  state.casts += 1;
  state.cast = {
    fromX: ROD_TIP.x, fromY: ROD_TIP.y,
    x: targetX, y: 470 + frac * 130,
    flyT: 0, depth: depthAtX(state, targetX),
    species: null, nibbleAt: 0, biteAt: 0, nibblesLeft: 0,
    bobDip: 0, bobSlide: 0, waited: 0,
  };
  state.phase = 'fly';
  sfx.cast();
}

function scheduleBite(state) {
  const cast = state.cast;
  const spot = spotOf(state);
  cast.species = chooseBiter(state.rng, spot, state.minute, weatherOf(state), baitOf(state), cast.depth);
  const lanternBoost = state.gear.extras.includes('lantern') && state.minute > 1080 ? 0.7 : 1;
  const wait = state.rng.range(2.2, 5.2) / weatherOf(state).bite * lanternBoost;
  cast.nibblesLeft = state.rng.int(0, 3);
  cast.nibbleAt = state.animT + wait * 0.45;
  cast.biteAt = state.animT + wait;
  cast.waited = 0;
}

export function updateFly(state, dt) {
  const cast = state.cast;
  cast.flyT += dt / 0.85;
  if (cast.flyT >= 1) {
    cast.flyT = 1;
    state.phase = 'wait';
    addRipple(state, cast.x, cast.y, 26);
    addSplash(state, cast.x, cast.y, 10, 0.5);
    sfx.plop();
    scheduleBite(state);
    if (advanceClock(state, CAST_MINUTES)) endDay(state);
  }
}

// Waiting: shy fish tap the bobber first (false signals), then the true bite
// shows its style — a dip, a plunge, or a sideways slide. Read, don't mash.
export function updateWait(state, dt) {
  const cast = state.cast;
  if (!cast) return;
  cast.waited += dt;
  cast.bobDip = Math.max(0, cast.bobDip - dt * 3);
  if (cast.nibblesLeft > 0 && state.animT >= cast.nibbleAt) {
    cast.nibblesLeft -= 1;
    cast.bobDip = 0.45;
    cast.nibbleAt = state.animT + state.rng.range(0.7, 1.4);
    addRipple(state, cast.x, cast.y, 12);
    sfx.nibble();
  }
  if (state.animT >= cast.biteAt) {
    if (!cast.species) {
      say(state, 'Nothing but ripples. Reel in and try another depth or spot.', 4);
      state.phase = 'aim';
      state.cast = null;
      return;
    }
    state.phase = 'bite';
    cast.biteEnds = state.animT + cast.species.window * bobberOf(state).window;
    cast.bobDip = 1;
    addRipple(state, cast.x, cast.y, 34);
    addSplash(state, cast.x, cast.y, 14, 0.8);
    sfx.bite();
  }
}

export function updateBite(state) {
  const cast = state.cast;
  if (!cast) return;
  if (cast.species.bite === 'drag') cast.bobSlide = Math.min(46, cast.bobSlide + 1.6);
  if (state.animT >= cast.biteEnds) {
    say(state, `Too slow — the ${cast.species.name} spat the hook and drifted off.`, 4);
    sfx.escape();
    state.phase = 'aim';
    state.cast = null;
  }
}

// Space / click while waiting or biting. Striking on a nibble scares the fish;
// striking in the true window hooks it.
export function strikeOrReel(state) {
  if (state.phase === 'wait') {
    const cast = state.cast;
    if (cast && cast.bobDip > 0.2 && state.rng.chance(0.75)) {
      say(state, 'You struck at a nibble and scared it off. Wait for the true bite.', 4);
      sfx.escape();
    } else {
      say(state, 'Reeled in. Cast again — depth and spot decide who visits.', 3);
    }
    state.phase = 'aim';
    state.cast = null;
    return;
  }
  if (state.phase !== 'bite') return;
  const cast = state.cast;
  const fish = rollFish(state.rng, cast.species);
  if (trophyBoost(state) > 0 && state.rng.chance(trophyBoost(state))) {
    fish.kg = Math.round(fish.kg * 1.18 * 100) / 100;
    fish.value = Math.round(fish.value * 1.18);
  }
  const dist = 6 + (cast.x - WATER_LEFT) / (WATER_RIGHT - WATER_LEFT) * 16;
  state.fight = {
    species: cast.species, fish,
    dist, startDist: dist,
    tension: 42, slackTime: 0, snapTime: 0,
    surge: 0, surgeAt: state.animT + state.rng.range(1.6, 3.2),
    telegraph: 0, leap: 0, leapAt: state.animT + state.rng.range(0.8, 2),
    reeling: false, reelClick: 0, t: 0,
  };
  state.cast = null;
  state.phase = 'fight';
  sfx.strike();
  addSplash(state, cast.x, cast.y, 26, 1.2);
  say(state, `${cast.species.name} on the line! Hold to reel, ease off when it surges.`, 4);
}

// The fight: hold to reel (distance falls, tension climbs), release to give
// line (tension falls, the fish may run). Red-line a surge and it snaps;
// leave it slack too long and the hook drops out.
export function updateFight(state, dt) {
  const f = state.fight;
  if (!f) return;
  f.t += dt;
  const control = rodOf(state).control;
  const strength = f.species.strength * (0.7 + Math.min(1.4, f.fish.kg / 4));

  if (f.surge <= 0 && f.telegraph <= 0 && state.animT >= f.surgeAt) {
    f.telegraph = 0.55;                       // the fish shakes: warning
  } else if (f.telegraph > 0) {
    f.telegraph -= dt;
    if (f.telegraph <= 0) {
      f.surge = state.rng.range(0.9, 1.5);
      sfx.surge();
      addSplash(state, fishScreenX(state), fishScreenY(state), 22, 1.1);
    }
  } else if (f.surge > 0) {
    f.surge -= dt;
    if (f.surge <= 0) f.surgeAt = state.animT + state.rng.range(2.2, 4.2) / strength;
  }

  if (state.animT >= f.leapAt && f.dist < 13) {
    f.leap = 0.85;
    f.leapAt = state.animT + state.rng.range(2.4, 4.5);
    sfx.splash();
  }
  if (f.leap > 0) f.leap -= dt;

  const surging = f.surge > 0;
  if (f.reeling) {
    const gain = (surging ? 30 : 15) * strength / control;
    f.tension += gain * dt;
    f.dist -= (surging ? 0.4 : 2.6 * control) * dt;
    f.reelClick -= dt;
    if (f.reelClick <= 0) { sfx.reel(); f.reelClick = 0.09; }
  } else {
    f.tension -= 34 * dt;
    f.dist += (surging ? 2.9 * strength : 0.55) * dt;
  }
  f.tension = clamp(f.tension, 0, 112);
  f.dist = clamp(f.dist, 0, f.startDist + 7);

  if (f.tension >= 100) f.snapTime += dt; else f.snapTime = Math.max(0, f.snapTime - dt * 2);
  if (f.tension <= 4) f.slackTime += dt; else f.slackTime = 0;

  if (f.snapTime > 0.45) {
    say(state, `The line snapped! The ${f.species.name} keeps your ${baitOf(state).name.toLowerCase()}.`, 5);
    sfx.snap();
    endFight(state);
    return;
  }
  if (f.slackTime > 1.6) {
    say(state, `Slack line — the ${f.species.name} shook the hook free.`, 5);
    sfx.escape();
    endFight(state);
    return;
  }
  if (f.dist <= 1.1) landFish(state);
}

function endFight(state) {
  state.fight = null;
  state.phase = 'aim';
  if (advanceClock(state, FIGHT_MINUTES)) endDay(state);
}

export function landFish(state) {
  const f = state.fight;
  const flags = recordCatch(state, f.fish);
  state.landed = { fish: f.fish, species: f.species, ...flags };
  state.fight = null;
  state.phase = 'landed';
  addSplash(state, 330, 540, 40, 1.6);
  sfx.landed();
  if (advanceClock(state, FIGHT_MINUTES)) { /* day ends after the card */ }
}

export function dismissLanded(state) {
  if (state.phase !== 'landed') return;
  state.landed = null;
  if (state.dayOver) { endDay(state); return; }
  state.phase = 'aim';
  say(state, 'In the creel. Sell at the shop (B) or keep casting while they bite.', 3.5);
}

export function endDay(state) {
  state.phase = 'dayend';
  state.cast = null;
  state.fight = null;
  sfx.fanfare();
}

// Screen position of the hooked fish, from its distance along the water.
export function fishScreenX(state) {
  const f = state.fight;
  if (!f) return 700;
  return WATER_LEFT + clamp(f.dist / 24, 0, 1) * (WATER_RIGHT - WATER_LEFT - 60);
}
export function fishScreenY(state) {
  const f = state.fight;
  if (!f) return 540;
  return 500 + clamp(f.dist / 24, 0, 1) * 90;
}

// ---- particles & ripples (visual only) ----
export function addRipple(state, x, y, radius) {
  state.ripples.push({ x, y, r: 4, maxR: radius, alpha: 0.55 });
  if (state.ripples.length > 40) state.ripples.shift();
}
export function addSplash(state, x, y, count, power) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 190 * power,
      vy: -(60 + Math.random() * 190) * power,
      life: 0.55 + Math.random() * 0.4, t: 0,
      size: 1.6 + Math.random() * 3.2,
    });
  }
  if (state.particles.length > 320) state.particles.splice(0, state.particles.length - 320);
}
export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const r of state.ripples) { r.r += dt * 46; r.alpha = 0.55 * (1 - r.r / r.maxR); }
  state.ripples = state.ripples.filter((r) => r.r < r.maxR);
}

// Ambient fish shadows cruising under the surface.
export function updateShadows(state, dt) {
  if (state.shadows.length < 7 && Math.random() < dt * 0.7) {
    const fromLeft = Math.random() < 0.5;
    state.shadows.push({
      x: fromLeft ? 320 : 1240, y: 400 + Math.random() * 240,
      vx: (fromLeft ? 1 : -1) * (14 + Math.random() * 30),
      size: 26 + Math.random() * 54, wobble: Math.random() * 9,
    });
  }
  for (const s of state.shadows) s.x += s.vx * dt;
  state.shadows = state.shadows.filter((s) => s.x > 280 && s.x < 1290);
}
