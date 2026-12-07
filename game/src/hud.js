// Broadcast HUD: TV scorebug with clock, stamina and shot-power meters,
// banners, title card and the full-time statistics panel.
import { KITS, formatClock, clamp } from "./config.js";
import { possessionPercent } from "./match.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScorebug(ctx, S) {
  const x = 22, y = 26;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, 352, 54, 8);
  ctx.fillStyle = "rgba(8,12,28,0.92)"; ctx.fill();
  ctx.restore();
  ctx.fillStyle = KITS[0].shirt; roundRect(ctx, x + 6, y + 7, 74, 40, 5); ctx.fill();
  ctx.fillStyle = KITS[1].shirt; roundRect(ctx, x + 196, y + 7, 74, 40, 5); ctx.fill();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 25px Arial, sans-serif";
  ctx.fillText("MER", x + 43, y + 28);
  ctx.fillText("BIR", x + 233, y + 28);
  ctx.font = "bold 32px Arial, sans-serif";
  ctx.fillText(S.score[0] + " - " + S.score[1], x + 138, y + 28);
  ctx.fillStyle = "#ffd23f"; ctx.font = "bold 24px Arial, sans-serif";
  ctx.fillText(formatClock(S.clockMinutes), x + 312, y + 22);
  ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 12px Arial, sans-serif";
  ctx.fillText(S.phase === "fulltime" ? "FULL TIME" : S.clockMinutes < 45 ? "BABAK 1" : "BABAK 2", x + 312, y + 42);
  // LIVE dot like a real television broadcast.
  ctx.fillStyle = "#ef4444";
  ctx.beginPath(); ctx.arc(x + 8, y - 12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px Arial, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("LIVE • SIARAN LANGSUNG FC", x + 18, y - 12);
}

export function drawMeters(ctx, S) {
  const p = S.controlled;
  const x = 22, y = 664;
  ctx.fillStyle = "rgba(8,12,28,0.88)";
  roundRect(ctx, x, y, 330, 46, 8); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 13px Arial, sans-serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(p ? "No. " + p.number + " " + p.role : "MERAH", x + 12, y + 14);
  // Sprint stamina bar drains with Shift and refills while jogging.
  ctx.fillStyle = "#334155"; roundRect(ctx, x + 92, y + 7, 150, 13, 6); ctx.fill();
  const stamina = p ? p.stamina : 1;
  ctx.fillStyle = stamina > 0.35 ? "#22c55e" : "#ef4444";
  roundRect(ctx, x + 92, y + 7, Math.max(8, 150 * clamp(stamina, 0, 1)), 13, 6); ctx.fill();
  ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillText("STAMINA", x + 250, y + 14);
  // Shot charge meter: hold X, release to shoot.
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 13px Arial, sans-serif";
  ctx.fillText("POWER", x + 12, y + 35);
  ctx.fillStyle = "#334155"; roundRect(ctx, x + 92, y + 29, 150, 13, 6); ctx.fill();
  if (S.charge > 0.01) {
    const grad = ctx.createLinearGradient(x + 92, 0, x + 242, 0);
    grad.addColorStop(0, "#22c55e"); grad.addColorStop(0.65, "#facc15"); grad.addColorStop(1, "#ef4444");
    ctx.fillStyle = grad;
    roundRect(ctx, x + 92, y + 29, Math.max(8, 150 * clamp(S.charge, 0, 1)), 13, 6); ctx.fill();
  }
  ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillText(S.charging ? "LEPAS X!" : "TAHAN X", x + 250, y + 36);
  drawControlsHint(ctx);
  drawMiniStats(ctx, S);
}

function drawControlsHint(ctx) {
  ctx.fillStyle = "rgba(8,12,28,0.78)";
  roundRect(ctx, 368, 684, 560, 28, 7); ctx.fill();
  ctx.fillStyle = "#f1f5f9"; ctx.font = "bold 13.5px Arial, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("WASD gerak • Mouse bidik • Z/Klik umpan • C through • Tahan X tembak • Shift sprint • Spasi tackle", 648, 699);
}

function drawMiniStats(ctx, S) {
  const poss = possessionPercent();
  ctx.fillStyle = "rgba(8,12,28,0.88)";
  roundRect(ctx, 982, 664, 276, 46, 8); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 13px Arial, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("TEMBAKAN  " + S.stats.shots[0] + " - " + S.stats.shots[1] +
    "    BOLA  " + poss[0] + "% - " + poss[1] + "%", 1120, 687);
}

export function drawBanner(ctx, S) {
  if (S.bannerTimer <= 0 || !S.banner) return;
  const scale = S.bannerTimer > 2.6 ? 1.12 : 1;
  ctx.save();
  ctx.translate(640, 196); ctx.scale(scale, scale);
  ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 12;
  roundRect(ctx, -300, -46, 600, 92, 14);
  ctx.fillStyle = "rgba(8,12,28,0.90)"; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffd23f"; ctx.font = "bold 46px Arial, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(S.banner, 0, -12);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 19px Arial, sans-serif";
  ctx.fillText(S.bannerSub, 0, 26);
  ctx.restore();
}

export function drawTitleCard(ctx, S) {
  ctx.fillStyle = "rgba(4,8,24,0.52)"; ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 18;
  roundRect(ctx, 290, 168, 700, 330, 20);
  ctx.fillStyle = "rgba(8,14,36,0.96)"; ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ef4444"; roundRect(ctx, 290, 168, 700, 12, 6); ctx.fill();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd23f"; ctx.font = "bold 58px Arial, sans-serif";
  ctx.fillText("SIARAN LANGSUNG FC", 640, 238);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 24px Arial, sans-serif";
  ctx.fillText("7v7 Broadcast Soccer • Merah vs Biru • 14 Pemain", 640, 288);
  ctx.font = "19px Arial, sans-serif"; ctx.fillStyle = "#dbeafe";
  ctx.fillText("Umpan terobosan, pressing, stamina, kiper AI dan peluit akhir.", 640, 328);
  ctx.fillText("WASD / Panah gerak  •  Mouse bidik  •  Z atau Klik: umpan", 640, 366);
  ctx.fillText("C: through pass  •  Tahan X: tembak  •  Shift: sprint  •  Spasi: tackle", 640, 396);
  const pulse = 0.75 + Math.sin(S.time * 4) * 0.25;
  ctx.fillStyle = "rgba(34,197,94," + pulse.toFixed(2) + ")";
  roundRect(ctx, 470, 428, 340, 48, 12); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 24px Arial, sans-serif";
  ctx.fillText("KLIK / ENTER: KICK OFF", 640, 453);
}

export function drawFulltimeCard(ctx, S) {
  const poss = possessionPercent();
  ctx.fillStyle = "rgba(4,8,24,0.45)"; ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 18;
  roundRect(ctx, 330, 150, 620, 400, 20);
  ctx.fillStyle = "rgba(8,14,36,0.97)"; ctx.fill();
  ctx.restore();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd23f"; ctx.font = "bold 42px Arial, sans-serif";
  ctx.fillText("FULL TIME", 640, 198);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 64px Arial, sans-serif";
  ctx.fillText("MER " + S.score[0] + " - " + S.score[1] + " BIR", 640, 262);
  ctx.font = "bold 23px Arial, sans-serif"; ctx.fillStyle = "#dbeafe";
  const verdict = S.score[0] > S.score[1] ? "MERAH MENANG!" : S.score[0] < S.score[1] ? "BIRU MENANG" : "HASIL IMBANG";
  ctx.fillText(verdict, 640, 312);
  ctx.font = "20px Arial, sans-serif"; ctx.fillStyle = "#f1f5f9";
  const rows = [
    ["Tembakan", S.stats.shots[0], S.stats.shots[1]],
    ["Tepat sasaran", S.stats.onTarget[0], S.stats.onTarget[1]],
    ["Penguasaan bola", poss[0] + "%", poss[1] + "%"],
    ["Umpan", S.stats.passes[0], S.stats.passes[1]],
    ["Tackle / Pelanggaran", S.stats.tackles[0] + " / " + S.stats.fouls[0], S.stats.tackles[1] + " / " + S.stats.fouls[1]],
  ];
  rows.forEach((row, i) => {
    const y = 356 + i * 32;
    ctx.textAlign = "right"; ctx.fillText(String(row[1]), 520, y);
    ctx.textAlign = "center"; ctx.fillStyle = "#94a3b8"; ctx.fillText(row[0], 640, y);
    ctx.fillStyle = "#f1f5f9"; ctx.textAlign = "left"; ctx.fillText(String(row[2]), 760, y);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = "#22c55e"; roundRect(ctx, 490, 492, 300, 42, 11); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 21px Arial, sans-serif";
  ctx.fillText("ENTER: MAIN LAGI", 640, 514);
}

export function drawConfetti(ctx, S) {
  for (const c of S.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color; ctx.fillRect(-c.w / 2, -3, c.w, 6);
    ctx.restore();
  }
}
