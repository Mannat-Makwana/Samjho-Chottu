import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chapter as plants } from '../content/plants-food.ts';
import { chapter as maths } from '../content/simple-equations.ts';
import { bestHelp, pilotMeasures } from '../src/aggregate.ts';
import type { Chapter, L, ParaStat, Question, StudentRow } from '../src/types.ts';

const both: Chapter[] = [plants, maths];

const filled = (l: L, where: string) => {
  assert.ok(l.en.trim(), `${where}: English missing`);
  assert.ok(l.hi.trim(), `${where}: Hindi missing`);
};

function checkQuestion(c: Chapter, q: Question, where: string) {
  filled(q.q, `${where} question`);
  filled(q.explain, `${where} explain`);
  assert.equal(q.options.filter((o) => o.correct).length, 1, `${where}: exactly one correct option`);
  for (const o of q.options) {
    filled(o.t, `${where} option`);
    if (o.mis) assert.ok(c.misconceptions[o.mis], `${where}: unknown misconception ${o.mis}`);
    assert.ok(!(o.correct && o.mis), `${where}: a correct option cannot carry a misconception`);
  }
}

for (const c of both) {
  test(`${c.id}: every part is complete in English and Hindi`, () => {
    assert.ok(c.paras.length >= 3);
    c.paras.forEach((p, i) => {
      assert.equal(p.id, `p${i + 1}`, 'ids run p1, p2, … in order (the sync API expects p<number>)');
      assert.equal(p.n, i + 1);
      for (const k of ['title', 'text', 'hint', 'simple', 'example'] as const) filled(p[k], `${c.id}/${p.id} ${k}`);
      for (const w of p.words) filled(w.meaning, `${c.id}/${p.id} word ${w.term}`);
      assert.ok(p.qc.length >= 1, `${c.id}/${p.id}: needs a quick check`);
      p.qc.forEach((q) => checkQuestion(c, q, `${c.id}/${p.id}/${q.id}`));
      checkQuestion(c, p.practice, `${c.id}/${p.id}/practice`);
      if (p.work) {
        assert.ok(p.problem && p.work.length >= 1, `${c.id}/${p.id}: maths step needs problem + working`);
        for (const line of p.work) if (typeof line !== 'string') filled(line, `${c.id}/${p.id} working`);
      }
    });
    for (const [id, m] of Object.entries(c.misconceptions)) filled(m.fix, `${c.id} ${id}`);
  });

  test(`${c.id}: question ids are unique`, () => {
    const ids = c.paras.flatMap((p) => [...p.qc.map((q) => q.id), p.practice.id]);
    assert.equal(new Set(ids).size, ids.length);
  });
}

for (const c of both) {
  test(`${c.id}: every "spot the mistake" item is well-formed`, () => {
    const ms = c.mistakes ?? [];
    assert.ok(ms.length >= 3, 'at least 3 mistakes per chapter');
    assert.equal(new Set(ms.map((m) => m.id)).size, ms.length, 'unique ids');
    for (const m of ms) {
      const where = `${c.id}/${m.id}`;
      filled(m.title, `${where} title`);
      filled(m.explain, `${where} explain`);
      assert.ok(c.paras.some((p) => p.id === m.after), `${where}: unlocks after a real part`);
      assert.ok(m.wrong >= 0 && m.wrong < m.lines.length, `${where}: wrong line index in range`);
      assert.ok(c.misconceptions[m.mis], `${where}: unknown misconception ${m.mis}`);
      for (const l of [...m.lines, m.fixed]) if (typeof l !== 'string') filled(l, `${where} line`);
      const text = (l: string | L) => (typeof l === 'string' ? l : l.en);
      assert.notEqual(text(m.fixed), text(m.lines[m.wrong]), `${where}: the fix must differ from the mistake`);
    }
  });
}

test('maths: every step is a worked-example step', () => {
  assert.ok(maths.paras.every((p) => p.work && p.problem));
});

// ---------- aggregates

const stat = (studentId: string, paraId: string, extra: Partial<ParaStat> = {}): ParaStat => ({
  id: `${studentId}:${maths.id}:${paraId}:2026-12-08`,
  studentId,
  classCode: 'T1',
  chapterId: maths.id,
  paraId,
  day: '2026-12-08',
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
const students: StudentRow[] = ['a', 'b', 'c', 'd'].map((id) => ({ id, classCode: 'T1', nickname: id }));

test('best help needs enough evidence, then picks the step that helped most', () => {
  const few = [stat('a', 'p3', { triggered: true, chip: 'idea', resolvedBy: 'hint' }), stat('b', 'p3', { triggered: true, chip: 'idea', resolvedBy: 'hint' })];
  assert.deepEqual(bestHelp(maths, students, few), {}, 'two resolutions are not enough');
  const more = [...few, stat('c', 'p3', { triggered: true, chip: 'idea', resolvedBy: 'example' }), stat('d', 'p3', { triggered: true, chip: 'idea', resolvedBy: 'qc' })];
  assert.deepEqual(bestHelp(maths, students, more), { p3: { step: 'hint', n: 2, of: 3 } }, 'quick-check passes are not "help"');
});

test('pilot measures count real students only', () => {
  const sim: StudentRow = { id: 'sim-1', classCode: 'T1', nickname: 'Sim', simulated: true };
  const rows = [
    stat('a', 'p1', { triggered: true, triggerKind: 'slow', chip: 'busy' }),
    stat('b', 'p1', { triggered: true, triggerKind: 'slow', chip: 'idea', qcCorrect: false, resolvedBy: 'example' }),
    stat('c', 'p2', { triggered: true, triggerKind: 'help', chip: 'word' }),
    stat('sim-1', 'p1', { triggered: true, triggerKind: 'slow', chip: 'busy', simulated: true }),
  ];
  const m = pilotMeasures(maths.id, [...students, sim], rows);
  assert.equal(m.students, 3);
  assert.equal(m.checkIns, 2);
  assert.equal(m.chipAnswers, 2);
  assert.equal(m.busy, 1, 'false alarms: 1 of 2');
  assert.equal(m.askedFirst, 1);
  assert.equal(m.helpedCases, 2);
  assert.equal(m.workedThrough, 1);
  assert.deepEqual([m.qcAsked, m.qcRight], [1, 0]);
});
