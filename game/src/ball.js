// Ball physics: dribble offset, passes that travel, rising shots, posts.
import { PITCH, GOAL } from "./config.js";
import { playPost } from "./audio.js";

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2,
    vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouchTeam: 0,
    spin: 0, trail: [], passTarget: null, shotByTeam: -1, looseTimer: 0,
  };
}

export function kickBall(ball, angle, speed, lift, byTeam) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.lastTouchTeam = byTeam;
  ball.looseTimer = 0;
}

export function updateBall(ball, dt, events) {
  if (ball.owner) {
    const o = ball.owner;
    const lead = 17 + Math.min(10, o.speedNow * 0.05);
    ball.x = o.x + o.facing * lead;
    ball.y = o.y + 13 + Math.sin(o.runPhase * 1.4) * 2;
    ball.z = 0; ball.vx = 0; ball.vy = 0;
    ball.spin += dt * o.speedNow * 0.06;
    ball.trail.length = 0;
    return;
  }
  ball.looseTimer += dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = Math.abs(ball.vz) > 90 ? -ball.vz * 0.35 : 0; }
  }
  const friction = ball.z > 2 ? 0.995 : Math.pow(0.32, dt);
  ball.vx *= friction; ball.vy *= friction;
  ball.spin += dt * Math.hypot(ball.vx, ball.vy) * 0.05;
  ball.trail.push({ x: ball.x, y: ball.y - ball.z * 0.55 });
  if (ball.trail.length > 14) ball.trail.shift();

  const midY = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - midY) < GOAL.mouth / 2;
  // Goal posts bounce the ball back into play.
  for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const gy of [midY - GOAL.mouth / 2, midY + GOAL.mouth / 2]) {
      const d = Math.hypot(ball.x - gx, ball.y - gy);
      if (d < 10 && Math.hypot(ball.vx, ball.vy) > 60) {
        ball.vx = -ball.vx * 0.62; ball.vy = ball.vy * 0.62 + (ball.y > gy ? 90 : -90);
        ball.x += ball.vx * 0.03;
        playPost();
        events.push({ type: "post" });
      }
    }
  }
  if (inMouth && ball.x < PITCH.x - 12) events.push({ type: "goal", team: 1 });
  else if (inMouth && ball.x > PITCH.x + PITCH.w + 12) events.push({ type: "goal", team: 0 });
  else if (ball.x < PITCH.x - 26 || ball.x > PITCH.x + PITCH.w + 26) events.push({ type: "outEnd", side: ball.x < PITCH.x ? 0 : 1 });
  else if (ball.y < PITCH.y - 18 || ball.y > PITCH.y + PITCH.h + 18) events.push({ type: "outSide", side: ball.y < PITCH.y ? 0 : 1 });
}

export function drawBall(ctx, ball) {
  // Motion trail so a struck shot reads at speed.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    ctx.fillStyle = "rgba(255,255,255," + (i / ball.trail.length * 0.28).toFixed(3) + ")";
    ctx.beginPath(); ctx.arc(t.x, t.y, 4 + i * 0.25, 0, Math.PI * 2); ctx.fill();
  }
  const lift = ball.z * 0.55;
  const scale = 1 + ball.z * 0.0035;
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 6, 9, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  const r = 9 * scale;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#222222"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = "#1c1c1c";
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + i * (Math.PI * 2 / 5);
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.58, ball.y - lift + Math.sin(a) * r * 0.58, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(ball.x, ball.y - lift, r * 0.30, 0, Math.PI * 2); ctx.fill();
}
