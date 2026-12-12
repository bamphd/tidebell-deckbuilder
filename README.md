# tidebell-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/bamphd/tidebell-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/bamphd/tidebell-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

TIDEBELL — Keeper of the Drowned Clock: an original roguelike deckbuilder. Maren, keeper of a drowned lighthouse, drafts a deck of bell-and-brass cards, spends 3 Energy a turn from a 5-card hand, reads enemy intents, and climbs a branching chart of sunken rooms — fights, elites, rests, shops, treasure — to the Clockwork Leviathan. The run ends at the boss, or when the tide takes her HP.

## How to play

- **Chart a route:** click a glowing room on the branching map. Every route ends at the boss.
- **Combat:** draw 5 cards, gain 3 Energy. Click a card (or press 1–5); cards that need a target ask you to click an enemy. E or END TURN passes. The bubble over each enemy is its exact next move — attack, block, strength, or weaken.
- **Build the deck:** draft 1 of 3 cards after each fight (or skip). Elites and treasure grant relics. Rests heal 30% or upgrade a card. Shops sell cards, card removal, and mending for brass.
- **Statuses:** Weak (attacks −25%), Vulnerable (takes +50%), Poison (ticks each enemy turn), Block (absorbs damage, expires next turn), Exhaust (gone for that fight).
- 20 cards, 8 relics, 7 enemy kinds, synthesized WebAudio bells — and every run is deterministic from its seed (`?seed=` in the URL).

## Controls

- Mouse: click rooms, cards, targets, buttons
- 1–5: play a card · E: end turn · D: view deck · H: help · Esc: cancel/close

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is plain static files under `game/` (index.html + style.css + src/game.js, no library, no network request) and plays offline in desktop Chrome. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. Screenshot states: `?shot=combat|map|boss|reward`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
