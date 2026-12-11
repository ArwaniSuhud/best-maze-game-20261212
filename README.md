# Lantern Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/ArwaniSuhud/best-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/ArwaniSuhud/best-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

An original maze game: light the dark with your lantern, find the gold keys,
dodge the violet wisps, and escape through the glowing exit portal.

- **Maze you can see** — a freshly generated maze every run (21&times;21 on level 1,
  growing each level), with a marked start and a glowing exit gate.
- **Map that fills as you go** — fog of war: the maze and the minimap reveal
  themselves only where your lantern has shone.
- **Timed and counted** — a live timer, a step counter, keys collected, and a
  best time per run; reaching the exit shows your time and steps.
- **Keyboard + mouse** — move with WASD or arrow keys, or click any corridor
  to walk there automatically.
- **Harder for a reason** — each level is bigger, hides more keys, and from
  level 2 wisps patrol the corridors: a touch sends you back to the start
  and costs +5 seconds.

## Play

Serve `game/` with any static HTTP server and open `game/index.html` in
desktop Chrome. No network requests, no build step, no libraries — plain
HTML, CSS and canvas JavaScript.

## Files

- `game/index.html` — page, HUD, minimap, win overlay
- `game/style.css` — dark lantern-lit theme
- `game/maze.js` — recursive-backtracker maze generator + landmark placement
- `game/pathfind.js` — breadth-first search (click-to-walk, distances)
- `game/render.js` — canvas drawing: maze, fog of war, player, minimap
- `game/input.js` — keyboard and mouse controls
- `game/game.js` — state, timer, steps, keys, wisps, levels, win screen
- `game/main.js` — boot and render loop
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`,
  writes `dossier.json`)
- `vendor/makefun-game.ts` — the make.fun dossier library from the kit

## License

MIT — see `LICENSE`.
