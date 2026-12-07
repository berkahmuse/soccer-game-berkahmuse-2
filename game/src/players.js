// Player creation and detailed broadcast-style player drawing.
import { FORMATION, KITS, SKIN_TONES, HAIR_COLORS, pitchX, pitchY, clamp } from "./config.js";

export function createTeam(teamIndex) {
  return FORMATION.map((slot, i) => {
    const home = homePosition(teamIndex, slot);
    return {
      team: teamIndex, index: i, role: slot.role, number: slot.number,
      x: home.x, y: home.y, homeX: home.x, homeY: home.y,
      vx: 0, vy: 0, facing: teamIndex === 0 ? 1 : -1,
      runPhase: i * 1.7, speedNow: 0, stamina: 1,
      skin: SKIN_TONES[(i + teamIndex * 3) % SKIN_TONES.length],
      hair: HAIR_COLORS[(i * 2 + teamIndex) % HAIR_COLORS.length],
      celebrate: 0, tackleTimer: 0, stunTimer: 0, diveTimer: 0, diveDir: 0,
      thinkTimer: Math.random() * 0.4, targetX: home.x, targetY: home.y,
    };
  });
}

export function homePosition(teamIndex, slot) {
  const fx = teamIndex === 0 ? slot.fx : 1 - slot.fx;
  return { x: pitchX(fx), y: pitchY(slot.fy) };
}

export function resetFormation(players) {
  for (const p of players) {
    const home = homePosition(p.team, FORMATION[p.index]);
    p.x = home.x; p.y = home.y; p.homeX = home.x; p.homeY = home.y;
    p.vx = 0; p.vy = 0; p.celebrate = 0; p.tackleTimer = 0; p.stunTimer = 0; p.diveTimer = 0;
    p.facing = p.team === 0 ? 1 : -1;
  }
}

export function movePlayerToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.7; p.vy *= 0.7; p.speedNow *= 0.7; return d; }
  const step = Math.min(d, speed * dt);
  p.vx = (dx / d) * speed; p.vy = (dy / d) * speed;
  p.x += (dx / d) * step; p.y += (dy / d) * step;
  if (Math.abs(dx) > 2) p.facing = dx > 0 ? 1 : -1;
  p.speedNow = speed;
  p.runPhase += dt * (4 + speed * 0.055);
  return d;
}

export function drawPlayer(ctx, p, time, isControlled, hasBall) {
  const kit = KITS[p.team];
  const shirt = p.role === "GK" ? kit.keeper : kit.shirt;
  const bob = Math.abs(Math.sin(p.runPhase)) * (p.speedNow > 12 ? 2.4 : 0.6);
  const x = p.x, y = p.y - bob;
  const f = p.facing;
  const celebrate = p.celebrate > 0;
  const jump = celebrate ? Math.abs(Math.sin(time * 7 + p.index)) * 9 : 0;

  // Soft broadcast shadow.
  ctx.fillStyle = "rgba(0,0,0,0.30)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 17, 15, 5, 0, 0, Math.PI * 2); ctx.fill();

  if (isControlled) {
    ctx.strokeStyle = "#ffe600"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 17, 19, 7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffe600";
    ctx.beginPath();
    ctx.moveTo(p.x - 7, p.y - 42); ctx.lineTo(p.x + 7, p.y - 42); ctx.lineTo(p.x, p.y - 33);
    ctx.closePath(); ctx.fill();
  }

  const legSwing = Math.sin(p.runPhase) * (p.speedNow > 12 ? 9 : 2);
  const hipY = y + 4 - jump;
  // Legs with socks and boots, animated while running.
  for (const side of [-1, 1]) {
    const footX = x + side * 5 + legSwing * side * f * 0.7;
    const footY = y + 17 - jump - Math.max(0, Math.cos(p.runPhase + (side > 0 ? 0 : Math.PI))) * (p.speedNow > 12 ? 4 : 0);
    ctx.strokeStyle = p.skin; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + side * 4, hipY); ctx.lineTo(footX, footY - 5); ctx.stroke();
    ctx.strokeStyle = kit.socks; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(footX, footY - 6); ctx.lineTo(footX, footY - 1); ctx.stroke();
    ctx.fillStyle = "#161616";
    ctx.beginPath(); ctx.ellipse(footX + f * 3, footY, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Shorts.
  ctx.fillStyle = p.role === "GK" ? "#222222" : kit.shorts;
  ctx.beginPath();
  ctx.moveTo(x - 9, hipY - 7); ctx.lineTo(x + 9, hipY - 7); ctx.lineTo(x + 8, hipY + 3); ctx.lineTo(x + 1, hipY + 3);
  ctx.lineTo(x, hipY - 2); ctx.lineTo(x - 1, hipY + 3); ctx.lineTo(x - 8, hipY + 3);
  ctx.closePath(); ctx.fill();
  // Arms: raised in celebration, swinging while running, keeper gloves wide.
  const armSwing = Math.sin(p.runPhase) * (p.speedNow > 12 ? 6 : 1.5);
  for (const side of [-1, 1]) {
    let handX, handY;
    if (celebrate) { handX = x + side * 14; handY = y - 34 - jump; }
    else if (p.diveTimer > 0) { handX = x + side * 18; handY = y - 8 + p.diveDir * 10; }
    else if (p.role === "GK") { handX = x + side * 15; handY = y - 6; }
    else { handX = x + side * 12; handY = y + 2 - jump + armSwing * side; }
    ctx.strokeStyle = shirt; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + side * 8, y - 16 - jump); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.fillStyle = p.role === "GK" ? "#ffffff" : p.skin;
    ctx.beginPath(); ctx.arc(handX, handY, p.role === "GK" ? 4.5 : 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Jersey torso with trim stripe and squad number.
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 20 - jump); ctx.lineTo(x + 10, y - 20 - jump);
  ctx.lineTo(x + 8, hipY - 5); ctx.lineTo(x - 8, hipY - 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = kit.trim;
  ctx.fillRect(x - 10, y - 20 - jump, 20, 3);
  ctx.fillStyle = p.team === 0 && p.role !== "GK" ? "#ffffff" : "#10204a";
  if (p.role === "GK") ctx.fillStyle = "#222222";
  ctx.font = "bold 11px Arial, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(p.number), x, y - 11 - jump);
  // Head, hair and a simple determined face.
  const headY = y - 28 - jump;
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(x, headY, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath(); ctx.arc(x, headY - 2, 7.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillRect(x - 7.5, headY - 5, 15, 3);
  ctx.fillStyle = "#1b1b1b";
  ctx.beginPath(); ctx.arc(x + f * 3.4, headY + 0.5, 1.15, 0, Math.PI * 2); ctx.fill();
  if (hasBall) {
    ctx.fillStyle = "rgba(255,230,0,0.9)";
    ctx.beginPath(); ctx.arc(x + f * 15, y + 13, 3, 0, Math.PI * 2); ctx.fill();
  }
  p.x = clamp(p.x, 40, 1240);
}
