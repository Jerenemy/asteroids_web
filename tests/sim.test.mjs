// The rules, played without a screen: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../game/sim.js';

const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const STILL = { left: false, right: false, thrust: false, fire: false, shots: 0, aim: null };
const open = () => { const g = sim.createGame(1280, 800, seeded(1)); sim.startGame(g); g.rocks = []; g.events = []; return g; };

test('the ship turns, flies and wraps like the original', () => {
  const g = open();
  sim.step(g, { ...STILL, right: true });
  assert.equal(g.ship.angle, 4.5);
  g.ship.angle = 0;
  sim.step(g, { ...STILL, thrust: true });
  assert.ok(Math.abs(g.ship.vy + 0.3) < 1e-9);
  sim.step(g, STILL);
  assert.ok(Math.abs(g.ship.vy + 0.28) < 1e-9);
  g.ship.y = 0.1; g.ship.vy = -5;
  sim.step(g, STILL);
  assert.ok(g.ship.y > 790 && Math.abs(g.ship.y - g.ship.py) < 6, 'its last position wraps with it');
});

test('a shot rock splits in two; the smallest pays 100 and is gone', () => {
  const g = open(), s = g.ship;
  g.rocks = [sim.makeRock(g, s.x, s.y - 200, 60, 0, sim.COLORS[0])];
  sim.step(g, { ...STILL, shots: 1 });
  for (let i = 0; i < 12 && g.points === 0; i++) sim.step(g, STILL);
  assert.equal(g.points, 10);
  assert.deepEqual(g.rocks.map(r => r.size), [30, 30]);
  const h = open();
  h.rocks = [sim.makeRock(h, h.ship.x, h.ship.y - 60, 18, 90, sim.COLORS[0])];
  h.rocks[0].vy = 0;
  sim.step(h, { ...STILL, shots: 1 }); sim.step(h, STILL); sim.step(h, STILL);
  assert.equal(h.points, 100);
  assert.equal(h.rocks.length, 0);
});

test('a fast bullet cannot jump over a small rock', () => {
  const g = open();
  g.rocks = [sim.makeRock(g, 640, 200, 15, 0, sim.COLORS[0])];
  g.bullets = [{ x: 640, y: 240, px: 640, py: 240, vx: 0, vy: -90, life: 10 }];
  sim.step(g, STILL);
  assert.equal(g.points, 100);
});

test('the ship is safe at first, then a rock costs a life, and the third ends the game', () => {
  const g = open();
  const hit = () => { g.rocks = [sim.makeRock(g, g.ship.x, g.ship.y, 40, 0, sim.COLORS[0])]; sim.step(g, STILL); g.rocks = []; };
  hit();
  assert.equal(g.lives, 3);
  for (let life = 2; life >= 0; life--) {
    g.ship.safe = 0; hit();
    assert.equal(g.lives, life);
    for (let i = 0; i < sim.DYING; i++) { sim.step(g, STILL); g.rocks = []; g.enemies = []; g.enemyBullets = []; }
  }
  assert.equal(g.state, 'over');
  assert.ok(g.events.some(e => e.type === 'over'));
  for (let i = 0; i < 500; i++) sim.step(g, {});
});

test('twenty long games on odd screens hold together', () => {
  let deepest = 1;
  for (let seed = 1; seed <= 20; seed++) {
    const wide = seed % 2, g = sim.createGame(wide ? 1400 : 690, wide ? 731 : 1484, seeded(seed)), rng = seeded(seed * 7);
    sim.startGame(g);
    let i = 0, reached = 1, turn = 0;
    for (; i < 50 * 240 && g.state === 'playing'; i++) {
      if (i % 25 === 0) turn = rng();
      sim.step(g, { left: turn < 0.3, right: turn > 0.7, thrust: rng() < 0.2, fire: true, shots: 0, aim: null });
      if (g.ship && rng() < 0.995) g.ship.safe = Math.max(g.ship.safe, 1);      // mostly spared, to reach the crowded levels
      if (g.level > reached) { reached = g.level; assert.ok((i + 1) / sim.TICKS >= sim.secondsToLevel(reached), 'the server would refuse this level'); }
      for (const o of [...g.rocks, ...g.enemies, ...g.bullets, ...g.enemyBullets, ...(g.ship ? [g.ship] : [])]) assert.ok(Number.isFinite(o.x + o.y + o.px + o.py));
      assert.ok(g.points % 10 === 0 && g.rocks.length < 200 && g.points <= 800 * (i + 1) / sim.TICKS + 1000);
      g.events.length = 0;
    }
    deepest = Math.max(deepest, reached);
  }
  assert.ok(deepest >= 5, `only reached level ${deepest}`);
});
