# Siaran Langsung FC — 7v7 Broadcast Soccer

![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/berkahmuse/soccer-game-berkahmuse-2/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/berkahmuse/soccer-game-berkahmuse-2/reward.svg)

Entry for [Make the best soccer game](https://make.fun/c/best-soccer-game-20261207-1600) on make.fun.

A classic television-broadcast soccer game: mowing-striped pitch, crowd
stands, advertising boards, a TV scorebug with a running clock, and
14 detailed players (7v7, Merah vs Biru) with numbered kits.

## Play

Serve `game/` with any static HTTP server and open `index.html` in
desktop Chrome. No network requests, no build step.

- WASD / arrow keys: move
- Mouse: aim passes and shots
- Z or left click: pass
- C or right click: through pass
- Hold X, release: charged shot with power meter
- Shift: sprint (stamina bar)
- Space: tackle / pressing

Features: teammate runs, opponent pressing and marking, keeper AI with
diving saves, simple offside, fouls, throw-ins, corners, goal
celebrations with crowd reaction, procedural WebAudio whistle/kick/roar,
and a full-time screen with shots, possession and passing statistics.
A full match runs 90 minutes on the clock in about three real minutes.

## Layout

- `game/index.html` + `game/src/` — the game, one job per file
  (config, pitch, players, ball, ai, input, render, hud, audio, match, shots, main)
- `screenshots/` — four real renders of the game
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `LICENSE` — MIT
