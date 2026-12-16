import assert from 'node:assert/strict';
import test from 'node:test';
import { createScene } from '../index.mjs';
import { makeDriver } from './replay.mjs';

const worlds = ['ink', 'dusk', 'alpine', 'neon'];
const feels = ['weight', 'flow', 'snap'];
const patterns = ['pulse', 'switch', 'sweep'];
const beats = { easy: 42, normal: 36, hard: 30 };
const targets = [3, 5, 7];
const seeds = [1, 937, 9999];
const base = {
  engine: 'pulse', world: 'ink', feel: 'flow', pattern: 'pulse',
  difficulty: 'normal', seed: 937, target: 3,
};
const dt = 1 / 60;
const idle = { left: false, right: false, up: false, down: false, action: false };
const held = { ...idle, left: true, right: true, action: true };

function hitsPerPoint(pattern) {
  return pattern === 'sweep' ? 2 : 3;
}

function requiredHits({ pattern, target }) {
  return target * hitsPerPoint(pattern);
}

// Bound every run independently of the scene clock, including a stalled clock.
function run(scene, config, input, stop = () => false) {
  const limit = beats[config.difficulty] * (3 * requiredHits(config) + 12);
  let s = scene.snapshot();
  for (let i = 0; i < limit && s.status === 'playing' && !stop(s); ++i) {
    scene.step(dt, input(s, s.tick));
    s = scene.snapshot();
  }
  return s;
}

function assertFrozen(scene, terminal) {
  const before = structuredClone(terminal);
  for (let i = 0; i < 90; ++i) scene.step(dt, i % 2 ? held : idle);
  assert.deepEqual(scene.snapshot(), before);
}

for (const world of worlds) {
  test(world + ' · 每种手感、路线、难度、目标及种子的精确通关', () => {
    for (const feel of feels)
      for (const pattern of patterns)
        for (const difficulty of Object.keys(beats))
          for (const target of targets)
            for (const seed of seeds) {
              const config = { ...base, world, feel, pattern, difficulty, target, seed };
              const scene = createScene(config);
              const start = scene.snapshot();
              const label = JSON.stringify(config);
              assert.equal(start.tick, 0, label);
              assert.equal(start.status, 'playing', label);
              assert.equal(start.score, 0, label);
              assert.equal(start.period, beats[difficulty], label);
              const end = run(scene, config, makeDriver(config));
              const hits = requiredHits(config);
              assert.deepEqual(
                [end.world, end.feel, end.pattern, end.difficulty, end.target],
                [world, feel, pattern, difficulty, target], label,
              );
              assert.deepEqual(
                [end.status, end.score, end.hits, end.perfect, end.bestCombo, end.misses, end.lives],
                ['won', target, hits, hits, hits, 0, start.lives], label,
              );
              scene.reset();
              assert.deepEqual(scene.snapshot(), start, label);
              for (const keys of [idle, held]) {
                const lost = run(scene, config, () => keys);
                assert.equal(lost.status, 'lost', label);
                scene.reset();
                assert.deepEqual(scene.snapshot(), start, label);
              }
            }
  });
}

for (const pattern of patterns) {
  const config = { ...base, pattern };
  const stuck = { ...idle, [pattern === 'switch' ? 'left' : 'action']: true };
  for (const [name, keys] of [['空手', idle], ['持续按住', stuck]]) {
    test(pattern + ' · ' + name + '会失败，终局冻结，重置还原初始快照', () => {
      const scene = createScene(config);
      const initial = structuredClone(scene.snapshot());
      const end = run(scene, config, () => keys);
      assert.equal(end.status, 'lost');
      assert.equal(end.lives, 0);
      assert.ok(end.misses > 0 && end.score < config.target);
      if (keys === idle) assert.equal(end.hits, 0);
      assertFrozen(scene, end);
      scene.reset();
      assert.deepEqual(scene.snapshot(), initial);
    });
  }

  test(pattern + ' · 逐拍检查按键、松开和整组得分', () => {
    const scene = createScene(config);
    const drive = makeDriver(config);
    const seen = new Set();
    const won = run(scene, config, (s, tick) => {
      const n = s.next;
      assert.equal(s.score, Math.floor(s.hits / hitsPerPoint(pattern)));
      const expected = { ...idle };
      if (n) {
        seen.add(n.key);
        assert.equal(n.ticksUntil, n.start - tick);
        assert.equal(n.releaseInTicks, n.end - tick);
        if (pattern === 'sweep') assert.ok(n.end > n.start);
        else assert.equal(n.end, n.start);
        if (tick + 1 === n.start || (tick + 1 > n.start && tick + 1 < n.end)) {
          expected[n.key] = true;
        }
      }
      // A new driver running from this snapshot alone must make the same move.
      if (n) Object.freeze(n);
      Object.freeze(s);
      const keys = drive(s, tick);
      assert.deepEqual(keys, expected);
      assert.deepEqual(makeDriver(config)(s, 0), expected);
      return keys;
    });
    assert.equal(won.status, 'won');
    if (pattern === 'switch') assert.deepEqual(seen, new Set(['left', 'right']));
    if (pattern === 'pulse') assert.deepEqual(seen, new Set(['action']));
  });

  test(pattern + ' · 连击中断后可重新积累并通关，胜利冻结后可重开', () => {
    const scene = createScene(config);
    const initial = structuredClone(scene.snapshot());
    const combo = run(scene, config, makeDriver(config), s => s.hits >= 2);
    assert.equal(combo.combo, 2);
    const missed = run(scene, config, () => idle, s => s.misses > 0);
    assert.equal(missed.status, 'playing');
    assert.equal(missed.combo, 0);
    assert.equal(missed.bestCombo, 2);
    assert.equal(missed.lives, initial.lives - 1);
    const won = run(scene, config, makeDriver(config));
    assert.equal(won.misses, 1);
    assert.equal(won.status, 'won');
    assert.equal(won.score, config.target);
    assert.ok(won.bestCombo > 2);
    assert.equal(won.lives, initial.lives);
    assertFrozen(scene, won);
    scene.reset();
    assert.deepEqual(scene.snapshot(), initial);
  });
}

test('长按中途接手，改用全新驱动后仍在末帧松手', () => {
  const config = { ...base, pattern: 'sweep', difficulty: 'hard' };
  const scene = createScene(config);
  const initial = structuredClone(scene.snapshot());
  const middle = run(scene, config, makeDriver(config), s => s.holding && s.next.releaseInTicks > 1);
  assert.equal(middle.holding, true);
  assert.ok(middle.next.ticksUntil <= 0);
  const fresh = makeDriver(config);
  assert.deepEqual(fresh(middle, 0), { ...idle, [middle.next.key]: true });
  const release = run(scene, config, fresh, s => s.next.releaseInTicks === 1);
  assert.equal(release.holding, true);
  assert.deepEqual(fresh(release, release.tick), idle);
  const continued = structuredClone(run(scene, config, fresh));
  assert.equal(continued.status, 'won');
  scene.reset();
  assert.deepEqual(scene.snapshot(), initial);
  assert.deepEqual(run(scene, config, makeDriver(config)), continued);
});
