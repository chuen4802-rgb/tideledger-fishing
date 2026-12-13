// Keyboard and mouse: hold to charge and reel, tap to strike, number keys for
// spots, L for the logbook, B for the shop. Both hands can play the whole game.
import { clamp, VIEW_W } from './config.js';
import { SPOTS } from './spots.js';
import { BOBBERS, EXTRAS, GEAR_BY_ID } from './gear.js';
import { say, sellCreel } from './state.js';
import { beginCharge, releaseCast, strikeOrReel, dismissLanded, maxCastX } from './fishing.js';
import { wakeAudio, sfx, setMuted, isMuted } from './audio.js';

export function bindInput(canvas, getState, hooks) {
  const held = new Set();

  function pressAction(state) {
    wakeAudio();
    if (state.phase === 'aim') beginCharge(state);
    else if (state.phase === 'wait' || state.phase === 'bite') strikeOrReel(state);
    else if (state.phase === 'fight') state.fight.reeling = true;
    else if (state.phase === 'landed') dismissLanded(state);
  }
  function releaseAction(state) {
    if (state.phase === 'charge') releaseCast(state);
    if (state.phase === 'fight' && state.fight) state.fight.reeling = false;
  }

  window.addEventListener('keydown', (e) => {
    const state = getState();
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    wakeAudio();
    if (e.code === 'Space') { held.add('space'); pressAction(state); return; }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.aimX = clamp(state.aimX - 46, 330, maxCastX(state));
    if (e.code === 'ArrowRight' || e.code === 'KeyD') state.aimX = clamp(state.aimX + 46, 330, maxCastX(state));
    const spot = SPOTS.find((s) => e.code === `Digit${s.key}`);
    if (spot && (state.phase === 'aim')) switchSpot(state, spot.id);
    if (e.code === 'KeyL' || e.code === 'Tab') togglePanel(state, 'log');
    if (e.code === 'KeyB') togglePanel(state, 'shop');
    if (e.code === 'Escape') closePanel(state);
    if (e.code === 'KeyS' && state.phase === 'shop') sellAll(state);
    if (e.code === 'KeyM') {
      setMuted(!isMuted());
      state.muted = isMuted();
      say(state, state.muted ? 'Sound off.' : 'Sound on.', 2);
    }
    if (e.code === 'KeyR' && state.phase === 'dayend') hooks.restart();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { held.delete('space'); releaseAction(getState()); }
  });

  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * VIEW_W,
      y: (e.clientY - rect.top) / rect.height * 720,
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    const state = getState();
    const p = canvasPoint(e);
    if (state.phase === 'aim' || state.phase === 'charge') {
      state.aimX = clamp(p.x, 330, maxCastX(state));
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    const state = getState();
    wakeAudio();
    const p = canvasPoint(e);
    const hit = [...state.uiHits].reverse().find((h) =>
      p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
    if (hit) {
      if (hit.action === 'spot' && state.phase === 'aim') switchSpot(state, hit.id);
      else if (hit.action === 'sell') sellAll(state);
      else if (hit.action === 'buy') buyGear(state, hit.id, hit.kind);
      return;
    }
    held.add('mouse');
    pressAction(state);
  });

  window.addEventListener('pointerup', () => {
    if (held.delete('mouse')) releaseAction(getState());
  });

  return { held };
}

export function switchSpot(state, spotId) {
  if (state.spotId === spotId) return;
  state.spotId = spotId;
  state.aimX = clamp(state.aimX, 330, maxCastX(state));
  const spot = SPOTS.find((s) => s.id === spotId);
  say(state, `${spot.name} — ${spot.tagline}.`, 3.5);
  sfx.page();
}

export function togglePanel(state, panel) {
  if (state.phase === panel) { closePanel(state); return; }
  if (!['aim', 'landed'].includes(state.phase) && state.phase !== 'log' && state.phase !== 'shop') {
    say(state, 'Finish this cast first.', 2.5);
    return;
  }
  if (state.phase === 'aim') state.phaseBeforePanel = 'aim';
  state.phase = panel;
  sfx.page();
}

export function closePanel(state) {
  if (state.phase === 'log' || state.phase === 'shop') {
    state.phase = state.dayOver ? 'dayend' : 'aim';
    sfx.page();
  }
}

export function sellAll(state) {
  if (!state.creel.length) { sfx.denied(); say(state, 'The creel is empty.', 2.5); return; }
  const gained = sellCreel(state);
  sfx.coin();
  say(state, `Sold! +${gained} coins. The ledger smiles.`, 3.5);
}

export function buyGear(state, itemId, kind) {
  const item = GEAR_BY_ID[itemId];
  if (!item) return;
  if (!state.gear.owned) state.gear.owned = [];
  const isExtra = EXTRAS.some((g) => g.id === itemId);
  const isBobber = BOBBERS.some((g) => g.id === itemId);
  const already = state.gear.owned.includes(itemId) || item.price === 0
    || state.gear.extras.includes(itemId);
  if (!already) {
    if (state.coins < item.price) {
      sfx.denied();
      say(state, `${item.name} costs ${item.price} coins — sell some fish first.`, 3.5);
      return;
    }
    state.coins -= item.price;
    state.gear.owned.push(itemId);
    sfx.buy();
    say(state, `Bought the ${item.name}.`, 3.5);
  } else {
    sfx.page();
  }
  if (kind === 'rod') state.gear.rod = itemId;
  else if (kind === 'bait') state.gear.bait = itemId;
  else if (isBobber) state.gear.bobber = itemId;
  else if (isExtra && !state.gear.extras.includes(itemId)) state.gear.extras.push(itemId);
  if (already && !isExtra) say(state, `${item.name} equipped.`, 2.5);
}
