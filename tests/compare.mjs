// Is the game in the browser the game on a desktop? Plays both with the same seed, clock and keys and
// compares the pixels: npm install, then node tests/compare.mjs. Needs python3 with pygame-ce.
// WS=<a running Playwright server> and PYTHON=<an interpreter> are optional.
import { chromium } from 'playwright';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const root = path.dirname(import.meta.dirname), TICKS = 6000, sh = promisify(execFile), python = process.env.PYTHON || 'python3';
const files = http.createServer((q, r) => {
  const name = path.basename(q.url.split('?')[0]) || 'index.html', file = path.join(root, 'game', name);
  if (q.url.startsWith('/api') || !fs.existsSync(file)) { r.writeHead(404); return r.end(); }
  let body = fs.readFileSync(file);
  if (name === 'player.js') body += '\nwindow.T = { get python() { return python; }, get web() { return web; } };';
  r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(name)] || 'application/octet-stream' });
  r.end(body);
});
await new Promise(done => files.listen(0, '127.0.0.1', done));

async function desktop() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'asteroids-'));
  await sh(python, ['-I', '-m', 'zipfile', '-e', path.join(root, 'game/asteroids.zip'), folder]);
  const { stdout } = await sh(python, [path.join(root, 'tests/desktop.py'), folder, String(TICKS)], { maxBuffer: 1e8 });
  fs.rmSync(folder, { recursive: true });
  return stdout;
}
async function web() {
  const browser = process.env.WS ? await chromium.connect(process.env.WS) : await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1165, height: 756 } });
  await page.goto(`http://127.0.0.1:${files.address().port}/`);
  await page.waitForFunction(() => window.T?.web, null, { timeout: 60000 });
  const out = await page.evaluate(([drive, ticks]) => T.python.runPython(`
from engine import game_state
game_state.object_manager.wipe_obj_lists()
game_state.animation_manager.animations.clear()
exec(source, globals())
"\\n".join(drive(${ticks}))`, { globals: T.python.toPy({ source: drive, __name__: 'compare' }) }), [fs.readFileSync(path.join(root, 'tests/drive.py'), 'utf8'), TICKS]);
  await browser.close();
  return out;
}
const lines = text => text.split('\n').filter(l => /^(\d+|states) /.test(l));
const [a, b] = (await Promise.all([desktop(), web()])).map(lines);
const same = a.filter((l, i) => l === b[i]).length;
console.log(`${same} of ${a.length} checks identical; ${a.at(-1)}`);
process.exit(a.length > 1 && same === a.length && a.length === b.length ? 0 : 1);
