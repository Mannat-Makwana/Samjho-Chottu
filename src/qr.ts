import type { ActiveBucket, Chip, LadderStep, ParaStat, TriggerKind } from './types';

// Progress QR: the same per-part daily summaries that /api/sync receives, packed small enough for a QR code a
// cheap phone camera can read. No raw events, nothing the child typed. Pure functions, so they are unit-tested.
//
//   SJ1|<part>/<total>|<studentId>|<nickname, URI-encoded>|<classCode>|<section>~<section>…
//   section = <chapterId>:<YYYY-MM-DD>=<record>,<record>…
//   record  = <para n>.<visits>.<bucket 0-2>.<triggered 0/1>.<kind>.<chip>.<qc>.<misconception>.<resolved>
//             kind s/k/h, chip b/w/i, qc 1/0, resolved h/s/e/p/q; "-" means none.

export const QR_PREFIX = 'SJ1';
/** Characters per QR code: keeps codes at a density a low-end phone camera reads reliably. */
export const QR_MAX = 600;

type Student = { id: string; nickname: string; classCode: string };

const BUCKET: ActiveBucket[] = ['<1m', '1-3m', '>3m'];
const KIND: Record<TriggerKind, string> = { slow: 's', skim: 'k', help: 'h' };
const CHIP: Record<Chip, string> = { busy: 'b', word: 'w', idea: 'i' };
const RES: Record<LadderStep | 'qc', string> = { hint: 'h', simple: 's', example: 'e', practice: 'p', qc: 'q' };
const invert = <T extends string>(o: Record<T, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k])) as Record<string, T>;
const KIND_R = invert(KIND);
const CHIP_R = invert(CHIP);
const RES_R = invert(RES);

function record(s: ParaStat): string {
  return [
    s.paraId.slice(1),
    s.visits,
    Math.max(0, BUCKET.indexOf(s.activeBucket)),
    s.triggered ? 1 : 0,
    s.triggerKind ? KIND[s.triggerKind] : '-',
    s.chip ? CHIP[s.chip] : '-',
    s.qcCorrect === null ? '-' : s.qcCorrect ? 1 : 0,
    s.mis ?? '-',
    s.resolvedBy ? RES[s.resolvedBy] : '-',
  ].join('.');
}

/** Pack summaries into one or more QR payloads. Records are never split across codes. */
export function encodeProgress(student: Student, stats: ParaStat[]): string[] {
  const groups = new Map<string, string[]>();
  for (const s of [...stats].sort((a, b) => a.day.localeCompare(b.day) || a.chapterId.localeCompare(b.chapterId) || Number(a.paraId.slice(1)) - Number(b.paraId.slice(1)))) {
    const k = `${s.chapterId}:${s.day}`;
    groups.set(k, [...(groups.get(k) ?? []), record(s)]);
  }
  const head = (i: number, n: number) => [QR_PREFIX, `${i}/${n}`, student.id, encodeURIComponent(student.nickname), student.classCode].join('|');
  const budget = QR_MAX - head(99, 99).length - 1;

  // Greedy fill: add records to the current code until the next one would not fit.
  const bodies: string[] = [];
  let cur = new Map<string, string[]>();
  const size = (m: Map<string, string[]>) => [...m].map(([k, rs]) => `${k}=${rs.join(',')}`).join('~').length;
  for (const [k, rs] of groups)
    for (const r of rs) {
      const trial = new Map(cur);
      trial.set(k, [...(trial.get(k) ?? []), r]);
      if (size(trial) > budget && cur.size) {
        bodies.push([...cur].map(([kk, v]) => `${kk}=${v.join(',')}`).join('~'));
        cur = new Map([[k, [r]]]);
      } else cur = trial;
    }
  if (cur.size || !bodies.length) bodies.push([...cur].map(([kk, v]) => `${kk}=${v.join(',')}`).join('~'));
  return bodies.map((b, i) => `${head(i + 1, bodies.length)}|${b}`);
}

export type DecodedProgress = { part: number; total: number; student: Student; stats: ParaStat[] };

/** Unpack one QR payload. Throws on anything that isn't a Samjho progress code. The server validates again. */
export function decodeProgress(text: string): DecodedProgress {
  const [prefix, pt, id, nick, classCode, body = ''] = text.trim().split('|');
  if (prefix !== QR_PREFIX || !pt || !id || !nick || !classCode) throw new Error('Not a Samjho progress code');
  const [part, total] = pt.split('/').map(Number);
  if (!(part >= 1 && total >= part)) throw new Error('Bad part number');
  const student = { id, nickname: decodeURIComponent(nick), classCode };
  const stats: ParaStat[] = [];
  for (const section of body ? body.split('~') : []) {
    const [key, recs = ''] = section.split('=');
    const cut = key.lastIndexOf(':');
    const chapterId = key.slice(0, cut);
    const day = key.slice(cut + 1);
    for (const r of recs ? recs.split(',') : []) {
      const [n, v, b, t, k, c, q, m, res] = r.split('.');
      if (res === undefined) throw new Error('Bad record');
      const paraId = `p${n}`;
      stats.push({
        id: `${id}:${chapterId}:${paraId}:${day}`,
        studentId: id,
        classCode,
        chapterId,
        paraId,
        day,
        visits: Number(v) || 0,
        activeBucket: BUCKET[Number(b)] ?? '<1m',
        triggered: t === '1',
        triggerKind: KIND_R[k] ?? null,
        chip: CHIP_R[c] ?? null,
        qcCorrect: q === '-' ? null : q === '1',
        mis: m === '-' ? null : m,
        resolvedBy: RES_R[res] ?? null,
      });
    }
  }
  return { part, total, student, stats };
}
