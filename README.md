# ashen-banner-tactics-20261213

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Alhazard29/ashen-banner-tactics-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Alhazard29/ashen-banner-tactics-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Ashen Banner** — a turn-based tactics campaign in the browser. Five heroes (knight, archer, mage, cleric, rogue) fight four battles across a ford, ruined walls, a shrine road and the Ashen Warden's court. Terrain is the plan: forest gives cover, hills give aim, walls block sight, rivers slow the crossing, and flanking turns a shot into a crit. Every attack previews hit %, damage, crit chance, the reasons behind the odds, and the counterattack before you commit — and the battle log tells you why a shot missed. The enemy AI scores every reachable tile by expected damage, cover and exposure, focuses wounded heroes, and hunts your cleric. Levels and wounds carry through the campaign; fallen heroes return wounded.

Mouse, touch, or keyboard (arrows + Enter, Tab next hero, Space end turn, H help). No network, no assets, no library — plain static files under `game/`, WebAudio synth sounds, hand-drawn canvas units. Try `?seed=7` for a deterministic run and `?demo=1` to watch the AI command both sides.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in the entry (copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=4zhb3zrh&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
