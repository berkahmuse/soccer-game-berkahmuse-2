// Siaran Langsung FC entry point: game loop, human controls
// (pass, through ball, charged shot, sprint stamina, tackle pressing)
// and loose-ball pickups with simple offside detection.
import { PITCH, clamp, dist } from "./config.js";
import { installInput, moveVector, sprintHeld, shootHeld, wasPressed, consumeClicks, mouse } from "./input.js";
import { unlockAudio, playKick, playTackle } from "./audio.js";
import { S, newMatch, startPlay, kickoffSetup, onGoal, onOutOfPlay, callFoul, callOffside, pickControlled, updateMatchClock, updateConfetti, showBanner } from "./match.js";
import { updateAI, bestPassTarget, executePass, attackGoalX } from "./ai.js";
import { updateBall, kickBall } from "./ball.js";
import { movePlayerToward } from "./players.js";
import { renderFrame } from "./render.js";
import { applyShotStage } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
newMatch();
installInput(canvas, unlockAudio);

const shotName = new URLSearchParams(location.search).get("shot");
const staged = shotName ? applyShotStage(S, shotName) : false;

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!staged) stepGame(dt);
  renderFrame(ctx, S);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export function stepGame(dt) {
  S.time += dt;
  if (S.bannerTimer > 0 && S.phase !== "fulltime") S.bannerTimer -= dt;
  S.crowd = Math.max(0.12, S.crowd - dt * 0.16);
  updateConfetti(dt);
  const clicks = consumeClicks();

  if (S.phase === "title") {
    if (wasPressed("enter") || clicks.left) startPlay();
    idlePlayers(dt);
    return;
  }
  if (S.phase === "fulltime") {
    if (wasPressed("enter") || clicks.left) { newMatch(); startPlay(); }
    idlePlayers(dt);
    return;
  }
  if (S.phase === "goal") {
    S.phaseTimer -= dt;
    updateAI(S, dt);
    const events = [];
    updateBall(S.ball, dt, events);
    updateMatchClock(dt);
    if (S.phaseTimer <= 0 && S.phase === "goal") {
      kickoffSetup(1 - S.lastScorer);
      S.phase = "restart"; S.phaseTimer = 1.0;
      showBanner("KICK OFF", "Bola untuk tim yang kebobolan", 1.4);
    }
    return;
  }
  if (S.phase === "restart") {
    S.phaseTimer -= dt;
    idlePlayers(dt);
    updateMatchClock(dt);
    if (S.phaseTimer <= 0) S.phase = "play";
    return;
  }

  // Live play.
  pickControlled();
  updateControlled(dt, clicks);
  updateAI(S, dt);
  separatePlayers();
  const events = [];
  updateBall(S.ball, dt, events);
  handleBallEvents(events);
  tryPickupLooseBall();
  updateMatchClock(dt);
}

function idlePlayers(dt) {
  for (const p of S.players) {
    p.speedNow *= 0.85;
    if (p.celebrate > 0) p.celebrate -= dt;
  }
  if (S.ball.owner) {
    S.ball.x = S.ball.owner.x + S.ball.owner.facing * 18;
    S.ball.y = S.ball.owner.y + 13;
  }
}

function updateControlled(dt, clicks) {
  const p = S.controlled;
  if (!p) return;
  const move = moveVector();
  const sprinting = sprintHeld() && p.stamina > 0.04 && move.active;
  const hasBall = S.ball.owner === p;
  const base = hasBall ? 196 : 212;
  const speed = sprinting ? base * 1.42 : base;
  if (move.active) {
    movePlayerToward(p, p.x + move.x * 120, p.y + move.y * 120, speed, dt);
    p.x = clamp(p.x, PITCH.x - 6, PITCH.x + PITCH.w + 6);
    p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  } else {
    p.speedNow *= 0.75;
  }
  p.stamina = clamp(p.stamina + (sprinting ? -dt * 0.30 : dt * 0.11), 0, 1);
  if (p.tackleTimer > 0) p.tackleTimer -= dt;

  if (hasBall) {
    if (wasPressed("z") || clicks.left) humanPass(false);
    else if (wasPressed("c") || clicks.right) humanPass(true);
    // Charged shot: hold X to fill the power meter, release to strike.
    if (shootHeld()) {
      S.charging = true;
      S.charge = clamp(S.charge + dt * 0.95, 0, 1);
    } else if (S.charging) {
      humanShoot();
      S.charging = false;
      S.charge = 0;
    }
  } else {
    S.charging = false; S.charge = 0;
    if (wasPressed(" ") || wasPressed("spacebar")) humanTackle();
  }
}

function humanPass(through) {
  const from = S.ball.owner;
  if (!from) return;
  const target = bestPassTarget(S, from, mouse.x, mouse.y, through);
  if (!target) return;
  checkOffsideOnPass(from, target);
  executePass(S, from, target, through);
  if (through) showBanner("THROUGH BALL!", "Umpan terobosan ke ruang kosong", 1.1);
}

function checkOffsideOnPass(from, target) {
  // Simple offside: receiver beyond the second-last defender when played.
  const dir = from.team === 0 ? 1 : -1;
  const defenders = S.players.filter((q) => q.team !== from.team)
    .map((q) => q.x * dir).sort((a, b) => b - a);
  const line = defenders[1] !== undefined ? defenders[1] : defenders[0];
  S.ball.offsideReceiver = (target.x * dir > line + 26 && target.x * dir > from.x * dir + 10 &&
    Math.abs(target.x - (PITCH.x + PITCH.w / 2)) > 40) ? target : null;
}

function humanShoot() {
  const from = S.ball.owner;
  if (!from) return;
  const power = 0.35 + S.charge * 0.85;
  const angle = Math.atan2(mouse.y - from.y, mouse.x - from.x);
  kickBall(S.ball, angle, 430 + power * 560, 40 + S.charge * 150, 0);
  S.ball.shotByTeam = 0;
  S.ball.passTarget = null;
  S.stats.shots[0]++;
  from.facing = Math.cos(angle) >= 0 ? 1 : -1;
  playKick(power);
  if (S.charge > 0.92) showBanner("TEMBAKAN KERAS!", "Power hampir penuh", 1.0);
}

function humanTackle() {
  const p = S.controlled;
  if (!p || p.tackleTimer > 0) return;
  p.tackleTimer = 0.65;
  S.stats.tackles[0]++;
  playTackle();
  const carrier = S.ball.owner;
  const d = dist(p.x, p.y, S.ball.x, S.ball.y);
  // Lunge toward the ball; a clean tackle wins it, a late one is a foul.
  movePlayerToward(p, S.ball.x, S.ball.y, 340, 0.12);
  if (carrier && carrier.team === 1 && d < 62) {
    if (Math.random() < 0.22) {
      callFoul(0, carrier.x, carrier.y);
    } else {
      carrier.stunTimer = 0.7;
      S.ball.owner = p;
      S.ball.lastTouchTeam = 0;
      showBanner("TACKLE BERSIH!", "Bola direbut Merah", 1.2);
    }
  } else if (!carrier && d < 70) {
    S.ball.owner = p;
    S.ball.lastTouchTeam = 0;
  }
}

function separatePlayers() {
  for (let i = 0; i < S.players.length; i++) {
    for (let j = i + 1; j < S.players.length; j++) {
      const a = S.players[i], b = S.players[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 24) {
        const push = (24 - d) / 2;
        a.x -= dx / d * push; a.y -= dy / d * push;
        b.x += dx / d * push; b.y += dy / d * push;
      }
    }
  }
}

function handleBallEvents(events) {
  for (const ev of events) {
    if (S.phase !== "play") return;
    if (ev.type === "goal") onGoal(ev.team);
    else if (ev.type === "outEnd" || ev.type === "outSide") onOutOfPlay(ev.type, ev.side);
    else if (ev.type === "post") showBanner("KENA TIANG!", "Bola memantul kembali", 1.3);
  }
}

function tryPickupLooseBall() {
  const ball = S.ball;
  if (ball.owner || S.phase !== "play") return;
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const p of S.players) {
    if (p.stunTimer > 0) continue;
    const d = dist(p.x, p.y + 10, ball.x, ball.y);
    const reach = p.role === "GK" ? 30 : 25;
    if (d < reach && ball.z < 30) {
      if (speed > 520 && p.role !== "GK") continue; // too hot to control
      if (ball.offsideReceiver === p) {
        ball.offsideReceiver = null;
        callOffside(p.team, p.x, p.y);
        return;
      }
      ball.owner = p;
      ball.lastTouchTeam = p.team;
      ball.passTarget = null;
      ball.shotByTeam = -1;
      ball.vx = 0; ball.vy = 0; ball.z = 0;
      p.thinkTimer = 0.45;
      if (p.team === 0) pickControlled();
      return;
    }
  }
}

// Exposed for the headless logic check and curious broadcasters.
window.SiaranLangsungFC = { state: S, stepGame, startPlay, attackGoalX };
