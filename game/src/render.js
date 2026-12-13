// The lake itself: sky through the day, far shore, water, dock, angler, rod
// and line. Interface panels live in render-ui.js; fish bodies in render-fish.js.
import { VIEW_W, VIEW_H, HORIZON_Y, DOCK_Y, ROD_TIP, skyAt, clamp, lerp, mixColor } from './config.js';
import { spotOf, weatherOf } from './state.js';
import { fishScreenX, fishScreenY, maxCastX, depthAtX } from './fishing.js';
import { drawFish, drawLeapingFish } from './render-fish.js';
import { SPECIES_BY_ID } from './species.js';

// Small deterministic hash so scenery is stable frame to frame.
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function drawScene(ctx, state) {
  const [top, mid, low, glow, waterTop, waterDeep] = skyAt(state.minute);
  drawSky(ctx, state, top, mid, low, glow);
  drawFarShore(ctx, state, mid);
  drawWater(ctx, state, waterTop, waterDeep, glow);
  drawShadows(ctx, state);
  drawSpotScenery(ctx, state);
  drawRipplesAndSplashes(ctx, state);
  drawDockAndAngler(ctx, state);
  drawLineAndBobber(ctx, state);
  drawFightFish(ctx, state);
  if (weatherOf(state).rain) drawRain(ctx, state);
  if (state.phase === 'aim' || state.phase === 'charge') drawAimMarker(ctx, state);
}

function drawSky(ctx, state, top, mid, low, glow) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, HORIZON_Y + 40);

  const dayT = clamp((state.minute - 360) / (1320 - 360), 0, 1);
  const night = state.minute > 1185;
  if (night) {
    ctx.fillStyle = 'rgba(255,255,240,0.9)';
    for (let i = 0; i < 90; i++) {
      const sx = hash(i * 3) * VIEW_W, sy = hash(i * 7) * 240;
      const tw = 0.5 + 0.5 * Math.sin(state.animT * 2 + i);
      ctx.globalAlpha = 0.35 + tw * 0.6;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon with a soft halo.
    const mx = 1080, my = 92;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
    halo.addColorStop(0, 'rgba(230,238,255,0.55)');
    halo.addColorStop(1, 'rgba(230,238,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 95, my - 95, 190, 190);
    ctx.fillStyle = '#eef2fb';
    ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = top;
    ctx.beginPath(); ctx.arc(mx + 13, my - 7, 26, 0, Math.PI * 2); ctx.fill();
  } else {
    // Sun arcs across the day, low and golden at both ends.
    const sx = lerp(150, 1130, dayT);
    const sy = HORIZON_Y - 30 - Math.sin(dayT * Math.PI) * 215;
    const halo = ctx.createRadialGradient(sx, sy, 6, sx, sy, 170);
    halo.addColorStop(0, glow);
    halo.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 175, sy - 175, 350, 350);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, 27, 0, Math.PI * 2); ctx.fill();
  }

  // Drifting clouds, tinted by the hour.
  ctx.fillStyle = mixColor(low, '#ffffff', 0.45);
  for (let i = 0; i < 7; i++) {
    const speed = 4 + hash(i) * 7;
    const cx = ((hash(i * 13) * 1500 + state.animT * speed) % 1500) - 110;
    const cy = 42 + hash(i * 17) * 150;
    const s = 0.7 + hash(i * 19) * 0.9;
    ctx.globalAlpha = 0.36;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Distant birds, daytime only.
  if (!night) {
    ctx.strokeStyle = 'rgba(30,50,70,0.65)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 5; i++) {
      const bx = ((hash(i * 23) * 1400 + state.animT * (16 + i * 3)) % 1450) - 80;
      const by = 90 + hash(i * 29) * 110 + Math.sin(state.animT * 1.7 + i * 2) * 6;
      const flap = Math.sin(state.animT * 7 + i * 1.8) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function drawFarShore(ctx, state, mid) {
  // Two mountain ridges and a tree line, hazier with distance.
  ridge(ctx, 250, 74, mixColor(mid, '#33506e', 0.4), 11);
  ridge(ctx, 292, 52, mixColor(mid, '#27455c', 0.58), 47);
  ctx.fillStyle = mixColor(mid, '#1e3d33', 0.66);
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 6);
  for (let x = 0; x <= VIEW_W; x += 16) {
    const h = 14 + hash(x * 0.7 + state.spotId.length) * 30;
    ctx.lineTo(x + 8, HORIZON_Y + 6 - h);
    ctx.lineTo(x + 16, HORIZON_Y + 6);
  }
  ctx.lineTo(VIEW_W, HORIZON_Y + 16);
  ctx.lineTo(0, HORIZON_Y + 16);
  ctx.closePath();
  ctx.fill();
}

function ridge(ctx, baseY, amp, colour, seed) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 8);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - hash(x + seed) * 22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, HORIZON_Y + 8);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, state, waterTop, waterDeep, glow) {
  const grad = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW_H);
  grad.addColorStop(0, waterTop);
  grad.addColorStop(0.35, mixColor(waterTop, waterDeep, 0.55));
  grad.addColorStop(1, waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON_Y, VIEW_W, VIEW_H - HORIZON_Y);

  // Sun / moon glitter path.
  const dayT = clamp((state.minute - 360) / 960, 0, 1);
  const gx = state.minute > 1170 ? 1080 : lerp(150, 1130, dayT);
  ctx.fillStyle = glow;
  for (let i = 0; i < 70; i++) {
    const t = hash(i * 31);
    const y = HORIZON_Y + 8 + t * 330;
    const spread = 24 + t * 150;
    const x = gx + (hash(i * 37 + Math.floor(state.animT * 2)) - 0.5) * spread * 2;
    ctx.globalAlpha = 0.1 + hash(i * 41) * 0.3 * (1 - t * 0.5);
    ctx.fillRect(x, y, 14 + t * 46, 2.4);
  }
  ctx.globalAlpha = 1;

  // Wavelets: short bright strokes drifting with the weather's ripple.
  const ripple = weatherOf(state).ripple;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 110; i++) {
    const row = hash(i * 43);
    const y = HORIZON_Y + 14 + row * 372;
    const drift = state.animT * (10 + ripple * 26) * (0.5 + row);
    const x = ((hash(i * 47) * 1400 + drift) % 1400) - 60;
    const w = 16 + row * 52;
    ctx.globalAlpha = 0.08 + ripple * 0.16 * (0.4 + row);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 2.5 - ripple * 2, x + w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Depth shading toward the far, deep water.
  const shade = ctx.createLinearGradient(300, 0, VIEW_W, 0);
  shade.addColorStop(0, 'rgba(0,20,40,0)');
  shade.addColorStop(1, 'rgba(0,20,40,0.12)');
  ctx.fillStyle = shade;
  ctx.fillRect(300, HORIZON_Y, VIEW_W - 300, VIEW_H - HORIZON_Y);
}

function drawShadows(ctx, state) {
  // Cruising silhouettes under the surface: the lake is alive before you cast.
  const species = SPECIES_BY_ID.perch;
  for (const s of state.shadows) {
    drawFish(ctx, species, s.x, s.y, s.size, {
      flip: s.vx < 0, silhouette: true, alpha: 0.16,
      wiggle: state.animT * 5 + s.wobble,
    });
  }
}

function drawSpotScenery(ctx, state) {
  const sc = spotOf(state).scenery;
  // Lily pads with the odd flower.
  const pads = Math.round(sc.lilies * 26);
  for (let i = 0; i < pads; i++) {
    const x = 420 + hash(i * 53 + 9) * 800;
    const y = 400 + hash(i * 59 + 9) * 270;
    const r = 10 + hash(i * 61) * 17;
    const bob = Math.sin(state.animT * 1.4 + i * 1.7) * 2;
    ctx.fillStyle = i % 3 ? '#256b45' : '#2c7a4e';
    ctx.beginPath();
    ctx.moveTo(x, y + bob);
    ctx.ellipse(x, y + bob, r, r * 0.62, 0, 0.22, Math.PI * 2 - 0.22);
    ctx.closePath();
    ctx.fill();
    if (i % 6 === 2) {
      ctx.fillStyle = '#f4a7c3';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 6, y + bob + Math.sin(a) * 4, 6.5, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2b33d';
      ctx.beginPath(); ctx.arc(x, y + bob, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Rocks at the jetty and channel mouth.
  const rocks = Math.round(sc.rocks * 9);
  for (let i = 0; i < rocks; i++) {
    const x = 980 + hash(i * 67) * 280;
    const y = 372 + hash(i * 71) * 120;
    const r = 16 + hash(i * 73) * 30;
    ctx.fillStyle = '#4c5a63';
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.4);
    ctx.lineTo(x - r * 0.4, y - r * 0.55);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
    ctx.lineTo(x + r, y + r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.4, y - r * 0.55);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
    ctx.lineTo(x + r * 0.1, y);
    ctx.closePath();
    ctx.fill();
  }
  // Reeds along the near shore, swaying with the wind.
  const wind = weatherOf(state).wind;
  const clumps = Math.round(sc.reeds * 16);
  for (let i = 0; i < clumps; i++) {
    const baseX = 300 + hash(i * 79 + 3) * 940;
    const baseY = 668 + hash(i * 83) * 44;
    for (let b = 0; b < 6; b++) {
      const h = 74 + hash(i * 89 + b) * 78;
      const sway = Math.sin(state.animT * 1.6 + i + b) * (3 + wind * 7);
      ctx.strokeStyle = b % 2 ? '#2e6b46' : '#3a8455';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(baseX + b * 7 - 18, baseY);
      ctx.quadraticCurveTo(baseX + b * 7 - 18 + sway * 0.4, baseY - h * 0.6,
        baseX + b * 7 - 18 + sway, baseY - h);
      ctx.stroke();
      if (b === 2) {  // cattail head
        ctx.fillStyle = '#6b4a2c';
        ctx.beginPath();
        ctx.ellipse(baseX + b * 7 - 18 + sway, baseY - h + 12, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Dragonflies over the shallows.
  if (state.minute < 1140) {
    for (let i = 0; i < 3; i++) {
      const x = 520 + Math.sin(state.animT * 0.7 + i * 2.4) * 260 + i * 130;
      const y = 428 + Math.cos(state.animT * 1.9 + i * 3.1) * 26;
      ctx.strokeStyle = 'rgba(40,90,110,0.8)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 11, y - 2); ctx.stroke();
      ctx.fillStyle = 'rgba(200,235,255,0.38)';
      const flap = Math.abs(Math.sin(state.animT * 26 + i)) * 5;
      ctx.beginPath(); ctx.ellipse(x, y - 3 - flap * 0.3, 8, 2.4, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 2, y + 2 + flap * 0.3, 7, 2.2, 0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawRipplesAndSplashes(ctx, state) {
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  for (const r of state.ripples) {
    ctx.globalAlpha = Math.max(0, r.alpha);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(235,248,255,0.92)';
  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDockAndAngler(ctx, state) {
  // Wooden dock from the left bank.
  ctx.fillStyle = '#7a5a3c';
  ctx.fillRect(0, DOCK_Y, 318, 16);
  ctx.fillStyle = '#8d6a46';
  for (let x = 4; x < 318; x += 44) ctx.fillRect(x, DOCK_Y + 2, 38, 5);
  ctx.fillStyle = '#5f452c';
  for (const px of [36, 150, 272]) ctx.fillRect(px, DOCK_Y + 14, 13, 128);
  // A bucket and the creel beside the angler.
  ctx.fillStyle = '#b8c4cc';
  ctx.beginPath();
  ctx.moveTo(196, DOCK_Y - 26); ctx.lineTo(232, DOCK_Y - 26);
  ctx.lineTo(227, DOCK_Y); ctx.lineTo(201, DOCK_Y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7d8a94'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(214, DOCK_Y - 26, 17, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#a87f4a';
  ctx.fillRect(38, DOCK_Y - 30, 52, 30);
  ctx.strokeStyle = '#7d5c30'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(38, DOCK_Y - 30 + i * 8); ctx.lineTo(90, DOCK_Y - 30 + i * 8); ctx.stroke();
  }
  if (state.gear.extras.includes('lantern') || state.minute > 1110) {
    const lx = 292, ly = DOCK_Y - 64;
    ctx.strokeStyle = '#3c2e1e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lx, DOCK_Y); ctx.lineTo(lx, ly); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly - 8, 2, lx, ly - 8, 74);
    glow.addColorStop(0, 'rgba(255,196,90,0.75)');
    glow.addColorStop(1, 'rgba(255,196,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 76, ly - 84, 152, 152);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(lx - 8, ly - 18, 16, 20);
    ctx.strokeStyle = '#3c2e1e'; ctx.lineWidth = 2;
    ctx.strokeRect(lx - 8, ly - 18, 16, 20);
  }

  // The angler: a warm silhouette with hat, scarf and a bent rod.
  const ax = 132, ay = DOCK_Y;
  const lean = state.phase === 'fight' ? clamp(state.fight.tension / 100, 0, 1) * 0.16 : 0.03;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(-lean * 0.4);
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(-13, -86, 12, 86);            // legs
  ctx.fillRect(4, -86, 12, 86);
  ctx.fillRect(-16, -6, 20, 7);              // boots
  ctx.fillRect(2, -6, 20, 7);
  ctx.fillStyle = '#c65b39';                 // rust-red coat
  ctx.beginPath();
  ctx.moveTo(-19, -84);
  ctx.quadraticCurveTo(-23, -140, -8, -152);
  ctx.lineTo(15, -152);
  ctx.quadraticCurveTo(24, -118, 19, -84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b33d';                 // scarf
  ctx.fillRect(-11, -158, 27, 11);
  ctx.fillRect(8, -150, 9, 30);
  ctx.fillStyle = '#e8b48c';                 // head
  ctx.beginPath(); ctx.arc(2, -172, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = state.gear.extras.includes('hat') ? '#1d7a6f' : '#8a6a2c';
  ctx.beginPath(); ctx.ellipse(2, -184, 27, 6.5, 0, 0, Math.PI * 2); ctx.fill();  // hat brim
  ctx.beginPath(); ctx.arc(2, -186, 15, Math.PI, 0); ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#c65b39';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -140); ctx.lineTo(52, -118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -128); ctx.lineTo(38, -104); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(52, -118, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: grip in the hands, tip bending under tension.
  const grip = { x: ax + 52, y: ay - 118 };
  const bend = state.phase === 'fight'
    ? clamp(state.fight.tension / 100, 0, 1) * 74
    : state.phase === 'charge' ? state.power * 0.32 : 7;
  const tip = { x: ROD_TIP.x + bend * 0.35, y: ROD_TIP.y + bend };
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 13);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 26 + bend * 0.4, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#31424f';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 13, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d4dc';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 13, 4.5, 0, Math.PI * 2); ctx.fill();
  state._rodTip = tip;
}

function rodTipOf(state) { return state._rodTip || ROD_TIP; }

function drawLineAndBobber(ctx, state) {
  const tip = rodTipOf(state);
  let end = null;
  if (state.phase === 'fly' && state.cast) {
    const c = state.cast;
    const t = c.flyT;
    end = {
      x: lerp(c.fromX, c.x, t),
      y: lerp(c.fromY, c.y, t) - Math.sin(t * Math.PI) * 150,
    };
  } else if ((state.phase === 'wait' || state.phase === 'bite') && state.cast) {
    const c = state.cast;
    const bob = Math.sin(state.animT * 2.6) * 2.4;
    end = { x: c.x + c.bobSlide, y: c.y + bob + c.bobDip * 13 };
  } else if (state.phase === 'fight' && state.fight) {
    const lift = state.fight.leap > 0
      ? Math.sin((1 - state.fight.leap / 0.85) * Math.PI) * 118 : 6;
    end = { x: fishScreenX(state), y: fishScreenY(state) - lift };
  } else if (state.phase === 'aim' || state.phase === 'charge') {
    end = { x: tip.x + 26, y: tip.y + 64 + Math.sin(state.animT * 2.2) * 4 };
  }
  if (!end) return;

  const tension = state.phase === 'fight' ? state.fight.tension : 18;
  const sag = state.phase === 'fight' ? clamp(46 - tension * 0.42, 2, 46) : 30;
  ctx.strokeStyle = tension > 82 ? '#ff5a3c' : tension > 62 ? '#ffb03c' : 'rgba(240,248,255,0.92)';
  ctx.lineWidth = state.phase === 'fight' ? 2.6 : 1.9;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();

  if (state.phase === 'fight') return;   // the fish itself is the end of the line
  drawBobber(ctx, end.x, end.y, state);
}

function drawBobber(ctx, x, y, state) {
  const lantern = state.gear.bobber === 'lantern';
  if (lantern && state.minute > 1050) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 42);
    glow.addColorStop(0, 'rgba(255,214,120,0.8)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 44, y - 44, 88, 88);
  }
  ctx.fillStyle = '#fdfdf8';
  ctx.beginPath(); ctx.arc(x, y, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(x, y, 8.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#17303b';
  ctx.fillRect(x - 1.6, y - 17, 3.2, 9);
  ctx.fillStyle = '#f2b33d';
  ctx.beginPath(); ctx.arc(x, y - 18, 3.4, 0, Math.PI * 2); ctx.fill();
}

function drawFightFish(ctx, state) {
  if (state.phase !== 'fight' || !state.fight) return;
  const f = state.fight;
  const x = fishScreenX(state), y = fishScreenY(state);
  const size = 74 + Math.min(150, f.fish.kg * 17);
  const shake = f.telegraph > 0 ? Math.sin(state.animT * 46) * 4 : 0;
  if (f.leap > 0) {
    const arcT = 1 - f.leap / 0.85;
    const lift = Math.sin(arcT * Math.PI) * 118;
    drawLeapingFish(ctx, f.species, x + shake, y - lift, size * 1.18, arcT, state.animT * 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 34 + arcT * 30, 10 + arcT * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Under the surface but visible: a thrashing, bending shape with spray.
    drawFish(ctx, f.species, x + shake, y, size, {
      alpha: 0.88, bend: f.surge > 0 ? 0.9 : 0.45,
      wiggle: state.animT * (f.surge > 0 ? 17 : 10),
    });
    if (Math.random() < 0.5) {
      state.particles.push({
        x: x + (Math.random() - 0.5) * size * 0.7, y: y - 4,
        vx: (Math.random() - 0.5) * 150, vy: -(70 + Math.random() * 130),
        life: 0.5, t: 0, size: 2 + Math.random() * 3,
      });
    }
  }
}

function drawAimMarker(ctx, state) {
  const maxX = maxCastX(state);
  // Reachable water band and the depth the marker sits over.
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(330, 452, maxX - 330, 196);
  const x = clamp(state.aimX, 330, maxX);
  const y = 470 + clamp((x - 330) / (1210 - 330), 0, 1) * 130;
  const pulse = 1 + Math.sin(state.animT * 4) * 0.12;
  ctx.strokeStyle = 'rgba(255,240,190,0.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(x, y, 30 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y);
  ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9);
  ctx.stroke();
  ctx.fillStyle = 'rgba(10,32,44,0.72)';
  const label = `${depthAtX(state, x).toFixed(1)} m deep`;
  ctx.font = '600 17px "Segoe UI", sans-serif';
  const w = ctx.measureText(label).width + 20;
  roundRect(ctx, x - w / 2, y + 18, w, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + 38);
}

function drawRain(ctx, state) {
  ctx.strokeStyle = 'rgba(210,230,245,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = ((hash(i * 97) * 1400 + state.animT * 190) % 1400) - 60;
    const y = ((hash(i * 101) * 760 + state.animT * 560) % 760) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
