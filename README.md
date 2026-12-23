# Asteroids, in the browser

My PyGame game, [asteroids_](https://github.com/Jerenemy/asteroids_), running on a web page. Play it at
[jeremyzay.com/game](https://jeremyzay.com/game).

This is the game's own Python, not a rewrite. `game/asteroids.zip` holds its files exactly as they are committed, and the page runs them
with Python and PyGame compiled for browsers ([Pyodide](https://pyodide.org), loaded from jsDelivr).

- `game/web.py` sets up what a page does differently before the game's `main.py` starts: the window size, the 50 frames a second, short taps, the
  font and the high scores.
- `game/player.js` loads everything, fits the picture to the page, adds buttons on a phone and sends scores to the website.
- `game/keyboard.ttf` stands in for Keyboard, the Mac font the game asks for. It is [Inter](https://rsms.me/inter/) spaced to
  match, made by `tools/font.py` and licensed under `game/keyboard-font-license.txt`.

## Run it

```bash
npm start
```

Then open http://localhost:8080. Any web server for the `game` folder will do. The high scores need the website's `/api/leaderboard`; without it the game uses the ones in its own
`high_scores.json`.

## Update the game

Change it in `asteroids_`, commit, then pack it:

```bash
python3 tools/pack.py ../asteroids_ HEAD game/asteroids.zip
```

It currently holds commit `c0cf802`. The website has its own copy of the `game` folder, in `app/static/asteroids`.

## Test

```bash
npm install
pip install pygame-ce
npm test
```

This plays 6,000 frames twice with the same seed, clock and keys, once on the desktop and once in a browser, and checks that the
pixels are the same. `node tests/browsers.mjs webkit` plays it for a few seconds in one browser. GitHub runs both on each pull
request, WebKit on Linux and on a Mac.
