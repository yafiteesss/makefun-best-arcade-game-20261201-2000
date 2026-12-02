[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/yafiteesss/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/yafiteesss/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

# Lumen Drift

An original arcade game for the [make.fun "Make the best arcade game" bounty](https://make.fun/c/best-arcade-game-20261201-2000).

Fly a lantern-moth through a falling ember storm. Catch the glowing wisps,
dodge the burning cinders, chain pickups into a combo, and skim a cinder for a
graze bonus. Every fifth wave brings an Ember Surge. Three lives, escalating
waves, instant restarts — one rule to learn, a hundred rounds to master.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

- Move: mouse or arrow keys / WASD
- Pause: P or Esc
- Start / restart: Space, Enter, or click

## Layout

- `game/` — the game as plain static files (no build step, no network requests)
- `screenshots/` — 3–4 screenshots taken from the game's own code
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — a tiny local static server for play-testing

All art is drawn on canvas and all sound is synthesized with WebAudio — the game
ships no image, audio, or font files.
