import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRIOR, THRESHOLD, score, toVector, update, explain, slowThreshold } from '../src/engine/model.ts';

const base = { dwellRatio: 1, rereads: 0, skim: false, recentWrong: 0, recentHints: 0 };

test('normal reading does not trigger', () => {
  assert.ok(score(PRIOR, toVector(base)) < 0.1);
  assert.ok(score(PRIOR, toVector({ ...base, dwellRatio: 2 })) < THRESHOLD);
});

test('much slower than usual triggers', () => {
  assert.ok(score(PRIOR, toVector({ ...base, dwellRatio: 3.5 })) > THRESHOLD);
});

test('prior slow threshold is about 3x', () => {
  const t = slowThreshold(PRIOR);
  assert.ok(t > 2.5 && t < 3.5, `got ${t}`);
});

test('skim alone does not trigger, skim + a recent wrong answer does', () => {
  assert.ok(score(PRIOR, toVector({ ...base, dwellRatio: 0.2, skim: true })) < THRESHOLD);
  assert.ok(score(PRIOR, toVector({ ...base, dwellRatio: 0.2, skim: true, recentWrong: 1 })) >= THRESHOLD);
});

test('"I was busy" answers make the model less eager for this child', () => {
  const x = toVector({ ...base, dwellRatio: 3.5 });
  let w = PRIOR;
  for (let i = 0; i < 5; i++) w = update(w, x, 0);
  assert.ok(score(w, x) < score(PRIOR, x));
  assert.ok(slowThreshold(w) > slowThreshold(PRIOR));
});

test('"I didn\'t get it" when not triggered makes the model more eager', () => {
  const x = toVector({ ...base, dwellRatio: 2 });
  let w = PRIOR;
  for (let i = 0; i < 5; i++) w = update(w, x, 1);
  assert.ok(score(w, x) > score(PRIOR, x));
});

test('weights stay bounded', () => {
  const x = toVector({ ...base, dwellRatio: 50, rereads: 9, recentWrong: 9, recentHints: 9 });
  let w = PRIOR;
  for (let i = 0; i < 500; i++) w = update(w, x, 0);
  assert.ok(w.every((v) => v >= -8 && v <= 8));
});

test('explain lists slowness first for a slow visit', () => {
  const ex = explain(PRIOR, toVector({ ...base, dwellRatio: 3, rereads: 1 }));
  assert.equal(ex[0].feature, 'slow');
  assert.equal(ex[1].feature, 'rereads');
});
