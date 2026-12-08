import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeProgress, encodeProgress, QR_MAX } from '../src/qr.ts';
import type { ParaStat } from '../src/types.ts';

const student = { id: '3f2a9c1e-1111-4222-8333-944455556666', nickname: 'Riya | रिया', classCode: 'GHS7A' };

const stat = (chapterId: string, n: number, day: string, extra: Partial<ParaStat> = {}): ParaStat => ({
  id: `${student.id}:${chapterId}:p${n}:${day}`,
  studentId: student.id,
  classCode: student.classCode,
  chapterId,
  paraId: `p${n}`,
  day,
  visits: 1,
  activeBucket: '<1m',
  triggered: false,
  triggerKind: null,
  chip: null,
  qcCorrect: null,
  mis: null,
  resolvedBy: null,
  ...extra,
});

const sortKey = (s: ParaStat) => s.id;

test('round trip keeps every field, across chapters and days', () => {
  const stats = [
    stat('plants-food', 1, '2026-12-07'),
    stat('plants-food', 4, '2026-12-07', { visits: 2, activeBucket: '1-3m', triggered: true, triggerKind: 'slow', chip: 'idea', qcCorrect: false, mis: 'M_SOIL', resolvedBy: 'example' }),
    stat('plants-food', 5, '2026-12-08', { triggered: true, triggerKind: 'skim', qcCorrect: true, resolvedBy: 'qc' }),
    stat('simple-equations', 3, '2026-12-08', { activeBucket: '>3m', triggered: true, triggerKind: 'help', chip: 'word', resolvedBy: 'hint' }),
    stat('simple-equations', 10, '2026-12-08', { chip: 'busy', triggered: true, triggerKind: 'slow' }),
  ];
  const codes = encodeProgress(student, stats);
  assert.equal(codes.length, 1);
  const d = decodeProgress(codes[0]);
  assert.deepEqual(d.student, student, 'nickname with | and Hindi survives');
  assert.deepEqual([d.part, d.total], [1, 1]);
  assert.deepEqual([...d.stats].sort((a, b) => sortKey(a).localeCompare(sortKey(b))), [...stats].sort((a, b) => sortKey(a).localeCompare(sortKey(b))));
});

test('a lot of progress splits into several codes, each small enough to scan', () => {
  const stats: ParaStat[] = [];
  for (const day of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'])
    for (const ch of ['plants-food', 'simple-equations'])
      for (let n = 1; n <= 10; n++) stats.push(stat(ch, n, day, { triggered: n % 3 === 0, triggerKind: n % 3 === 0 ? 'slow' : null, chip: n % 3 === 0 ? 'idea' : null, mis: n % 3 === 0 ? 'M_ONE_SIDE' : null }));
  const codes = encodeProgress(student, stats);
  assert.ok(codes.length > 1, 'needs more than one code');
  for (const c of codes) assert.ok(c.length <= QR_MAX, `code too long: ${c.length}`);
  const back = codes.map(decodeProgress);
  back.forEach((d, i) => assert.deepEqual([d.part, d.total], [i + 1, codes.length]));
  assert.equal(back.flatMap((d) => d.stats).length, stats.length, 'no record lost or duplicated');
});

test('no progress still makes one valid (empty) code', () => {
  const [c] = encodeProgress(student, []);
  assert.deepEqual(decodeProgress(c).stats, []);
});

test('rejects anything that is not a Samjho code', () => {
  assert.throws(() => decodeProgress('https://example.com'));
  assert.throws(() => decodeProgress('SJ1|1/1|id'));
  assert.throws(() => decodeProgress('SJ1|1/1|id|nick|C1|plants-food:2026-12-08=1.1.0'));
});
