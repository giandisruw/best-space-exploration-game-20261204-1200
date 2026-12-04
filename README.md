[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/giandisruw/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/giandisruw/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Cartographer

A complete, original space exploration game that runs offline in a desktop
browser from its own files — no network, no libraries, no build step.

You pilot a survey skiff across the Helios sector, a seeded star system with
one burning star and seven unmapped worlds. Fly out, hold the scanner beside
a world to chart it, and log every discovery. Fuel is the route decision:
thrust burns it, Helium-3 canisters refill it, and Beacon Station — your home
— refuels you free when you dock. Asteroids drift through the sector and cost
hull when they hit, and every half-minute the star throws a solar flare that
burns anything flying too close. Chart all seven worlds to complete the
sector; run out of fuel or hull and the mission ends.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Keyboard and mouse both work:

| Action | Keys / mouse |
|---|---|
| Thrust (the skiff drifts — fly with inertia) | WASD or arrow keys |
| Set a course — the skiff flies there itself | Click anywhere in the sector |
| Scan a world (hold it, near an uncharted world) | E |
| Launch / restart | Space, Enter, or click |
| Pause | P or Esc |
| Mute | M |

A world shows its name, whether it is charted, and the survey data it is
worth. The HUD shows fuel, hull, total survey data, worlds charted out of
seven, and mission time; the discovery log at bottom-left records everything
found, newest last. A scan takes 1.6 seconds and paints a ring around the
world as it completes; move away and the scan fades.

## Worlds of the Helios sector

- **Virelia** — an ocean world under a thin blue sky (110 data)
- **Kethra** — a desert world of dune seas and old riverbeds (110 data)
- **Nymbos** — a ringed gas giant humming with storms (110 data)
- **Ferron** — a rust-red world pocked with craters (70 data)
- **Glaciem** — an ice world, bright as a cracked mirror (70 data)
- **Myrrh** — a jungle world breathing green spores (70 data)
- **Obsidia** — a volcanic world veined with glowing glass (40 data)

Far worlds pay more, because the trip there costs more fuel. A Helium-3
canister is worth +25 fuel and +15 data.

## Sound

All sound is synthesized live with WebAudio — a thrust hum, scan ticks, a
discovery chime, collision thuds, a flare alarm and a win fanfare. No audio
files. Press M to mute.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (run with `MAKEFUN_OUTPUT_DIR=out` outside
  the grader)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning, worlds, colours), `random.js` (seeded random),
  `sector.js` (the rules: ship, planets, asteroids, flares, log),
  `render.js` (all drawing and the HUD), `audio.js` (synthesized sound),
  `input.js` (keyboard and mouse), `shots.js` (staged screenshot scenes),
  `main.js` (the frame loop and wiring)
- `screenshots/` — real renders of the game's own code in a headless browser
- `?shot=start|play|end&seed=1` stages a fixed scene for screenshots

## Reproducibility

Every sector, starfield and screenshot scene comes from one seed
(`?seed=N`, default random). The same seed always builds the same sector:
the same world positions, the same asteroids, the same stars. Run the
hand-in twice and the outputs are byte-identical:

## How it was tested

Played end-to-end in headless Chrome over CDP against a local static server:
launch, thrust, scanning a world to charted, collecting a Helium-3 canister,
pause freezing the clock, hull loss ending the mission, restart, and
click-to-fly — 21 checks, all passing, with zero console errors and zero
network requests (only local files). The three screenshots are real renders
of the game's own code in that browser (`?shot=play|start|end&seed=1`).

```sh
node serve.ts            # play it at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

---

Built for the make.fun bounty "Make the best space exploration game".
https://make.fun/?ref=0txwmf1m
