import { getStore } from './_lib/store.js';
import { bad, CLASS_RE, json, readJson, requireTeacher } from './_lib/http.js';
import { chapter } from '../content/plants-food.js';
import type { LadderStep, ParaStat, StudentRow } from '../src/types.js';

// POST { code, action: 'seed' | 'clear' } (teacher). Adds or removes a SIMULATED class so the dashboard
// has something to show. Every row is flagged simulated=true and the dashboard says so.

const NAMES = ['Asha', 'Ravi', 'Meena', 'Arjun', 'Pooja', 'Imran', 'Kavya', 'Sunil', 'Neha', 'Vikram', 'Rani', 'Deepak',
  'Sana', 'Gopal', 'Lata', 'Mohan', 'Priya', 'Raju', 'Anita', 'Farhan', 'Geeta', 'Ajay', 'Kiran', 'Tara'];

// Deterministic RNG so the demo looks the same every time.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const HARD: Record<string, number> = { p4: 0.5, p5: 0.3, p6: 0.65, p8: 0.25 };
const BEST_HELP: Record<string, LadderStep> = { p4: 'example', p6: 'example', p5: 'simple' };

export async function POST(req: Request) {
  const denied = requireTeacher(req);
  if (denied) return denied;
  const b = await readJson<{ code?: unknown; action?: unknown }>(req);
  const code = typeof b?.code === 'string' ? b.code.toUpperCase() : '';
  if (!CLASS_RE.test(code)) return bad('bad class code');
  const store = getStore();
  await store.deleteSimulated(code);
  if (b?.action === 'clear') return json({ ok: true });

  const r = rng(7);
  const day = new Date().toISOString().slice(0, 10);
  const stats: ParaStat[] = [];
  for (let i = 0; i < NAMES.length; i++) {
    const s: StudentRow = { id: `sim-${code}-${i}`, classCode: code, nickname: NAMES[i], simulated: true };
    await store.upsertStudent(s);
    const reached = 5 + Math.floor(r() * 6); // read up to paragraph 5..10
    for (const p of chapter.paras.slice(0, reached)) {
      const triggered = r() < (HARD[p.id] ?? 0.1);
      const chipRoll = r();
      const chip = triggered ? (chipRoll < 0.2 ? 'busy' : chipRoll < 0.45 ? 'word' : 'idea') : null;
      let qcCorrect: boolean | null = null;
      let mis: string | null = null;
      let resolvedBy: ParaStat['resolvedBy'] = null;
      if (chip && chip !== 'busy') {
        qcCorrect = r() < (p.id === 'p6' ? 0.35 : 0.55);
        if (qcCorrect) resolvedBy = 'qc';
        else {
          const wrong = p.qc[0].options.filter((o) => !o.correct && o.mis);
          mis = wrong.length ? (r() < 0.7 ? wrong[0].mis! : wrong[Math.floor(r() * wrong.length)].mis!) : null;
          const roll = r();
          resolvedBy = roll < 0.15 ? null : roll < 0.6 ? (BEST_HELP[p.id] ?? 'simple') : (['hint', 'simple', 'practice'] as const)[Math.floor(r() * 3)];
        }
      }
      stats.push({
        id: `${s.id}:${chapter.id}:${p.id}:${day}`,
        studentId: s.id,
        classCode: code,
        chapterId: chapter.id,
        paraId: p.id,
        day,
        visits: 1 + (triggered && r() < 0.4 ? 1 : 0),
        activeBucket: triggered ? '1-3m' : '<1m',
        triggered,
        triggerKind: triggered ? 'slow' : null,
        chip,
        qcCorrect,
        mis,
        resolvedBy,
        simulated: true,
      });
    }
  }
  await store.upsertStats(stats);
  return json({ ok: true, students: NAMES.length, rows: stats.length });
}
