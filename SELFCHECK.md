# Self-check — Siaran Langsung FC (@berkahmuse-2)

- Concept: classic TV broadcast soccer, mowing-striped pitch, crowd stands,
  original ad boards, TV scorebug (MER 2-1 BIR, 67:24), 7v7 Merah vs Biru.
- Entry title: "7v7 Broadcast Soccer: 14 Players, Stamina, Through Balls, Full-Time Whistle"
- Anchor: makefun anchor 5a9f26451cf1f363931e727ab283a1063f033446 round 34618930
- vendor/makefun-game.ts sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129 (kit copy unchanged)

## Checks run locally

- All 11 game/src modules parse with `node --check`.
- Headless logic simulation (AI vs AI, full match): phase reaches
  fulltime at clock 90:00, goals counted match the score
  (sample runs 5-0, 1-2, 4-2, 7-0), shots/passes/tackles/fouls recorded,
  possession time accumulates for both teams, 14 players.
- `main.ts` run twice into two output dirs: `diff -r` byte-identical.
- dossier.json 940228 bytes (< 1.5 MiB cap).
- No external URLs, fetch, eval, cookies or service workers in game/.
- Features in source: pass (Z/click), through pass (C/right click),
  charged shot (hold X + power meter), sprint + stamina bar,
  tackle/pressing (Space + AI pressing), keeper AI with diving saves,
  simple offside, fouls, throw-ins/corners/goal kicks, goal celebration
  with confetti and crowd reaction, running clock, full-time stats screen,
  procedural WebAudio whistle/kick/roar.

## Screenshots (1280x720 JPEG, real headless-Chrome renders, port 8091)

- screenshots/1-play.jpg — cover: match in play, MER 2-1 BIR, 67:24,
  both goals, both teams, ball, stamina + power meters
- screenshots/2-title.jpg — title / kickoff card with controls
- screenshots/3-goal.jpg — GOL! MERAH celebration, 3-1, 78:10, confetti
- screenshots/4-fulltime.jpg — FULL TIME 3-1 with shots/possession stats

Each screenshot was visually inspected: pitch, goals, teams, ball,
scoreboard and clock readable; nothing blank or cropped.
