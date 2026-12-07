// Match state machine: clock, score, kickoff, goal celebration,
// fouls, offside, throw-ins and the full-time whistle.
import { PITCH, MATCH_SECONDS, clamp } from "./config.js";
import { createTeam, resetFormation } from "./players.js";
import { createBall } from "./ball.js";
import { playWhistle, playGoalRoar } from "./audio.js";

export const S = {
  phase: "title", // title | play | goal | restart | fulltime
  phaseTimer: 0,
  time: 0,
  clockMinutes: 0,
  score: [0, 0],
  players: [],
  ball: null,
  controlled: null,
  charge: 0,
  charging: false,
  banner: "",
  bannerSub: "",
  bannerTimer: 0,
  crowd: 0.12,
  confetti: [],
  stats: freshStats(),
  lastScorer: -1,
  restartTeam: 0,
  message: "",
};

export function freshStats() {
  return {
    shots: [0, 0], onTarget: [0, 0], passes: [0, 0], tackles: [0, 0],
    fouls: [0, 0], possessionTime: [0, 0],
  };
}

export function newMatch() {
  S.players = [...createTeam(0), ...createTeam(1)];
  S.ball = createBall();
  S.score = [0, 0];
  S.clockMinutes = 0;
  S.stats = freshStats();
  S.phase = "title";
  S.banner = ""; S.bannerTimer = 0; S.charge = 0; S.charging = false;
  kickoffSetup(0);
}

export function kickoffSetup(teamWithBall) {
  resetFormation(S.players);
  const midX = PITCH.x + PITCH.w / 2, midY = PITCH.y + PITCH.h / 2;
  S.ball.x = midX; S.ball.y = midY; S.ball.vx = 0; S.ball.vy = 0; S.ball.z = 0; S.ball.vz = 0;
  S.ball.trail.length = 0; S.ball.passTarget = null; S.ball.shotByTeam = -1;
  const taker = S.players.find((p) => p.team === teamWithBall && p.role === "FWD");
  taker.x = midX - (teamWithBall === 0 ? 22 : -22); taker.y = midY;
  taker.facing = teamWithBall === 0 ? 1 : -1;
  S.ball.owner = taker;
  S.ball.lastTouchTeam = teamWithBall;
  pickControlled();
}

export function startPlay() {
  if (S.phase === "fulltime") newMatch();
  S.phase = "play";
  playWhistle(false);
  showBanner("KICK OFF", "Merah menyerang ke kanan", 1.6);
}

export function showBanner(text, sub, seconds) {
  S.banner = text; S.bannerSub = sub || ""; S.bannerTimer = seconds || 2;
}

export function pickControlled() {
  const reds = S.players.filter((p) => p.team === 0 && p.role !== "GK");
  if (S.ball.owner && S.ball.owner.team === 0) { S.controlled = S.ball.owner; return; }
  let best = null, bestD = 1e9;
  for (const p of reds) {
    const d = Math.hypot(p.x - S.ball.x, p.y - S.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  S.controlled = best;
}

export function onGoal(team) {
  S.score[team]++;
  S.stats.onTarget[team]++;
  S.lastScorer = team;
  S.phase = "goal";
  S.phaseTimer = 3.4;
  S.crowd = 1;
  S.ball.owner = null;
  for (const p of S.players) if (p.team === team) p.celebrate = 3.2;
  spawnConfetti(team);
  playWhistle(false);
  playGoalRoar();
  showBanner(team === 0 ? "GOL! MERAH" : "GOL! BIRU",
    "Skor MER " + S.score[0] + " - " + S.score[1] + " BIR", 3.2);
}

export function spawnConfetti(team) {
  S.confetti = [];
  const colors = team === 0 ? ["#d7263d", "#ffffff", "#ffd23f"] : ["#1d4ed8", "#facc15", "#ffffff"];
  for (let i = 0; i < 150; i++) {
    S.confetti.push({
      x: 120 + Math.random() * 1040, y: -20 - Math.random() * 260,
      vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
      color: colors[i % colors.length], w: 6 + Math.random() * 6,
    });
  }
}

export function onOutOfPlay(kind, side) {
  // Simplified restarts that keep the match flowing: throw-in, corner or goal kick.
  const last = S.ball.lastTouchTeam;
  if (kind === "outSide") {
    const team = 1 - last;
    const taker = nearestOutfield(team, S.ball.x, S.ball.y);
    placeRestart(taker, clamp(S.ball.x, PITCH.x + 30, PITCH.x + PITCH.w - 30),
      side === 0 ? PITCH.y + 8 : PITCH.y + PITCH.h - 8);
    showBanner("LEMPARAN KE DALAM", team === 0 ? "Bola untuk Merah" : "Bola untuk Biru", 1.4);
  } else {
    const defendingTeam = side; // goal on the left is defended by red
    if (last === defendingTeam) {
      const team = 1 - defendingTeam;
      const taker = nearestOutfield(team, side === 0 ? PITCH.x : PITCH.x + PITCH.w, PITCH.y);
      placeRestart(taker, side === 0 ? PITCH.x + 16 : PITCH.x + PITCH.w - 16,
        S.ball.y < PITCH.y + PITCH.h / 2 ? PITCH.y + 16 : PITCH.y + PITCH.h - 16);
      showBanner("TENDANGAN SUDUT", team === 0 ? "Corner untuk Merah" : "Corner untuk Biru", 1.5);
    } else {
      const keeper = S.players.find((p) => p.team === defendingTeam && p.role === "GK");
      placeRestart(keeper, keeper.homeX, keeper.homeY);
      showBanner("TENDANGAN GAWANG", defendingTeam === 0 ? "Kiper Merah memulai lagi" : "Kiper Biru memulai lagi", 1.5);
    }
  }
  playWhistle(false);
}

function nearestOutfield(team, x, y) {
  let best = null, bestD = 1e9;
  for (const p of S.players) {
    if (p.team !== team || p.role === "GK") continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function placeRestart(player, x, y) {
  player.x = x; player.y = y; player.vx = 0; player.vy = 0;
  S.ball.x = x; S.ball.y = y; S.ball.vx = 0; S.ball.vy = 0; S.ball.z = 0; S.ball.vz = 0;
  S.ball.owner = player; S.ball.passTarget = null; S.ball.shotByTeam = -1;
  S.ball.lastTouchTeam = player.team;
  S.phase = "restart"; S.phaseTimer = 1.1;
  pickControlled();
}

export function callFoul(offendingTeam, x, y) {
  S.stats.fouls[offendingTeam]++;
  const team = 1 - offendingTeam;
  const taker = nearestOutfield(team, x, y);
  placeRestart(taker, clamp(x, PITCH.x + 24, PITCH.x + PITCH.w - 24), clamp(y, PITCH.y + 24, PITCH.y + PITCH.h - 24));
  showBanner("PELANGGARAN!", "Tendangan bebas untuk " + (team === 0 ? "Merah" : "Biru"), 1.8);
  playWhistle(false);
}

export function callOffside(team, x, y) {
  const other = 1 - team;
  const taker = nearestOutfield(other, x, y);
  placeRestart(taker, clamp(x, PITCH.x + 24, PITCH.x + PITCH.w - 24), clamp(y, PITCH.y + 24, PITCH.y + PITCH.h - 24));
  showBanner("OFFSIDE!", "Bendera naik, bola untuk " + (other === 0 ? "Merah" : "Biru"), 1.8);
  playWhistle(false);
}

export function updateMatchClock(dt) {
  if (S.phase !== "play" && S.phase !== "goal" && S.phase !== "restart") return;
  S.clockMinutes += dt * (90 / MATCH_SECONDS);
  if (S.ball.owner) S.stats.possessionTime[S.ball.owner.team] += dt;
  if (S.clockMinutes >= 90 && S.phase === "play") {
    S.clockMinutes = 90;
    S.phase = "fulltime";
    S.crowd = 0.9;
    playWhistle(true);
    spawnConfetti(S.score[0] >= S.score[1] ? 0 : 1);
    showBanner("FULL TIME", "MER " + S.score[0] + " - " + S.score[1] + " BIR", 99);
  }
}

export function possessionPercent() {
  const total = S.stats.possessionTime[0] + S.stats.possessionTime[1];
  if (total <= 0) return [50, 50];
  const red = Math.round(S.stats.possessionTime[0] / total * 100);
  return [red, 100 - red];
}

export function updateConfetti(dt) {
  for (const c of S.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    c.vx += Math.sin(S.time * 3 + c.rot) * 22 * dt;
  }
  S.confetti = S.confetti.filter((c) => c.y < 760);
}
