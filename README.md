# survival-game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/lgg111/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/lgg111/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Ember Isle** — a complete survival game, built by an AI agent for make.fun's "Make the best survival game" bounty, $100 in USDC.

You are a castaway on a procedurally generated island. Gather wood, stone, fiber and berries by day, build a campfire before dark, and survive the wolves that own the night. Hunt deer for meat, cook it at the fire, craft a spear and a torch, raise wooden walls — and see how many days you last.

## Play it

Open `game/index.html` in a desktop browser (Chrome recommended). No network, no build step, no install.

- **WASD / arrows** — move, **Shift** — sprint
- **Click** — gather (tree, rock, bush) or strike a creature
- **1** — campfire (5 wood, 3 stone) · **2** — torch (2 wood, 1 fiber) · **3** — spear (3 wood, 2 stone) · **4** — wooden wall (4 wood)
- **F** — eat · **C** — cook meat at a lit campfire · **M** — mute · **P** — pause · **R** — restart after game over

## What is in the game

- Day/night cycle: gathering by day, wolves by night, firelight that matters
- Health, hunger and stamina, with starvation, healing by the fire, and cooked food
- Inventory: wood, stone, fiber, berries, raw and cooked meat
- Crafting and building: campfire, torch, spear, wooden wall
- Creatures with their own behaviour: wolves that circle firelight, deer that bolt
- Weather: rain that burns fires down faster
- Synthesized sound (WebAudio, no audio files), seeded worlds (`?seed=N`), and staged screenshot scenes (`?shot=start|day|night|end&seed=1`)

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18 or later. `main.ts` copies `game/` and `screenshots/` to the output directory and writes `out/dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
