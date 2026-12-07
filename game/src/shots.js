// Deterministic screenshot staging via ?shot=play|title|goal|fulltime.
// Each stage is a real game state rendered by the normal render path.
import { PITCH } from "./config.js";
import { kickoffSetup, spawnConfetti } from "./match.js";

export function applyShotStage(S, name) {
  if (name === "title") {
    S.phase = "title"; S.score = [0, 0]; S.clockMinutes = 0;
    kickoffSetup(0);
    return true;
  }
  if (name === "play") { stagePlay(S); return true; }
  if (name === "goal") { stageGoal(S); return true; }
  if (name === "fulltime") { stageFulltime(S); return true; }
  return false;
}

function place(S, team, index, x, y, facing) {
  const p = S.players.find((q) => q.team === team && q.index === index);
  p.x = x; p.y = y; p.facing = facing; p.speedNow = 150;
  p.runPhase = index * 1.9 + team;
  return p;
}

function stagePlay(S) {
  S.phase = "play";
  S.score = [2, 1];
  S.clockMinutes = 67 + 24 / 60;
  S.time = 12.4;
  S.crowd = 0.35;
  S.stats.shots = [9, 6]; S.stats.onTarget = [5, 3];
  S.stats.passes = [84, 71]; S.stats.possessionTime = [58, 42];
  // Red number 10 carries through midfield, blue presses, runs ahead.
  place(S, 0, 0, 140, 360, 1);
  place(S, 0, 1, 330, 250, 1); place(S, 0, 2, 320, 480, 1);
  place(S, 0, 3, 560, 235, 1);
  const carrier = place(S, 0, 4, 640, 395, 1);
  place(S, 0, 5, 905, 285, 1); place(S, 0, 6, 930, 455, 1);
  place(S, 1, 0, 1140, 360, -1);
  place(S, 1, 1, 965, 255, -1); place(S, 1, 2, 975, 475, -1);
  place(S, 1, 3, 735, 330, -1); place(S, 1, 4, 760, 470, -1);
  place(S, 1, 5, 455, 300, -1); place(S, 1, 6, 470, 445, -1);
  S.ball.owner = carrier;
  S.ball.x = carrier.x + 20; S.ball.y = carrier.y + 13;
  S.controlled = carrier;
  carrier.stamina = 0.68;
  S.charge = 0.62; S.charging = true;
  S.banner = ""; S.bannerTimer = 0;
}

function stageGoal(S) {
  stagePlay(S);
  S.phase = "goal"; S.phaseTimer = 3;
  S.score = [3, 1];
  S.clockMinutes = 78 + 10 / 60;
  S.crowd = 1;
  S.charge = 0; S.charging = false;
  const scorer = place(S, 0, 5, 1010, 330, 1);
  place(S, 0, 6, 955, 430, 1); place(S, 0, 4, 880, 380, 1); place(S, 0, 3, 820, 275, 1);
  for (const p of S.players) if (p.team === 0) p.celebrate = 3;
  S.ball.owner = null;
  S.ball.x = PITCH.x + PITCH.w + 18; S.ball.y = 345; S.ball.z = 6;
  S.controlled = scorer;
  S.banner = "GOL! MERAH"; S.bannerSub = "Skor MER 3 - 1 BIR"; S.bannerTimer = 3;
  spawnConfetti(0);
  for (const c of S.confetti) c.y = Math.random() * 520;
}

function stageFulltime(S) {
  stagePlay(S);
  S.phase = "fulltime";
  S.score = [3, 1];
  S.clockMinutes = 90;
  S.crowd = 0.85;
  S.charge = 0; S.charging = false;
  S.stats.shots = [12, 8]; S.stats.onTarget = [7, 4];
  S.stats.passes = [118, 96]; S.stats.tackles = [14, 11]; S.stats.fouls = [5, 7];
  S.stats.possessionTime = [56, 44];
  S.banner = ""; S.bannerTimer = 0;
  spawnConfetti(0);
  for (const c of S.confetti) c.y = Math.random() * 460;
}
