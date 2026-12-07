// Siaran Langsung FC - shared constants: pitch geometry, kits, formations.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PITCH = { x: 96, y: 118, w: 1088, h: 484 };
export const GOAL = { depth: 34, mouth: 118 };
export const MATCH_SECONDS = 180; // real seconds for a full 90 minute match
export const TEAM_RED = 0;
export const TEAM_BLUE = 1;

export const KITS = [
  { name: "MERAH", short: "MER", shirt: "#d7263d", trim: "#ffffff", shorts: "#ffffff", socks: "#d7263d", keeper: "#ffd23f" },
  { name: "BIRU", short: "BIR", shirt: "#1d4ed8", trim: "#facc15", shorts: "#0f2352", socks: "#1d4ed8", keeper: "#22c55e" },
];

// 7v7 shape: keeper, two defenders, two midfielders, two forwards.
// fx/fy are fractions of the pitch for the team attacking right.
export const FORMATION = [
  { role: "GK", number: 1, fx: 0.035, fy: 0.50 },
  { role: "DEF", number: 4, fx: 0.20, fy: 0.28 },
  { role: "DEF", number: 5, fx: 0.20, fy: 0.72 },
  { role: "MID", number: 8, fx: 0.42, fy: 0.32 },
  { role: "MID", number: 10, fx: 0.42, fy: 0.68 },
  { role: "FWD", number: 9, fx: 0.66, fy: 0.38 },
  { role: "FWD", number: 11, fx: 0.66, fy: 0.62 },
];

export const SKIN_TONES = ["#f2c79b", "#d99e6a", "#a9713f", "#7c4a26", "#f7d7b0", "#c98a54", "#8a5a33"];
export const HAIR_COLORS = ["#1a120b", "#2d1b0e", "#0d0d0d", "#4a2c14", "#151515", "#332211", "#201409"];
export const BOARD_TEXTS = ["KOPI SENJA", "SATE MADURA", "TOKO BERKAH", "RADIO KOTA", "MIE AYAM 99", "SIARAN LANGSUNG FC", "BAKSO SOLO", "ES TEH MANIS"];

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.hypot(dx, dy); }
export function lerp(a, b, t) { return a + (b - a) * t; }
// Deterministic pseudo-random from an integer seed, for crowd and confetti.
export function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export function pitchX(fx) { return PITCH.x + fx * PITCH.w; }
export function pitchY(fy) { return PITCH.y + fy * PITCH.h; }
export function formatClock(matchMinutes) {
  const total = Math.max(0, Math.floor(matchMinutes * 60));
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return mm + ":" + ss;
}
