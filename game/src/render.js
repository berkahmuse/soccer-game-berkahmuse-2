// Frame composition: stadium, sorted players, ball, aim guide and HUD.
import { drawStadium } from "./pitch.js";
import { drawPlayer } from "./players.js";
import { drawBall } from "./ball.js";
import { drawScorebug, drawMeters, drawBanner, drawTitleCard, drawFulltimeCard, drawConfetti } from "./hud.js";
import { mouse } from "./input.js";

export function renderFrame(ctx, S) {
  drawStadium(ctx, S.time, S.crowd);
  drawAimGuide(ctx, S);
  const sorted = [...S.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    drawPlayer(ctx, p, S.time, p === S.controlled && S.phase !== "title", S.ball.owner === p);
  }
  drawBall(ctx, S.ball);
  drawConfetti(ctx, S);
  drawScorebug(ctx, S);
  if (S.phase !== "title") drawMeters(ctx, S);
  if (S.phase === "title") drawTitleCard(ctx, S);
  else if (S.phase === "fulltime") drawFulltimeCard(ctx, S);
  else drawBanner(ctx, S);
}

function drawAimGuide(ctx, S) {
  // Dotted aim line from the controlled carrier toward the mouse target.
  if (S.phase !== "play" || !S.ball.owner || S.ball.owner.team !== 0) return;
  const from = S.ball;
  ctx.save();
  ctx.strokeStyle = S.charging ? "rgba(239,68,68,0.85)" : "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(from.x, from.y);
  const len = S.charging ? 90 + S.charge * 190 : 120;
  const angle = Math.atan2(mouse.y - from.y, mouse.x - from.x);
  ctx.lineTo(from.x + Math.cos(angle) * len, from.y + Math.sin(angle) * len);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffe600";
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#111827"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
