# Tideledger — one day on Larkmere Lake

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/chuen4802-rgb/tideledger-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/chuen4802-rgb/tideledger-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game in the browser: one day, 06:00 to 22:00, four spots on
an original lake, fourteen species, and a boat rent of 300 coins due by
nightfall. Everything is hand-drawn canvas and synthesised WebAudio — no
libraries, no assets, no network.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080).

- **Aim** with the mouse or ←/→; the marker shows the water depth there.
- **Hold SPACE / mouse** to charge the cast, release to throw. Further casts
  reach deeper water; a better rod reaches further still.
- **Read the bobber.** Shy fish tap it first (nibbles — striking scares them).
  The true bite shows the species' style: a dip, a plunge, or a sideways
  slide. Strike with SPACE / click inside the window.
- **Work the tension bar.** Hold to reel, release to give line. A shaking
  fish is about to surge; red-line a surge and the line snaps, leave it slack
  and the hook drops out.
- **1–4** switch spots (Reed Shallows, Stone Jetty, Lily Cove, Deep Channel),
  **L** opens the logbook, **B** the dockside shop, **M** mutes.

## Systems

- **Spots, times, weather, depth, bait** all multiply into who can bite:
  dawn pike in the reeds, trout off the cold jetty, ember koi among the lilies
  at dusk, moon catfish and the Old King Sturgeon in the deep channel at
  night. The HUD names what is biting here now.
- **14 species**, each with its own body plan, pattern, bite style, strength,
  feeding hours and price — drawn from one data table, silhouetted in the
  logbook until caught.
- **Shop**: sell the creel, buy rods (cast reach + tension control), bait
  (attracts chosen species), bobbers (longer strike window), a hat, a creel
  and a dock lantern.
- **The day**: sky, sun, moon and water follow the clock; weather turns;
  22:00 closes the ledger with a grade.
- `?seed=N` replays the same lake; `?shot=cover|fight|log|shop` stages the
  screenshot states (see `shots.json`).

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | page shell and canvas |
| `game/src/config.js` | geometry, day clock, sky keyframes, palette |
| `game/src/random.js` | seeded RNG (`?seed=N`) |
| `game/src/species.js` | the fourteen fish: bodies, bites, habits, prices |
| `game/src/spots.js` | four spots and the bite-weight model |
| `game/src/gear.js` | rods, bait, bobbers, extras |
| `game/src/state.js` | the day: clock, creel, coins, logbook |
| `game/src/fishing.js` | cast, bobber reading, strike, tension fight |
| `game/src/render.js` | sky, water, dock, angler, rod and line |
| `game/src/render-fish.js` | species-true fish drawing |
| `game/src/render-ui.js` | HUD, catch card, logbook, shop, day end |
| `game/src/input.js` | keyboard and mouse |
| `game/src/audio.js` | synthesised sound and lake ambience |
| `game/src/shots.js` | screenshot staging states |
| `game/src/main.js` | game loop |
| `main.ts` | make.fun hand-in: copies `game/` + `screenshots/`, writes `dossier.json` |

Handing in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

<sub>Entered on [make.fun](https://make.fun/?ref=chuen4802-rgb&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
