// Drawing fish that look like their species: body plan, pattern, fins and eye
// all come from the species table. Used in the water, on the catch card and
// in the logbook (silhouette until unlocked).

const BODY_PLAN = {
  deep:    { depth: 0.46, head: 0.30, tail: 0.30 },
  slender: { depth: 0.30, head: 0.26, tail: 0.26 },
  long:    { depth: 0.17, head: 0.20, tail: 0.16 },
  catfish: { depth: 0.34, head: 0.36, tail: 0.24 },
  koi:     { depth: 0.38, head: 0.28, tail: 0.34 },
  pike:    { depth: 0.24, head: 0.40, tail: 0.24 },
};

// One fish, centred at (x, y), nose pointing left unless flip is set.
// bend curls the tail (fighting fish), wiggle animates the swim.
export function drawFish(ctx, species, x, y, length, opts = {}) {
  const { flip = false, silhouette = false, bend = 0, wiggle = 0, alpha = 1 } = opts;
  const plan = BODY_PLAN[species.shape] || BODY_PLAN.slender;
  const L = length, D = length * plan.depth;
  const body = silhouette ? '#22333d' : species.body;
  const belly = silhouette ? '#22333d' : species.belly;
  const fin = silhouette ? '#1a2933' : species.fin;
  const mark = silhouette ? '#22333d' : species.mark;
  const sway = Math.sin(wiggle) * L * 0.045 + bend * L * 0.16;

  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;

  // Tail fin (forked, except eel and catfish which carry a rounded fan).
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tailX = L * 0.5;
  if (species.shape === 'long' || species.shape === 'catfish') {
    ctx.moveTo(tailX - L * 0.06, -D * 0.28);
    ctx.quadraticCurveTo(tailX + L * plan.tail, sway - D * 0.5, tailX + L * plan.tail * 0.9, sway);
    ctx.quadraticCurveTo(tailX + L * plan.tail, sway + D * 0.5, tailX - L * 0.06, D * 0.28);
  } else {
    ctx.moveTo(tailX - L * 0.04, 0);
    ctx.quadraticCurveTo(tailX + L * plan.tail * 0.7, sway - D * 0.72, tailX + L * plan.tail, sway - D * 0.78);
    ctx.quadraticCurveTo(tailX + L * plan.tail * 0.45, sway, tailX + L * plan.tail, sway + D * 0.78);
    ctx.quadraticCurveTo(tailX + L * plan.tail * 0.7, sway + D * 0.72, tailX - L * 0.04, 0);
  }
  ctx.closePath();
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.08, -D * 0.46);
  ctx.quadraticCurveTo(L * 0.12, -D * (species.shape === 'deep' ? 0.95 : 0.8), L * 0.3, -D * 0.4);
  ctx.quadraticCurveTo(L * 0.1, -D * 0.34, -L * 0.08, -D * 0.46);
  ctx.fill();

  // Body: a tapered lens, fuller at the head, narrow at the tail stalk.
  const grad = ctx.createLinearGradient(0, -D / 2, 0, D / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L / 2, 0);
  ctx.bezierCurveTo(-L * 0.34, -D * 0.62, L * 0.05, -D * 0.58, tailX, sway * 0.55 - D * 0.1);
  ctx.quadraticCurveTo(tailX + L * 0.02, sway * 0.55, tailX, sway * 0.55 + D * 0.1);
  ctx.bezierCurveTo(L * 0.05, D * 0.58, -L * 0.34, D * 0.6, -L / 2, 0);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) drawPattern(ctx, species, L, D, mark, sway);

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.2, D * 0.08);
  ctx.quadraticCurveTo(-L * 0.02, D * 0.42, -L * 0.06, D * 0.55);
  ctx.quadraticCurveTo(-L * 0.2, D * 0.4, -L * 0.26, D * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.2, L * 0.012);
  ctx.beginPath();
  ctx.arc(-L * (0.5 - plan.head * 0.55), 0, D * 0.42, -1.15, 1.15);
  ctx.stroke();

  if (species.shape === 'catfish') drawWhiskers(ctx, L, D, mark);
  if (species.shape === 'pike') drawPikeJaw(ctx, L, D);

  const eyeX = -L * 0.4, eyeY = -D * 0.14, eyeR = Math.max(2, L * 0.032);
  ctx.fillStyle = silhouette ? '#22333d' : '#fdfdf8';
  ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = silhouette ? '#16242d' : (species.id === 'tench' ? '#c8432b' : '#14242e');
  ctx.beginPath(); ctx.arc(eyeX - eyeR * 0.25, eyeY, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.lineWidth = Math.max(1.2, L * 0.014);
  ctx.beginPath();
  ctx.arc(-L * 0.5, D * 0.05, L * 0.045, -0.7, 0.9);
  ctx.stroke();

  ctx.restore();
}

function drawPattern(ctx, species, L, D, mark, sway) {
  ctx.save();
  // Clip to the body lens so markings never spill into the water.
  ctx.beginPath();
  ctx.moveTo(-L / 2, 0);
  ctx.bezierCurveTo(-L * 0.34, -D * 0.62, L * 0.05, -D * 0.58, L * 0.5, sway * 0.55 - D * 0.1);
  ctx.quadraticCurveTo(L * 0.52, sway * 0.55, L * 0.5, sway * 0.55 + D * 0.1);
  ctx.bezierCurveTo(L * 0.05, D * 0.58, -L * 0.34, D * 0.6, -L / 2, 0);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = mark;
  ctx.globalAlpha *= 0.75;
  if (species.pattern === 'bands') {
    for (let i = 0; i < 5; i++) {
      const bx = -L * 0.28 + i * L * 0.17;
      ctx.beginPath();
      ctx.ellipse(bx, sway * i * 0.12, L * 0.045, D * 0.62, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    // Deterministic speckle so a species always wears the same coat.
    let seed = species.id.length * 7919 + species.id.charCodeAt(0) * 131;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let i = 0; i < 46; i++) {
      const sx = -L * 0.46 + rand() * L * 0.92;
      const sy = (rand() - 0.5) * D * 0.85;
      ctx.beginPath();
      ctx.arc(sx, sy, L * (0.012 + rand() * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = mark;
    ctx.lineWidth = Math.max(1, L * 0.008);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 9; col++) {
        const sx = -L * 0.36 + col * L * 0.1 + (row % 2) * L * 0.05;
        const sy = -D * 0.3 + row * D * 0.2;
        ctx.beginPath();
        ctx.arc(sx, sy, L * 0.052, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'patches') {
    const blobs = [[-0.3, -0.16, 0.16], [-0.05, 0.14, 0.2], [0.18, -0.12, 0.15], [0.36, 0.1, 0.11]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(bx * L, by * D + sway * 0.3, br * L, br * D * 1.15, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWhiskers(ctx, L, D, mark) {
  ctx.strokeStyle = mark;
  ctx.lineWidth = Math.max(1.4, L * 0.014);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-L * 0.48, side * D * 0.08);
    ctx.quadraticCurveTo(-L * 0.68, side * D * 0.3, -L * 0.6, side * D * 0.62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-L * 0.47, side * D * 0.16);
    ctx.quadraticCurveTo(-L * 0.62, side * D * 0.44, -L * 0.5, side * D * 0.78);
    ctx.stroke();
  }
}

function drawPikeJaw(ctx, L, D) {
  ctx.strokeStyle = 'rgba(20,40,50,0.6)';
  ctx.lineWidth = Math.max(1.4, L * 0.016);
  ctx.beginPath();
  ctx.moveTo(-L * 0.5, D * 0.02);
  ctx.lineTo(-L * 0.24, D * 0.1);
  ctx.stroke();
  ctx.fillStyle = '#fdfdf8';
  for (let i = 0; i < 5; i++) {
    const tx = -L * 0.48 + i * L * 0.045;
    ctx.beginPath();
    ctx.moveTo(tx, D * 0.03);
    ctx.lineTo(tx + L * 0.012, D * 0.11);
    ctx.lineTo(tx + L * 0.024, D * 0.03);
    ctx.fill();
  }
}

// A leaping fish arcing out of the water, nose up, tail kicking spray.
export function drawLeapingFish(ctx, species, x, y, length, arcT, wiggle) {
  const angle = -0.9 + arcT * 1.5;         // rises nose-first, falls head-down
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  drawFish(ctx, species, 0, 0, length, { bend: 0.7, wiggle });
  ctx.restore();
}
