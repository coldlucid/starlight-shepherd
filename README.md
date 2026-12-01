# starlight-shepherd

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/coldlucid/starlight-shepherd/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/coldlucid/starlight-shepherd/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Starlight Shepherd — an original arcade game. You are a lantern shepherd in a night meadow: golden motes drift into your light and follow you, so lead them through the Moon Gate to bank points. Violet wisps hunt your light — one touch scatters your flock and costs a lantern. Bank a chain at once to multiply it, risk a red ember worth 50, and fire a flare (SPACE / click) to push the wisps back. Score at the top, lanterns for lives top-left, wave top-right, game over shows the final score.

## Run it

```sh
node serve.ts
# open http://localhost:8080 — mouse or WASD to move, SPACE / click to flare, P to pause, R to restart
```

Node 22.18 or later, standard library only. The game is static files under `game/` (no network, no build step) with synthesized WebAudio sound and no assets.

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

## How it plays

- **Gather** — motes that drift into your glow join your flock and trail behind you in a chain.
- **Bank** — lead the chain into the Moon Gate. Each mote is 10 points; motes banked within 3 seconds of each other build a chain multiplier up to x5.
- **Risk** — red embers are worth 50 but drift near the wisps. Waves raise the gate quota and send faster, more numerous wisps that lunge when close.
- **Survive** — three lanterns. A wisp's touch scatters the flock and costs one. The flare pushes wisps back and stuns them, on a 4-second cooldown.

## Files

- `game/index.html` — the page; `game/src/` — one file per job: `config.js` (tuning), `random.js` (seeded night), `world.js` (rules), `render.js` (canvas + HUD), `input.js` (keyboard + mouse), `audio.js` (synthesized sound), `shots.js` (screenshot autopilot), `main.js` (loop + screens)
- `screenshots/` — title, play, gate delivery and game over, rendered by the game's own code (`?shot=start|play|gate|end&seed=7`)
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` and writes `dossier.json` with `vendor/makefun-game.ts`
- `serve.ts` — a tiny static server for play-testing

## License

MIT — see LICENSE.
