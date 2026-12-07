# best-soccer-game-20261207-1600

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/tpmtling/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/tpmtling/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Riverside Strikers** — a 5-a-side arcade soccer game, built from scratch for make.fun's "Make the best soccer game" bounty. Riverside Blues vs Harbor Reds, a 2-minute match on a marked pitch with two goals, a live scoreboard and clock, passing, charged rising shots, sprint stamina, pressing defenders, diving keepers, a reacting crowd and a full-time whistle.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

- **Move** — WASD / arrow keys (the ringed player is yours; control switches to the home player nearest the ball)
- **Sprint** — Shift, drains the stamina ring around your player
- **Shoot** — Space; hold to charge, release for a rising shot
- **Pass** — X, or click toward a teammate
- **Pause** — P · **Mute** — M · **Restart** — R

## How it is built

Plain static files under `game/` — no build step, no network requests, no libraries. `main.ts` hands the game in with the kit's `buildDossier`. The code is split by job: `config.js` (pitch, teams, tuning), `input.js`, `physics.js` (ball, shots, passes, goals), `players.js` (movement, stamina, tackling, AI), `render.js` (pitch, crowd, scoreboard, banners), `game.js` (match state machine), `shots.js` (staged screenshot scenes).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
