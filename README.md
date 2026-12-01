# Neon Breaker — Breakout × Arena Shooter

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/819362147d/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/819362147d/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon arcade hybrid: bounce the ball, smash the brick wall, and blast the
hunter drones that shoot back. Fully offline — plain static files, no
libraries, no network requests, and every sound is synthesized live with
WebAudio.

## How to play

| Input | Action |
| --- | --- |
| Mouse | Move the paddle (it chases the pointer) |
| ← → or A / D | Move the paddle |
| Space / Click | Launch the ball, fire the laser |
| Enter | Start / play again |
| P | Pause |
| M | Mute |

Break every brick to clear the wave. Each wave is faster, with tougher
cores and more drones. A plasma hit from a drone costs a life — you have 3.
Losing a life slows time for a heartbeat and flashes the screen edges red,
so you can regroup before the next serve.

## Boss waves and special bricks

Every 5th wave a **Mothership** owns the sky: a wide boss with a health
bar that patrols above a thinner brick wall, firing three-way plasma
spreads. Crack its core with the ball or laser fire for +1000 (each return
visit is worth +250 more and has more armour), and it rains power-up
capsules when it goes down. The wave only clears when both the wall and
the Mothership are gone.

- **Splitter bricks** (twin-dot markings, from wave 2) burst into two
  extra balls when they break.
- **Ghost bricks** (pale and flickering, from wave 3) phase in and out of
  view — one hit, but hard to keep your eye on.

## Power-ups

Capsules fall from broken bricks. Catch them with the paddle:

- **W — Wide paddle** (12s): a much bigger paddle
- **M — Multiball**: splits the ball into three
- **L — Laser** (8s): Space / Click fires twin bolts
- **S — Shield**: a net across the bottom saves the next lost ball
- **T — Slow ball** (6s): everything gets a little easier
- **\+ — Extra life** (rare)

Combos build while you keep breaking bricks without a break — each chained
brick is worth more. Wave-clear bonuses grow with the wave.

## Scoring

- Brick: 50 + combo bonus · Hunter drone: 150 · Mothership: 1000 (+250
  per return visit) · Wave clear: 400 + 100/wave
- Score is shown at the top, lives as hearts top-left, wave top-right, and
  the game-over screen shows the final score next to your persistent best
  (kept in the browser between visits).

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Hand the game in with `main.ts` (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page (1280×800 canvas, scales to the window)
- `game/src/config.js` — all tuning numbers
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/world.js` — simulation: paddle, balls, bricks, drones, scoring
- `game/src/entities.js` — brick walls, drones, power-ups, particles
- `game/src/render.js` — canvas drawing: field, HUD, title, game over
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/shots.js` — deterministic `?shot=start|play|end&seed=1` scenes
- `game/src/main.js` — wiring: fixed-step loop, screenshot mode
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=m80dwv5e&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
