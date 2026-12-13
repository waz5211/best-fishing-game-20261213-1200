# Emberfin Cove — One Day's Catch

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/waz5211/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/waz5211/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game built for the make.fun competition
[best-fishing-game-20261213-1200](https://make.fun/c/best-fishing-game-20261213-1200).
You have one day of light — dawn to dusk — on a small, strange cove.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no assets: every picture is drawn in code
and every sound is synthesised with WebAudio.

- **Hold SPACE / mouse** to charge a cast, **release** to throw. Near water is
  quick and small; far water is slow, heavy and dangerous. Mind the wind.
- **Watch the bobber.** Nibbles dip it and lie; a real bite plunges it with a
  red **!** — strike then, not before. A perfect hook pays a bonus.
- **Fight the fish:** hold to reel, release when it surges (it telegraphs
  first). Keep the tension in the sweet spot to tire it; let it sit in the red
  and the line snaps.
- **1 / 2 / 3** — The Shallows, The Reedbed, Deep Channel. Each spot, and each
  phase of the day (dawn, midday, dusk), keeps its own species.
- **Q** — change bait (Dock Worm, Glow Grub, Silver Minnow, Ember Lure).
- **L** — the day's log: 12 species to find, counts, best weights, total worth.
- **G** — harbour shop: bait, cedar rod, braided line, lantern, woven creel.
- **P** pause · **M** sound · **R** restart the day.

Twelve original species live in the cove, from the Pebble Minnow to the
Gilded Sturgeon — and something ember-bright, the Emberfin itself, rises only
at last light.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` modules split by
  job: `species.js` data, `engine.js` logic, `art.js` drawing, `ui.js`
  interface, `audio.js` synthesised sound, `main.js` input and loop).
- `screenshots/` — four screenshots of the game, the first is the cover.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the competition kit's library, unchanged.

MIT licensed.
