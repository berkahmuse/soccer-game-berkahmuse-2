// Broadcast stadium: mowing stripes, markings, goals with nets,
// crowd stands top and bottom, and original advertising boards.
import { PITCH, GOAL, VIEW_W, BOARD_TEXTS, seeded } from "./config.js";

export function drawStadium(ctx, time, crowdExcitement) {
  drawStands(ctx, 0, 84, time, crowdExcitement, 0);
  drawBoards(ctx, 84);
  drawPitch(ctx);
  drawBoards(ctx, 612);
  drawStands(ctx, 636, 84, time, crowdExcitement, 5000);
}

function drawStands(ctx, y, h, time, excitement, seedBase) {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, "#1b2a52"); grad.addColorStop(1, "#0d1734");
  ctx.fillStyle = grad; ctx.fillRect(0, y, VIEW_W, h);
  const palette = ["#e8e3d8", "#d7263d", "#f4c542", "#3b82f6", "#f2c79b", "#7c4a26", "#ffffff", "#22c55e"];
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 118; i++) {
      const n = seedBase + row * 131 + i * 7;
      const x = 8 + i * 10.8 + seeded(n) * 5;
      const bounce = Math.abs(Math.sin(time * (2.2 + excitement * 6) + seeded(n + 1) * 6.28)) * (1.5 + excitement * 7);
      const cy = y + 12 + row * 15 - bounce;
      ctx.fillStyle = palette[Math.floor(seeded(n + 2) * palette.length)];
      ctx.beginPath(); ctx.arc(x, cy, 3.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 3, cy + 3, 6, 6);
      if (excitement > 0.45 && seeded(n + 3) > 0.55) {
        ctx.strokeStyle = palette[Math.floor(seeded(n + 4) * palette.length)];
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, cy + 4); ctx.lineTo(x - 5, cy - 5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, cy + 4); ctx.lineTo(x + 5, cy - 5); ctx.stroke();
      }
    }
  }
  // Flags and a home banner in the top stand.
  if (y === 0) {
    ctx.fillStyle = "rgba(215,38,61,0.92)";
    ctx.fillRect(470, 6, 340, 26);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 19px Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("MERAH BISA!  •  SIARAN LANGSUNG FC", 640, 20);
  }
}

function drawBoards(ctx, y) {
  const colors = ["#f59e0b", "#0ea5e9", "#ef4444", "#22c55e", "#8b5cf6", "#111827", "#ec4899", "#14b8a6"];
  const w = VIEW_W / BOARD_TEXTS.length;
  for (let i = 0; i < BOARD_TEXTS.length; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(i * w, y, w - 2, 24);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 14px Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(BOARD_TEXTS[i], i * w + w / 2, y + 13);
  }
}

function drawPitch(ctx) {
  // Horizontal mowing stripes filling the frame between the boards.
  const stripes = 10;
  const stripeH = PITCH.h / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#2f9e44" : "#27853a";
    ctx.fillRect(0, PITCH.y + i * stripeH - 10, VIEW_W, stripeH + 1);
  }
  ctx.fillStyle = "#27853a";
  ctx.fillRect(0, PITCH.y - 10, VIEW_W, 2);
  ctx.fillRect(0, PITCH.y + PITCH.h + 8, VIEW_W, 2);
  drawMarkings(ctx);
  drawGoal(ctx, PITCH.x, -1);
  drawGoal(ctx, PITCH.x + PITCH.w, 1);
}

function drawMarkings(ctx) {
  const { x, y, w, h } = PITCH;
  const midX = x + w / 2, midY = y + h / 2;
  ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(midX, y); ctx.lineTo(midX, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(midX, midY, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(midX, midY, 5, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    // Penalty box and six-yard box.
    ctx.strokeRect(side === 0 ? gx : gx - 150, midY - 132, 150, 264);
    ctx.strokeRect(side === 0 ? gx : gx - 58, midY - 72, 58, 144);
    ctx.beginPath(); ctx.arc(gx + dir * 104, midY, 4.5, 0, Math.PI * 2); ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(gx + dir * 104, midY, 62, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93, side === 1);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, Math.PI * 1.5]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

function drawGoal(ctx, gx, dir) {
  const midY = PITCH.y + PITCH.h / 2;
  const top = midY - GOAL.mouth / 2, bottom = midY + GOAL.mouth / 2;
  const backX = gx + dir * GOAL.depth;
  // Net box with a simple diamond mesh.
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.fillRect(Math.min(gx, backX), top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const nx = gx + dir * (GOAL.depth * i / 4);
    ctx.beginPath(); ctx.moveTo(nx, top); ctx.lineTo(nx, bottom); ctx.stroke();
  }
  for (let i = 0; i <= 8; i++) {
    const ny = top + GOAL.mouth * i / 8;
    ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(backX, ny); ctx.stroke();
  }
  // Posts and crossbar read thick and white.
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(backX, top + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(gx, bottom); ctx.lineTo(backX, bottom - 8); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(gx, top, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gx, bottom, 5, 0, Math.PI * 2); ctx.fill();
}
