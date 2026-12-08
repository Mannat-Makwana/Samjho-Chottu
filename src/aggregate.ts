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

// ---------- class-ranked help ("what helped most classmates here")

export type BestHelp = Record<string, { step: LadderStep; n: number; of: number }>;

/** Per part, the help step that most often resolved confusion for this class. Needs ≥3 resolutions, ≥2 for the winner. */
export function bestHelp(chapter: Chapter, students: StudentRow[], stats: ParaStat[]): BestHelp {
  const out: BestHelp = {};
  for (const p of aggregate(chapter, students, stats).paras) {
    const { qc: _qc, ...help } = p.resolved;
    const of = Object.values(help).reduce((a, b) => a + b, 0);
    if (p.topHelp && of >= 3 && help[p.topHelp] >= 2) out[p.paraId] = { step: p.topHelp, n: help[p.topHelp], of };
  }
  return out;
}

// ---------- pilot measures (real students only)

export type PilotMeasures = {
  students: number;
  partsRead: number;
  checkIns: number; // the app checked in by itself (slow reading or skimming)
  chipAnswers: number; // check-ins after slow reading that got a chip answer
  busy: number; // of those, "I was busy": the false-alarm signal
  askedFirst: number; // child tapped Help before the app noticed: missed struggle
  helpedCases: number; // check-ins or help requests where the child wasn't busy
  workedThrough: number; // of those, a help step or the quick check resolved it
  qcAsked: number;
  qcRight: number;
};

export function pilotMeasures(chapterId: string, students: StudentRow[], stats: ParaStat[]): PilotMeasures {
  const real = new Set(students.filter((s) => !s.simulated).map((s) => s.id));
  const rows = stats.filter((s) => s.chapterId === chapterId && !s.simulated && real.has(s.studentId));
  const m: PilotMeasures = { students: new Set(rows.map((r) => r.studentId)).size, partsRead: rows.length, checkIns: 0, chipAnswers: 0, busy: 0, askedFirst: 0, helpedCases: 0, workedThrough: 0, qcAsked: 0, qcRight: 0 };
  for (const r of rows) {
    if (r.triggered && (r.triggerKind === 'slow' || r.triggerKind === 'skim')) m.checkIns++;
    if (r.triggerKind === 'slow' && r.chip) {
      m.chipAnswers++;
      if (r.chip === 'busy') m.busy++;
    }
    if (r.triggerKind === 'help') m.askedFirst++;
    if (r.triggered && r.chip !== 'busy') {
      m.helpedCases++;
      if (r.resolvedBy) m.workedThrough++;
    }
    if (r.qcCorrect !== null) {
      m.qcAsked++;
      if (r.qcCorrect) m.qcRight++;
    }
  }
  return m;
}
