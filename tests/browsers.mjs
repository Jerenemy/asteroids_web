// Plays the game for a few seconds in one browser: node tests/browsers.mjs chromium|firefox|webkit
// It has to start, turn, fire, pause, keep its 50 frames a second, survive a refresh and raise no error.
import * as playwright from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const name = process.argv[2] || 'chromium', game = path.join(path.dirname(import.meta.dirname), 'game');
const server = http.createServer((q, r) => {
  const file = path.join(game, path.basename(q.url.split('?')[0]) || 'index.html');
  if (q.url.startsWith('/api') || !fs.existsSync(file)) { r.writeHead(404); return r.end(); }
  let body = fs.readFileSync(file);
  if (file.endsWith('player.js')) body += '\nwindow.T = { get state() { return state; }, py: code => python.runPython(code, { globals: web }) };';
  r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(file)] || 'application/octet-stream' });
  r.end(body);
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await playwright[name].launch(), page = await browser.newPage({ viewport: { width: 1165, height: 756 } });
const errors = [], prompts = [];    // not counted: the missing score server, and Firefox's notes as a refresh closes the page
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { console.log('  page:', m.text().slice(0, 300)); if (m.type() === 'error' && !/404|Navigated away/.test(m.text())) errors.push(m.text()); });
page.on('dialog', d => { prompts.push(d.type()); d.accept(); });
const state = want => page.waitForFunction(s => window.T?.state === s, want, { timeout: 60000 });
const key = async (k, ms = 80) => { await page.keyboard.press(k, { delay: ms }); await page.waitForTimeout(80); };

let from = Date.now();
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await state('title_menu');
console.log(name, browser.version(), 'title after', Date.now() - from, 'ms');
await page.mouse.click(400, 600);
await state('playing');
await key('ArrowRight', 300);
await key('Space');
const seen = await page.evaluate(async () => {
  T.py(`
from engine import game_state
frames = [0]
draw = playing.game.render_game
def counted():
    draw()
    frames[0] += 1
playing.game.render_game = counted`);
  const before = performance.now();
  await new Promise(done => setTimeout(done, 5000));
  return { fps: T.py('frames[0]') / (performance.now() - before) * 1000, turned: T.py('game_state.object_manager.get_user_spaceship().orientation') };
});
console.log(name, seen);
await key('p'); await state('paused');
await key('p'); await state('playing');
from = Date.now();
await page.reload();
await state('title_menu');
console.log(name, 'refreshed in', Date.now() - from, 'ms, prompts:', prompts.length);
await key('Space'); await state('playing');
await browser.close();
assert.deepEqual([errors, prompts], [[], []]);
assert.notEqual(seen.turned, 0);
assert(seen.fps > 40, `${seen.fps} frames a second`);
process.exit(0);
