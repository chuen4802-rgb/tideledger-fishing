// Tideledger — shared constants: canvas geometry, the day clock, palette and tuning.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HORIZON_Y = 318;          // where sky meets water
export const DOCK_X = 118;             // the angler stands here
export const DOCK_Y = 452;             // dock deck height
export const ROD_TIP = { x: 268, y: 300 };
export const DAY_START_MIN = 6 * 60;   // 06:00, first light
export const DAY_END_MIN = 22 * 60;    // 22:00, lanterns out
export const RENT_GOAL = 300;          // coins owed for the boat by nightfall
export const CAST_MINUTES = 9;         // clock cost of one cast-and-wait
export const FIGHT_MINUTES = 4;

export const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';
export const FONT_SERIF = 'Georgia, "Times New Roman", serif';

export const INK = '#17303b';
export const PAPER = '#fdf6e3';
export const PAPER_DIM = '#e9dcbc';
export const GOLD = '#f2b33d';
export const TEAL = '#1d7a6f';
export const CORAL = '#e4572e';

// Sky keyframes through the day: [minute, top, mid, low, sunGlow, waterTop, waterDeep]
export const SKY_KEYS = [
  [360,  '#2e4a7a', '#7d6a9e', '#f2a65a', '#ffd9a0', '#3d6e8c', '#173a52'],
  [480,  '#3a7bd5', '#7fb2e5', '#cfe8f7', '#fff3c4', '#2e7fa8', '#14506e'],
  [720,  '#2f7fd0', '#79b8ec', '#dff2fb', '#ffffff', '#2b8ab5', '#155a7d'],
  [1020, '#3a6fb8', '#8fb0dd', '#f7d9a8', '#ffe9b8', '#35779e', '#1a4a68'],
  [1140, '#46356e', '#b85c5e', '#ff9e57', '#ffc46b', '#5d74a3', '#2a4066'],
  [1230, '#1c2447', '#3d3a6e', '#8a5a7d', '#e8a87c', '#3a5480', '#1c3050'],
  [1320, '#0d1633', '#1d2a52', '#33477a', '#cfe0ff', '#2c4468', '#14263f'],
];

// Weather table: bite rate multiplier, ripple strength, label.
export const WEATHERS = {
  clear:  { label: 'Clear',  bite: 1.0,  ripple: 0.5, rain: 0,    wind: 0.2 },
  breeze: { label: 'Breeze', bite: 1.15, ripple: 1.0, rain: 0,    wind: 1.0 },
  rain:   { label: 'Fine rain', bite: 1.3, ripple: 0.8, rain: 1, wind: 0.4 },
  mist:   { label: 'Mist',   bite: 0.9,  ripple: 0.3, rain: 0,    wind: 0.1 },
};

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

// Interpolate two #rrggbb colours.
export function mixColor(c1, c2, t) {
  const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
  const r = Math.round(lerp(a >> 16, b >> 16, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}

// Sky palette for a minute of the day, blended between keyframes.
export function skyAt(minute) {
  const keys = SKY_KEYS;
  if (minute <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (minute <= keys[i][0]) {
      const t = (minute - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
      return keys[i - 1].slice(1).map((c, j) => mixColor(c, keys[i][j + 1], t));
    }
  }
  return keys[keys.length - 1].slice(1);
}

export function clockLabel(minute) {
  const h = Math.floor(minute / 60), m = Math.floor(minute % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function phaseOfDay(minute) {
  if (minute < 480) return 'Dawn';
  if (minute < 660) return 'Morning';
  if (minute < 900) return 'Midday';
  if (minute < 1080) return 'Afternoon';
  if (minute < 1200) return 'Dusk';
  return 'Night';
}
