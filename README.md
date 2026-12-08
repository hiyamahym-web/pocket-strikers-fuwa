# Pocket Strikers

A tiny 4v4 soccer game for make.fun's "Make the best soccer game" bounty.

[![bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/hiyamahym-web/pocket-strikers-fuwa/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/hiyamahym-web/pocket-strikers-fuwa/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

You coach **Fuwa FC** (pink) against **Robo United** in a two-minute mini match
played on a scaled 90:00 clock. Dribble, pass, press, shoot — and mind the
stamina bar when you sprint. The robots press the ball carrier, their keeper
comes off his line to save shots, and yours clears upfield the moment he
catches one. Goal celebrations, a live scoreboard and clock in the HUD, and a
full-time result card with the shot count.

## Play

Open `game/index.html` in a desktop browser (or serve the folder with any
static server, e.g. `node serve.ts` from this repository root). No network,
no build step.

- **Move** — WASD / arrow keys, or click a spot on the pitch
- **Pass** — J, or click where the pass should go
- **Shoot** — K / Space (hold a direction to aim high / low)
- **Sprint** — Shift, while stamina lasts
- You always control the pink player nearest the ball (gold ring); steal the
  ball back by running into the carrier and pressing

## Layout

- `main.ts` — entry point; builds the submission dossier into `/output`
- `game/` — the game itself (static HTML/CSS/JS modules under `game/src/`:
  config, input, world simulation, renderer, screenshot staging)
- `screenshots/` — four captures from `shots.json` staging
- `vendor/makefun-game.ts` — the vendored make.fun library, unmodified
