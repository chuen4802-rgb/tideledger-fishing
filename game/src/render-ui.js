// Interface: HUD with the day's count and coins, spot tabs, power and tension
// bars, the catch card, the logbook, the shop and the day-end ledger page.
import { VIEW_W, VIEW_H, FONT, FONT_SERIF, INK, PAPER, GOLD, TEAL, CORAL, clockLabel, phaseOfDay, RENT_GOAL, clamp } from './config.js';
import { SPOTS, bitingNow } from './spots.js';
import { SPECIES, rarityStars, rarityLabel } from './species.js';
import { RODS, BAITS, BOBBERS, EXTRAS, rodOf, baitOf } from './gear.js';
import { spotOf, weatherOf, creelValue, caughtToday, caughtWeight, bestFishToday, speciesUnlocked, dayGrade, fishName } from './state.js';
import { drawFish } from './render-fish.js';
import { roundRect } from './render.js';

function panel(ctx, x, y, w, h, fill = 'rgba(13,34,46,0.82)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253,246,227,0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour = PAPER, align = 'left', weight = 600, font = FONT) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, state) {
  state.uiHits = [];
  // Top ledger bar: title, clock, weather, spot — and the day's worth.
  panel(ctx, 14, 12, VIEW_W - 28, 74);
  text(ctx, 'TIDELEDGER', 34, 46, 31, GOLD, 'left', 800, FONT_SERIF);
  text(ctx, 'one day on Larkmere Lake', 36, 70, 15.5, 'rgba(253,246,227,0.75)');
  text(ctx, clockLabel(state.minute), 372, 48, 34, PAPER, 'center', 800);
  text(ctx, `${phaseOfDay(state.minute)} · ${weatherOf(state).label}`, 372, 72, 16, 'rgba(253,246,227,0.8)', 'center');
  text(ctx, spotOf(state).name, 572, 46, 25, PAPER, 'center', 700);
  text(ctx, spotOf(state).tagline, 572, 70, 15, 'rgba(253,246,227,0.75)', 'center');

  const caught = caughtToday(state);
  const worth = creelValue(state);
  statBox(ctx, 788, 'FISH TODAY', `${caught} · ${caughtWeight(state).toFixed(1)} kg`);
  statBox(ctx, 962, 'CREEL VALUE', `${worth} coins`);
  statBox(ctx, 1136, 'COINS / RENT', `${state.coins} / ${RENT_GOAL}`, state.coins >= RENT_GOAL ? '#8fe3a8' : GOLD);

  drawSpotTabs(ctx, state);
  drawMessage(ctx, state);
  if (state.phase === 'charge') drawPowerBar(ctx, state);
  if (state.phase === 'fight') drawTensionBar(ctx, state);
  if (state.phase === 'bite') drawBitePrompt(ctx, state);
  if (state.phase === 'wait') drawWaitPrompt(ctx, state);
  drawHintBar(ctx, state);
}

function statBox(ctx, cx, label, value, colour = PAPER) {
  text(ctx, label, cx, 34, 13.5, 'rgba(253,246,227,0.65)', 'center', 700);
  text(ctx, value, cx, 64, 25, colour, 'center', 800);
}

function drawSpotTabs(ctx, state) {
  let x = 14;
  for (const spot of SPOTS) {
    const active = spot.id === state.spotId;
    const w = 174;
    ctx.fillStyle = active ? 'rgba(29,122,111,0.92)' : 'rgba(13,34,46,0.66)';
    roundRect(ctx, x, 96, w, 44, 11);
    ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(253,246,227,0.25)';
    ctx.lineWidth = active ? 2.4 : 1.4;
    ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, x + w / 2, 125, 17.5, active ? '#ffffff' : 'rgba(253,246,227,0.85)', 'center', 700);
    state.uiHits.push({ x, y: 96, w, h: 44, action: 'spot', id: spot.id });
    x += w + 10;
  }
  // What is biting here now — spots and times matter, and the game says so.
  const biting = bitingNow(spotOf(state), state.minute, weatherOf(state), baitOf(state)).slice(0, 3);
  if (biting.length) {
    const label = `Biting now: ${biting.join(' · ')}`;
    ctx.font = `600 17px ${FONT}`;
    const w = ctx.measureText(label).width + 30;
    panel(ctx, VIEW_W - w - 14, 96, w, 44, 'rgba(13,34,46,0.62)');
    text(ctx, label, VIEW_W - 14 - w / 2, 124, 17, 'rgba(253,246,227,0.92)', 'center');
  }
}

function drawMessage(ctx, state) {
  if (state.animT > state.messageUntil || !state.message) return;
  ctx.font = `600 21px ${FONT}`;
  const w = Math.min(980, ctx.measureText(state.message).width + 44);
  panel(ctx, (VIEW_W - w) / 2, 150, w, 46, 'rgba(13,34,46,0.78)');
  text(ctx, state.message, VIEW_W / 2, 180, 21, PAPER, 'center');
}

function drawPowerBar(ctx, state) {
  const x = 390, y = 612, w = 500, h = 30;
  panel(ctx, x - 16, y - 40, w + 32, 92);
  text(ctx, 'CAST POWER — release to throw', VIEW_W / 2, y - 14, 19, PAPER, 'center', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, TEAL); grad.addColorStop(0.65, GOLD); grad.addColorStop(1, CORAL);
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w * state.power / 100, h, 9); ctx.fill();
  text(ctx, `${Math.round(state.power)}%`, VIEW_W / 2, y + 23, 20, '#ffffff', 'center', 800);
}

function drawTensionBar(ctx, state) {
  const f = state.fight;
  const x = 340, y = 600, w = 600, h = 34;
  panel(ctx, x - 18, y - 74, w + 36, 128);
  const label = f.telegraph > 0 ? `${f.species.name.toUpperCase()} IS ABOUT TO SURGE — EASE OFF!`
    : f.surge > 0 ? 'SURGE! GIVE LINE OR IT SNAPS!'
    : `${f.species.name.toUpperCase()} ON THE LINE — ${f.dist.toFixed(1)} m out`;
  text(ctx, label, VIEW_W / 2, y - 40, 24, f.surge > 0 || f.telegraph > 0 ? '#ffb03c' : PAPER, 'center', 800);
  text(ctx, f.reeling ? 'REELING…' : 'HOLD SPACE / MOUSE TO REEL', VIEW_W / 2, y - 14, 16.5, 'rgba(253,246,227,0.8)', 'center', 700);
  // Green safe, amber warning, red snap zone.
  const zones = [[0, 55, '#3fae6a'], [55, 80, '#f2b33d'], [80, 100, '#e4572e']];
  for (const [from, to, colour] of zones) {
    ctx.fillStyle = colour;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + w * from / 100, y, w * (to - from) / 100, h);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8); ctx.stroke();
  const tx = x + w * clamp(f.tension, 0, 100) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tx, y - 9); ctx.lineTo(tx - 9, y - 24); ctx.lineTo(tx + 9, y - 24);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2.5, y - 4, 5, h + 8);
  text(ctx, 'LINE TENSION', x, y + h + 24, 15, 'rgba(253,246,227,0.75)', 'left', 700);
  text(ctx, f.tension > 80 ? 'DANGER' : f.tension < 12 ? 'TOO SLACK!' : 'STEADY',
    x + w, y + h + 24, 16, f.tension > 80 || f.tension < 12 ? CORAL : '#8fe3a8', 'right', 800);
}

function drawBitePrompt(ctx, state) {
  const species = state.cast.species;
  const style = species.bite === 'plunge' ? 'The bobber vanished!'
    : species.bite === 'drag' ? 'The bobber is sliding away!'
    : 'A true dip — not a nibble!';
  const pulse = 1 + Math.sin(state.animT * 14) * 0.05;
  ctx.save();
  ctx.translate(VIEW_W / 2, 232);
  ctx.scale(pulse, pulse);
  panel(ctx, -300, -40, 600, 84, 'rgba(160,52,24,0.9)');
  text(ctx, 'STRIKE NOW!', 0, 2, 40, '#ffffff', 'center', 900);
  text(ctx, `${style}  (SPACE / CLICK)`, 0, 30, 18, 'rgba(255,255,255,0.9)', 'center', 700);
  ctx.restore();
}

function drawWaitPrompt(ctx, state) {
  const cast = state.cast;
  if (!cast) return;
  const label = cast.bobDip > 0.2 ? 'A nibble… wait for the true bite'
    : `Watch the bobber · ${cast.depth.toFixed(1)} m deep · ${baitOf(state).name}`;
  ctx.font = `600 19px ${FONT}`;
  const w = ctx.measureText(label).width + 40;
  panel(ctx, (VIEW_W - w) / 2, 204, w, 42, 'rgba(13,34,46,0.66)');
  text(ctx, label, VIEW_W / 2, 232, 19, PAPER, 'center');
}

export function hintFor(state) {
  switch (state.phase) {
    case 'aim': return 'Mouse / ← → aim · HOLD SPACE to charge cast · 1–4 spots · L log · B shop';
    case 'charge': return 'Release SPACE to throw — further casts reach deeper water and bigger fish';
    case 'fly': return 'The bobber flies…';
    case 'wait': return 'Read the bobber: shy taps are nibbles, the true bite dips, plunges or slides';
    case 'bite': return 'STRIKE! SPACE or click, before it spits the hook';
    case 'fight': return 'Hold to reel, release to give line · red tension snaps, slack line drops the hook';
    case 'landed': return 'SPACE / click to put it in the creel';
    case 'log': return 'ESC or L to close the logbook';
    case 'shop': return 'Click gear to buy and equip · S sells the creel · ESC or B to close';
    case 'dayend': return 'Press R to fish another day';
    default: return '';
  }
}

function drawHintBar(ctx, state) {
  panel(ctx, 14, VIEW_H - 48, VIEW_W - 28, 38, 'rgba(13,34,46,0.72)');
  text(ctx, hintFor(state), VIEW_W / 2, VIEW_H - 23, 18.5, 'rgba(253,246,227,0.94)', 'center', 600);
  text(ctx, `${rodOf(state).name} · ${baitOf(state).name}${state.muted ? ' · muted (M)' : ''}`,
    30, VIEW_H - 23, 15.5, 'rgba(253,246,227,0.6)', 'left');
}

// ---- Catch card ----
export function drawLandedCard(ctx, state) {
  const { fish, species, isNewSpecies, isRecord } = state.landed;
  ctx.fillStyle = 'rgba(8,24,34,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 330, y = 150, w = 620, h = 420;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, isNewSpecies ? 'NEW SPECIES!' : isRecord ? 'NEW RECORD!' : 'LANDED!',
    VIEW_W / 2, y + 52, 30, CORAL, 'center', 900);
  // The fish, big, over a painted water band.
  const band = ctx.createLinearGradient(0, y + 76, 0, y + 250);
  band.addColorStop(0, '#7fc4dd'); band.addColorStop(1, '#2e7fa8');
  ctx.fillStyle = band;
  roundRect(ctx, x + 36, y + 76, w - 72, 176, 14); ctx.fill();
  drawFish(ctx, species, VIEW_W / 2, y + 164, 380, { bend: 0.25, wiggle: state.animT * 6 });
  text(ctx, species.name, VIEW_W / 2, y + 300, 38, INK, 'center', 800, FONT_SERIF);
  text(ctx, `${rarityStars(species.rarity)}  ${rarityLabel(species.rarity)}`, VIEW_W / 2, y + 332, 21, '#b07d1f', 'center', 700);
  text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.cm} cm · worth ${fish.value} coins`,
    VIEW_W / 2, y + 368, 24, INK, 'center', 700);
  text(ctx, `Fish today: ${caughtToday(state)} · creel worth ${creelValue(state)} coins · SPACE to continue`,
    VIEW_W / 2, y + 400, 17.5, 'rgba(23,48,59,0.75)', 'center');
}

// ---- Logbook ----
export function drawLogbook(ctx, state) {
  ctx.fillStyle = 'rgba(8,24,34,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 52, y = 34, w = VIEW_W - 104, h = VIEW_H - 68;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#b07d1f'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'THE TIDELEDGER — LOGBOOK', x + 36, y + 50, 32, INK, 'left', 800, FONT_SERIF);
  text(ctx, `Species ${speciesUnlocked(state)} / ${SPECIES.length} · fish today ${caughtToday(state)} · ${caughtWeight(state).toFixed(1)} kg`,
    x + w - 36, y + 52, 21, TEAL, 'right', 700);
  ctx.strokeStyle = 'rgba(23,48,59,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 36, y + 70); ctx.lineTo(x + w - 36, y + 70); ctx.stroke();

  // Species grid: unlocked in colour, the rest as silhouettes with hints.
  const cols = 4, cellW = 196, cellH = 122, gx = x + 36, gy = y + 84;
  SPECIES.forEach((species, i) => {
    const cx = gx + (i % cols) * (cellW + 10);
    const cy = gy + Math.floor(i / cols) * (cellH + 10);
    const entry = state.logbook[species.id];
    ctx.fillStyle = entry ? '#ffffff' : 'rgba(23,48,59,0.07)';
    roundRect(ctx, cx, cy, cellW, cellH, 12); ctx.fill();
    ctx.strokeStyle = entry ? 'rgba(176,125,31,0.55)' : 'rgba(23,48,59,0.16)';
    ctx.lineWidth = 1.6; ctx.stroke();
    drawFish(ctx, species, cx + cellW / 2 - 10, cy + 42, 116, { silhouette: !entry, wiggle: i * 1.3 });
    text(ctx, entry ? species.name : '???', cx + cellW / 2, cy + 88, 18.5, INK, 'center', 700);
    text(ctx, entry ? `${rarityStars(species.rarity)} · best ${entry.bestKg.toFixed(2)} kg · ×${entry.count}`
      : `${rarityStars(species.rarity)} · not yet caught`,
      cx + cellW / 2, cy + 110, 15, entry ? '#b07d1f' : 'rgba(23,48,59,0.5)', 'center', 600);
  });

  // Today's ledger page on the right.
  const lx = gx + cols * (cellW + 10) + 18, lw = x + w - lx - 36;
  ctx.fillStyle = 'rgba(29,122,111,0.1)';
  roundRect(ctx, lx, gy, lw, cellH * 4 + 30, 12); ctx.fill();
  text(ctx, "TODAY'S CATCH", lx + 20, gy + 36, 21, INK, 'left', 800);
  const all = [...state.sold, ...state.creel];
  let ly = gy + 64;
  for (const fish of all.slice(-10)) {
    text(ctx, fishName(fish), lx + 20, ly, 15.5, INK, 'left', 600);
    text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.value}c`, lx + lw - 20, ly, 15.5, TEAL, 'right', 700);
    ly += 26;
  }
  if (!all.length) text(ctx, 'Nothing yet — the day is young.', lx + 20, ly, 17, 'rgba(23,48,59,0.6)');
  const best = bestFishToday(state);
  const footY = gy + cellH * 4 + 30 - 92;
  ctx.strokeStyle = 'rgba(23,48,59,0.25)';
  ctx.beginPath(); ctx.moveTo(lx + 20, footY); ctx.lineTo(lx + lw - 20, footY); ctx.stroke();
  text(ctx, `Sold today: ${state.earnedToday} coins`, lx + 20, footY + 30, 18.5, INK, 'left', 700);
  text(ctx, `Creel worth: ${creelValue(state)} coins`, lx + 20, footY + 58, 18.5, INK, 'left', 700);
  if (best) text(ctx, `Best: ${fishName(best)} (${best.value}c)`, lx + 20, footY + 86, 16.5, 'rgba(23,48,59,0.7)');
  text(ctx, 'ESC / L — back to the water', VIEW_W / 2, y + h - 22, 17, 'rgba(23,48,59,0.6)', 'center');
}

// ---- Shop ----
export function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(8,24,34,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 52, y = 34, w = VIEW_W - 104, h = VIEW_H - 68;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#b07d1f'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'DOCKSIDE SHOP', x + 36, y + 50, 32, INK, 'left', 800, FONT_SERIF);
  text(ctx, `Coins: ${state.coins}   ·   rent goal ${RENT_GOAL} by 22:00`, x + w - 36, y + 52, 22, TEAL, 'right', 800);

  // Sell counter.
  const sellY = y + 78;
  ctx.fillStyle = 'rgba(242,179,61,0.22)';
  roundRect(ctx, x + 36, sellY, w - 72, 64, 12); ctx.fill();
  text(ctx, `Sell the creel: ${state.creel.length} fish worth ${creelValue(state)} coins`,
    x + 60, sellY + 41, 23, INK, 'left', 700);
  const btnW = 220;
  ctx.fillStyle = state.creel.length ? TEAL : 'rgba(23,48,59,0.3)';
  roundRect(ctx, x + w - 60 - btnW, sellY + 10, btnW, 44, 10); ctx.fill();
  text(ctx, 'SELL ALL  (S)', x + w - 60 - btnW / 2, sellY + 39, 20, '#ffffff', 'center', 800);
  state.uiHits.push({ x: x + w - 60 - btnW, y: sellY + 10, w: btnW, h: 44, action: 'sell' });
  text(ctx, `Earned today so far: ${state.earnedToday} coins · fish today ${caughtToday(state)} · ${caughtWeight(state).toFixed(1)} kg`,
    x + 60, sellY + 92, 18, 'rgba(23,48,59,0.75)');

  const columns = [
    { title: 'RODS — cast & control', items: RODS, kind: 'rod' },
    { title: 'BAIT — who visits', items: BAITS, kind: 'bait' },
    { title: 'BOBBERS & EXTRAS', items: [...BOBBERS, ...EXTRAS], kind: 'misc' },
  ];
  const colW = (w - 72 - 24) / 3;
  columns.forEach((col, ci) => {
    const cx = x + 36 + ci * (colW + 12);
    let cy = sellY + 114;
    text(ctx, col.title, cx + 4, cy, 18.5, CORAL, 'left', 800);
    cy += 14;
    for (const item of col.items) {
      const rowH = col.items.length > 5 ? 64 : 72;
      drawShopRow(ctx, state, item, col.kind, cx, cy, colW, rowH);
      cy += rowH + 8;
    }
  });
}

function drawShopRow(ctx, state, item, kind, x, y, w, h) {
  const equipped = state.gear.rod === item.id || state.gear.bait === item.id
    || state.gear.bobber === item.id || state.gear.extras.includes(item.id);
  const owned = equipped || state.gear.owned?.includes(item.id);
  const afford = state.coins >= item.price;
  ctx.fillStyle = equipped ? 'rgba(29,122,111,0.16)' : '#ffffff';
  roundRect(ctx, x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = equipped ? TEAL : 'rgba(23,48,59,0.18)';
  ctx.lineWidth = equipped ? 2.4 : 1.4; ctx.stroke();
  text(ctx, item.name, x + 14, y + 26, 19, INK, 'left', 700);
  const priceLabel = equipped ? 'EQUIPPED' : owned ? 'OWNED' : item.price === 0 ? 'FREE' : `${item.price} coins`;
  text(ctx, priceLabel, x + w - 14, y + 26, 17.5,
    equipped ? TEAL : afford || owned ? '#b07d1f' : 'rgba(23,48,59,0.4)', 'right', 800);
  // Wrap the description to the column.
  ctx.font = `500 15px ${FONT}`;
  const words = item.desc.split(' ');
  let line = '', ly = y + 45;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > w - 28 && line) {
      text(ctx, line, x + 14, ly, 15, 'rgba(23,48,59,0.72)', 'left', 500);
      ly += 17; line = word;
      if (ly > y + h - 6) break;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line && ly <= y + h - 6) text(ctx, line, x + 14, ly, 15, 'rgba(23,48,59,0.72)', 'left', 500);
  state.uiHits.push({ x, y, w, h, action: 'buy', id: item.id, kind });
}

// ---- Day end ----
export function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(6,16,28,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 290, y = 84, w = 700, h = 540;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke();
  const [grade, verdict] = dayGrade(state);
  text(ctx, 'THE DAY IS DONE', VIEW_W / 2, y + 62, 36, INK, 'center', 800, FONT_SERIF);
  text(ctx, verdict, VIEW_W / 2, y + 96, 21, TEAL, 'center', 700);
  // Grade seal.
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x + w - 92, y + 92, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b07d1f'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, grade, x + w - 92, y + 110, 52, INK, 'center', 900, FONT_SERIF);

  const best = bestFishToday(state);
  const rows = [
    ['Fish caught', `${caughtToday(state)}  (${caughtWeight(state).toFixed(1)} kg)`],
    ['Species in the logbook', `${speciesUnlocked(state)} / ${SPECIES.length}`],
    ['Coins earned today', `${state.earnedToday}`],
    ['Still in the creel', `${creelValue(state)} coins`],
    ['Boat rent', state.earnedToday + creelValue(state) >= RENT_GOAL ? `PAID (${RENT_GOAL})` : `${RENT_GOAL} — short by ${RENT_GOAL - state.earnedToday - creelValue(state)}`],
    ['Best fish', best ? `${fishName(best)} · ${best.kg.toFixed(2)} kg · ${best.value} coins` : '—'],
    ['Casts made', `${state.casts}`],
  ];
  let ry = y + 152;
  for (const [label, value] of rows) {
    text(ctx, label, x + 64, ry, 22, 'rgba(23,48,59,0.75)', 'left', 600);
    text(ctx, value, x + w - 64, ry, 23, INK, 'right', 800);
    ctx.strokeStyle = 'rgba(23,48,59,0.14)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 64, ry + 12); ctx.lineTo(x + w - 64, ry + 12); ctx.stroke();
    ry += 46;
  }
  if (best) {
    const species = SPECIES.find((s) => s.id === best.speciesId);
    drawFish(ctx, species, VIEW_W / 2, ry + 34, 250, { wiggle: state.animT * 5 });
  }
  text(ctx, 'Press R to fish another day', VIEW_W / 2, y + h - 30, 20, TEAL, 'center', 800);
}
