# Asteroids for the web

The browser version of [asteroids_](https://github.com/Jerenemy/asteroids_), the game I wrote in Python with PyGame. Play it at
[jeremyzay.com/game](https://jeremyzay.com/game), where the high scores are too.

It used to be the Python game itself, run in the browser by pygbag. That was slow and blurry, and it broke on refresh, so this is
a port to JavaScript and WebGL 2. The original keeps its own repo and nothing here changes it.

## Run it

There is nothing to build.

```bash
npm start
```

Then open http://localhost:8000. A local copy has no score server, so the board stays empty.

```bash
npm test
```

## What is where

`game/` is the whole site:

- `sim.js`: the rules, on the original's 50 ticks a second, with its speeds, sizes, timers and points. It draws nothing, so the tests can play it. The first comment lists what differs from the original.
- `main.js`: the clock, the keys and touches, and what each event looks and sounds like
- `gl.js`: the WebGL 2 renderer. `canvas2d.js` stands in for it where WebGL 2 is missing.
- `scene.js`, `fx.js`, `text.js`, `signature.js`: the picture
- `audio.js`: the original's sounds with some synthesized bass and echo under them
- `scores.js`: the high scores, kept by [jeremyzay.com](https://github.com/Jerenemy/website)

The website serves a copy of `game/`. After a change here, copy it over from the website's folder:

```bash
rsync -a --delete ../asteroids_web/game/ app/static/asteroids/
```
