import type { Chapter, Chip, LadderStep, ParaStat, StudentRow } from './types';

// Class-level aggregates, used by the teacher dashboard (browser) and "Tomorrow's 5 minutes" (server).
// Only counts. No per-child judgement words anywhere.

export type ParaAgg = {
  paraId: string;
  n: number;
  readers: number;
  paused: number; // students the app checked in with on this paragraph
  chips: Record<Chip, number>;
  qcAsked: number;
  qcRight: number;
  mis: Record<string, number>;
  resolved: Record<LadderStep | 'qc', number>;
  topMis: string | null;
  topHelp: LadderStep | null;
};

export type StudentAgg = { id: string; nickname: string; simulated: boolean; read: number; helpedOn: number[]; lastDay: string | null };

const STEPS = ['hint', 'simple', 'example', 'practice', 'qc'] as const;

function argmax(rec: Record<string, number>): string | null {
  let best: string | null = null;
  for (const [k, v] of Object.entries(rec)) if (v > 0 && (best === null || v > rec[best])) best = k;
  return best;
}

export function aggregate(chapter: Chapter, students: StudentRow[], stats: ParaStat[]) {
  // Collapse multiple days into one record per (student, paragraph); later days win for answers.
  const merged = new Map<string, ParaStat>();
  for (const s of [...stats].filter((s) => s.chapterId === chapter.id).sort((a, b) => a.day.localeCompare(b.day))) {
    const key = `${s.studentId}:${s.paraId}`;
    const prev = merged.get(key);
    merged.set(
      key,
      prev
        ? {
            ...s,
            visits: prev.visits + s.visits,
            triggered: prev.triggered || s.triggered,
            triggerKind: s.triggerKind ?? prev.triggerKind,
            chip: s.chip ?? prev.chip,
            qcCorrect: s.qcCorrect ?? prev.qcCorrect,
            mis: s.mis ?? prev.mis,
            resolvedBy: s.resolvedBy ?? prev.resolvedBy,
          }
        : s,
    );
  }
  const rows = [...merged.values()];

  const paras: ParaAgg[] = chapter.paras.map((p) => {
    const rs = rows.filter((r) => r.paraId === p.id);
    const chips: Record<Chip, number> = { busy: 0, word: 0, idea: 0 };
    const mis: Record<string, number> = {};
    const resolved = Object.fromEntries(STEPS.map((s) => [s, 0])) as ParaAgg['resolved'];
    let paused = 0;
    let qcAsked = 0;
    let qcRight = 0;
    for (const r of rs) {
      if (r.triggered) paused++;
      if (r.chip) chips[r.chip]++;
      if (r.qcCorrect !== null) {
        qcAsked++;
        if (r.qcCorrect) qcRight++;
      }
      if (r.mis) mis[r.mis] = (mis[r.mis] ?? 0) + 1;
      if (r.resolvedBy) resolved[r.resolvedBy]++;
    }
    return {
      paraId: p.id,
      n: p.n,
      readers: rs.length,
      paused,
      chips,
      qcAsked,
      qcRight,
      mis,
      resolved,
      topMis: argmax(mis),
      // "What helped" ranks the help steps only; getting the quick check right isn't help.
      topHelp: argmax({ ...resolved, qc: 0 }) as ParaAgg['topHelp'],
    };
  });

  const studentAggs: StudentAgg[] = students.map((s) => {
    const rs = rows.filter((r) => r.studentId === s.id);
    return {
      id: s.id,
      nickname: s.nickname,
      simulated: !!s.simulated,
      read: rs.length,
      helpedOn: rs
        .filter((r) => r.triggered && r.chip !== 'busy')
        .map((r) => chapter.paras.find((p) => p.id === r.paraId)?.n ?? 0)
        .sort((a, b) => a - b),
      lastDay: rs.reduce<string | null>((m, r) => (m === null || r.day > m ? r.day : m), null),
    };
  });

  return { paras, students: studentAggs, anySimulated: students.some((s) => s.simulated) };
}

export const HELP_LABEL: Record<LadderStep | 'qc', string> = {
  hint: 'a small hint',
  simple: 'the simpler explanation',
  example: 'the real-life example',
  practice: 'a practice question',
  qc: 're-reading (got the check right)',
};
