// Team AI: formation shape, pressing, marking, dribbling carrier,
// teammate runs and keeper positioning with diving saves.
import { PITCH, clamp, dist } from "./config.js";
import { movePlayerToward } from "./players.js";
import { kickBall } from "./ball.js";
import { playPass, playKick, playSave, playTackle } from "./audio.js";
import { callFoul, showBanner } from "./match.js";

export function attackGoalX(team) { return team === 0 ? PITCH.x + PITCH.w : PITCH.x; }
export function defendGoalX(team) { return team === 0 ? PITCH.x : PITCH.x + PITCH.w; }

export function updateAI(S, dt) {
  const ball = S.ball;
  for (const p of S.players) {
    if (p === S.controlled && p.team === 0 && S.phase === "play") continue;
    if (p.stunTimer > 0) { p.stunTimer -= dt; p.speedNow *= 0.8; continue; }
    if (p.celebrate > 0) p.celebrate -= dt;
    if (p.role === "GK") { updateKeeper(S, p, dt); continue; }
    if (ball.owner === p) { updateCarrier(S, p, dt); continue; }
    const target = shapeTarget(S, p);
    const pressing = isPressing(S, p);
    const speed = pressing ? 196 : (ball.owner && ball.owner.team === p.team ? 158 : 138);
    movePlayerToward(p, target.x, target.y, speed, dt);
    p.stamina = clamp(p.stamina + dt * 0.05, 0.25, 1);
    if (p.tackleTimer > 0) p.tackleTimer -= dt;
    tryAiTackle(S, p);
  }
}

function tryAiTackle(S, p) {
  // Pressing players lunge in: sometimes a clean steal, sometimes a foul.
  const carrier = S.ball.owner;
  if (!carrier || carrier.team === p.team || S.phase !== "play") return;
  if (p.tackleTimer > 0 || dist(p.x, p.y, carrier.x, carrier.y) > 38) return;
  p.tackleTimer = 1.15;
  S.stats.tackles[p.team]++;
  playTackle();
  const roll = Math.random();
  if (roll < 0.10) {
    callFoul(p.team, carrier.x, carrier.y);
  } else if (roll < 0.42) {
    carrier.stunTimer = 0.65;
    S.ball.owner = p;
    S.ball.lastTouchTeam = p.team;
    p.thinkTimer = 0.5;
    showBanner("BOLA DIREBUT!", p.team === 0 ? "Pressing Merah berhasil" : "Pressing Biru berhasil", 1.1);
  }
}

function shapeTarget(S, p) {
  const ball = S.ball;
  const shiftX = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.34;
  const shiftY = (ball.y - (PITCH.y + PITCH.h / 2)) * 0.22;
  let tx = p.homeX + shiftX;
  let ty = p.homeY + shiftY;
  const weHaveBall = ball.owner && ball.owner.team === p.team;
  if (weHaveBall) {
    // Stretch the pitch: forwards run beyond, wide players hold width.
    tx += (p.team === 0 ? 1 : -1) * (p.role === "FWD" ? 86 : p.role === "MID" ? 44 : 10);
    ty += (p.homeY < PITCH.y + PITCH.h / 2 ? -34 : 34);
  } else if (isPressing(S, p)) {
    tx = ball.x; ty = ball.y + 10;
  } else if (ball.owner && ball.owner.team !== p.team && p.role === "DEF") {
    // Mark the nearest opponent forward goal-side.
    const mark = nearestOpponent(S, p);
    if (mark) { tx = (mark.x + defendGoalX(p.team)) / 2 + (p.team === 0 ? 26 : -26); ty = mark.y; }
  }
  if (!ball.owner && dist(p.x, p.y, ball.x, ball.y) < 190 && isNearestToBall(S, p)) {
    tx = ball.x; ty = ball.y;
  }
  return { x: clamp(tx, PITCH.x + 14, PITCH.x + PITCH.w - 14), y: clamp(ty, PITCH.y + 14, PITCH.y + PITCH.h - 14) };
}

function isPressing(S, p) {
  const ball = S.ball;
  if (!ball.owner || ball.owner.team === p.team) return false;
  // Two nearest opponents press, the rest hold shape: pressing with cover.
  const mates = S.players.filter((q) => q.team === p.team && q.role !== "GK")
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  return mates.indexOf(p) < 2;
}

function isNearestToBall(S, p) {
  const mates = S.players.filter((q) => q.team === p.team && q.role !== "GK");
  return mates.every((q) => q === p || dist(q.x, q.y, S.ball.x, S.ball.y) >= dist(p.x, p.y, S.ball.x, S.ball.y));
}

function nearestOpponent(S, p) {
  let best = null, bestD = 1e9;
  for (const q of S.players) {
    if (q.team === p.team || q.role === "GK") continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

function updateCarrier(S, p, dt) {
  const ball = S.ball;
  const goalX = attackGoalX(p.team);
  const midY = PITCH.y + PITCH.h / 2;
  p.thinkTimer -= dt;
  const nearestFoe = nearestOpponent(S, p);
  const foeDist = nearestFoe ? dist(p.x, p.y, nearestFoe.x, nearestFoe.y) : 999;
  const goalDist = Math.abs(goalX - p.x);
  if (p.thinkTimer <= 0) {
    p.thinkTimer = 0.55 + Math.random() * 0.7;
    if (goalDist < 300 && Math.abs(p.y - midY) < 210) { aiShoot(S, p); return; }
    if (foeDist < 86 || Math.random() < 0.42) { aiPass(S, p); return; }
  }
  // Dribble toward goal, veering away from the nearest presser.
  let ty = midY + Math.sin(S.time * 1.3 + p.index * 2) * 90;
  if (nearestFoe && foeDist < 110) ty += p.y < nearestFoe.y ? -90 : 90;
  movePlayerToward(p, goalX, clamp(ty, PITCH.y + 30, PITCH.y + PITCH.h - 30), 168, dt);
}

export function bestPassTarget(S, from, aimX, aimY, through) {
  let best = null, bestScore = -1e9;
  const aimAngle = Math.atan2(aimY - from.y, aimX - from.x);
  for (const q of S.players) {
    if (q.team !== from.team || q === from || q.role === "GK") continue;
    const d = dist(from.x, from.y, q.x, q.y);
    if (d < 40) continue;
    const angle = Math.atan2(q.y - from.y, q.x - from.x);
    let diff = Math.abs(angle - aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const forward = (q.x - from.x) * (from.team === 0 ? 1 : -1);
    const score = -diff * 260 - d * 0.22 + (through ? forward * 0.9 : forward * 0.25);
    if (score > bestScore) { bestScore = score; best = q; }
  }
  return best;
}

export function executePass(S, from, target, through) {
  if (!target) return false;
  const lead = through ? 0.55 : 0.18;
  const tx = target.x + target.vx * lead + (through ? (from.team === 0 ? 74 : -74) : 0);
  const ty = target.y + target.vy * lead;
  const d = dist(from.x, from.y, tx, ty);
  const angle = Math.atan2(ty - from.y, tx - from.x);
  kickBall(S.ball, angle, clamp(d * 2.35, 300, through ? 760 : 640), through ? 26 : 8, from.team);
  S.ball.passTarget = target;
  S.ball.shotByTeam = -1;
  S.stats.passes[from.team]++;
  from.facing = Math.cos(angle) >= 0 ? 1 : -1;
  playPass();
  return true;
}

function aiPass(S, p) {
  const goalX = attackGoalX(p.team);
  const through = Math.random() < 0.35;
  const target = bestPassTarget(S, p, goalX, PITCH.y + PITCH.h / 2 + (Math.random() - 0.5) * 260, through);
  executePass(S, p, target, through);
}

function aiShoot(S, p) {
  const goalX = attackGoalX(p.team);
  const midY = PITCH.y + PITCH.h / 2;
  const aimY = midY + (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 30);
  const angle = Math.atan2(aimY - p.y, goalX - p.x);
  kickBall(S.ball, angle, 640 + Math.random() * 220, 90 + Math.random() * 90, p.team);
  S.ball.shotByTeam = p.team;
  S.stats.shots[p.team]++;
  playKick(0.8);
}

function updateKeeper(S, p, dt) {
  const ball = S.ball;
  const goalX = defendGoalX(p.team);
  const midY = PITCH.y + PITCH.h / 2;
  const lineX = goalX + (p.team === 0 ? 30 : -30);
  if (ball.owner === p) {
    p.thinkTimer -= dt;
    movePlayerToward(p, lineX, midY, 120, dt);
    if (p.thinkTimer <= 0 && S.phase === "play") {
      p.thinkTimer = 1.2;
      const target = bestPassTarget(S, p, attackGoalX(p.team), midY + (Math.random() - 0.5) * 300, true);
      if (target) { executePass(S, p, target, true); }
    }
    return;
  }
  // Track the ball across the mouth, stepping out when it comes close.
  const ballDist = Math.abs(ball.x - goalX);
  const stepOut = ballDist < 260 ? 26 : 0;
  const tx = lineX + (p.team === 0 ? stepOut : -stepOut);
  const ty = clamp(midY + (ball.y - midY) * 0.62, midY - 66, midY + 66);
  movePlayerToward(p, tx, ty, 235, dt);
  if (p.diveTimer > 0) p.diveTimer -= dt;
  // Diving save against a fast shot heading for the mouth.
  const speed = Math.hypot(ball.vx, ball.vy);
  const towardGoal = p.team === 0 ? ball.vx < -160 : ball.vx > 160;
  if (!ball.owner && towardGoal && speed > 330 && dist(p.x, p.y, ball.x, ball.y) < 92 && ball.z < 46) {
    p.diveTimer = 0.55;
    p.diveDir = ball.y > p.y ? 1 : -1;
    if (dist(p.x, p.y, ball.x, ball.y) < 58) {
      ball.vx = -ball.vx * 0.38;
      ball.vy = (ball.y - p.y) * 6 + (Math.random() - 0.5) * 160;
      ball.vz = 70;
      ball.shotByTeam = -1;
      playSave();
      S.banner = "PENYELAMATAN KIPER!"; S.bannerSub = "Ditepis keluar dari mulut gawang"; S.bannerTimer = 1.5;
    }
  }
}
