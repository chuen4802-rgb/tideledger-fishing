// Tideledger — one day of lake fishing, kept like a ledger.
// Cast, read the bobber, work the tension, fill the logbook, pay the rent.
import { VIEW_W, VIEW_H } from './config.js';
import { makeRng, seedFromUrl, shotFromUrl } from './random.js';
import { newDay } from './state.js';
import {
  updateCharge, updateFly, updateWait, updateBite, updateFight,
  updateParticles, updateShadows, addRipple,
} from './fishing.js';
import { drawScene } from './render.js';
import { drawHud, drawLandedCard, drawLogbook, drawShop, drawDayEnd } from './render-ui.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');

let state = newDay(makeRng(seedFromUrl()));
applyShot(state, shotFromUrl());

bindInput(canvas, () => state, {
  restart() {
    state = newDay(makeRng(seedFromUrl() + Math.floor(Math.random() * 100000)));
  },
});

function update(dt) {
  if (state.frozen) return;            // screenshot staging holds the scene
  state.animT += dt;
  updateParticles(state, dt);
  updateShadows(state, dt);
  // Idle ripples where fish rise.
  if (Math.random() < dt * 0.55) {
    addRipple(state, 380 + Math.random() * 820, 400 + Math.random() * 250, 22 + Math.random() * 26);
  }
  switch (state.phase) {
    case 'charge': updateCharge(state, dt); break;
    case 'fly': updateFly(state, dt); break;
    case 'wait': updateWait(state, dt); break;
    case 'bite': updateBite(state); break;
    case 'fight': updateFight(state, dt); break;
    default: break;
  }
}

function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawScene(ctx, state);
  drawHud(ctx, state);
  if (state.phase === 'landed' && state.landed) drawLandedCard(ctx, state);
  if (state.phase === 'log') drawLogbook(ctx, state);
  if (state.phase === 'shop') drawShop(ctx, state);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
