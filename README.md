# Game of Life

John Conway's Game of Life in the browser. Draw cells, drop in classic patterns, and watch them grow, move and die. Try other "Life-like" rules and share patterns as RLE text.

**Live demo:** https://itsmefaijas.github.io/game-of-life/

## Features

- Draw and erase with mouse, pen or finger (right-click or Shift to erase)
- Pattern library: glider, blinker, toad, beacon, pulsar, lightweight spaceship, R-pentomino, acorn, diehard and the glider gun
- Play, pause, single step, speed and cell size; stops by itself when the pattern becomes still
- Wrap-around edges (a torus) or fixed edges, optional trails
- Rules: Conway B3/S23, HighLife, Seeds, Day & Night, Maze
- Import and export RLE, the standard Life pattern format

## Use the engine

```js
const Life = require('./life.js');
let g = Life.place(Life.make(20, 20), Life.parseRLE('bo$2bo$3o!').cells, 1, 1);
g = Life.step(g, Life.rule('B3/S23'), true);
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas Thacharakkal
