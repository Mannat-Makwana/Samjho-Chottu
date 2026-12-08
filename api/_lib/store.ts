import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ParaStat, ReviewEntry, ReviewMap, StudentRow } from '../../src/types.js';

// Storage behind the API. Supabase (PostgREST over fetch, no SDK) when configured,
// otherwise a JSON file: .data/db.json locally, /tmp on Vercel (ephemeral; fine only for a quick demo).

export interface Store {
  kind: 'supabase' | 'file';
  upsertStudent(s: StudentRow): Promise<void>;
  upsertStats(rows: ParaStat[]): Promise<void>;
  listClass(code: string): Promise<{ students: StudentRow[]; stats: ParaStat[] }>;
  getReview(chapterId: string): Promise<ReviewMap>;
  setReview(chapterId: string, key: string, entry: ReviewEntry): Promise<void>;
  deleteSimulated(code: string): Promise<void>;
}

// ---------- file store
type FileDb = { students: Record<string, StudentRow>; stats: Record<string, ParaStat>; reviews: Record<string, ReviewMap> };

function fileStore(): Store {
  const file = process.env.VERCEL ? '/tmp/samjho-db.json' : path.join(process.cwd(), '.data', 'db.json');
  let chain: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<FileDb> => {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8')) as FileDb;
    } catch {
      return { students: {}, stats: {}, reviews: {} };
    }
  };
  const write = async (d: FileDb) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(d));
    await fs.rename(tmp, file);
  };
  // Serialize read-modify-write so concurrent requests don't lose updates.
  const mutate = (fn: (d: FileDb) => void) => {
    const next = chain.then(async () => {
      const d = await read();
      fn(d);
      await write(d);
    });
    chain = next.catch(() => undefined);
    return next;
  };

  return {
    kind: 'file',
    upsertStudent: (s) => mutate((d) => void (d.students[s.id] = s)),
    upsertStats: (rows) =>
      mutate((d) => {
        for (const r of rows) d.stats[r.id] = r;
      }),
    async listClass(code) {
      await chain;
      const d = await read();
      return {
        students: Object.values(d.students).filter((s) => s.classCode === code),
        stats: Object.values(d.stats).filter((s) => s.classCode === code),
      };
    },
    async getReview(chapterId) {
      await chain;
      return (await read()).reviews[chapterId] ?? {};
    },
    setReview: (chapterId, key, entry) =>
      mutate((d) => {
        d.reviews[chapterId] = { ...(d.reviews[chapterId] ?? {}), [key]: entry };
      }),
    deleteSimulated: (code) =>
      mutate((d) => {
        for (const [id, s] of Object.entries(d.students)) if (s.simulated && s.classCode === code) delete d.students[id];
        for (const [id, s] of Object.entries(d.stats)) if (s.simulated && s.classCode === code) delete d.stats[id];
      }),
  };
}

// ---------- Supabase store (tables: see supabase/schema.sql)
function supabaseStore(url: string, key: string): Store {
  const base = `${url.replace(/\/$/, '')}/rest/v1`;
  // Legacy service_role keys are JWTs and also go in Authorization. New sb_secret_ keys
  // are not JWTs: Supabase wants them only in the apikey header.
  const headers: Record<string, string> = { apikey: key, 'content-type': 'application/json' };
  if (key.startsWith('eyJ')) headers.authorization = `Bearer ${key}`;

  const req = async (p: string, init: RequestInit = {}) => {
    const res = await fetch(`${base}/${p}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } });
    if (!res.ok) throw new Error(`supabase ${res.status}: ${await res.text()}`);
    return res;
  };
  const upsert = (table: string, rows: unknown[], onConflict: string) =>
    req(`${table}?on_conflict=${onConflict}`, {
      method: 'POST',
      headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rows),
    });

  const statToRow = (s: ParaStat) => ({
    id: s.id,
    student_id: s.studentId,
    class_code: s.classCode,
    chapter_id: s.chapterId,
    para_id: s.paraId,
    day: s.day,
    visits: s.visits,
    active_bucket: s.activeBucket,
    triggered: s.triggered,
    trigger_kind: s.triggerKind,
    chip: s.chip,
    qc_correct: s.qcCorrect,
    mis: s.mis,
    resolved_by: s.resolvedBy,
    simulated: !!s.simulated,
    updated_at: new Date().toISOString(),
  });
  const rowToStat = (r: Record<string, unknown>): ParaStat => ({
    id: r.id as string,
    studentId: r.student_id as string,
    classCode: r.class_code as string,
    chapterId: r.chapter_id as string,
    paraId: r.para_id as string,
    day: r.day as string,
    visits: r.visits as number,
    activeBucket: r.active_bucket as ParaStat['activeBucket'],
    triggered: r.triggered as boolean,
    triggerKind: r.trigger_kind as ParaStat['triggerKind'],
    chip: r.chip as ParaStat['chip'],
    qcCorrect: r.qc_correct as boolean | null,
    mis: r.mis as string | null,
    resolvedBy: r.resolved_by as ParaStat['resolvedBy'],
    simulated: r.simulated as boolean,
  });
  const enc = encodeURIComponent;

  return {
    kind: 'supabase',
    async upsertStudent(s) {
      await upsert(
        'students',
        [{ id: s.id, class_code: s.classCode, nickname: s.nickname, simulated: !!s.simulated, updated_at: new Date().toISOString() }],
        'id',
      );
    },
    async upsertStats(rows) {
      if (rows.length) await upsert('para_stats', rows.map(statToRow), 'id');
    },
    async listClass(code) {
      const [st, ps] = await Promise.all([
        req(`students?class_code=eq.${enc(code)}&select=*`).then((r) => r.json() as Promise<Record<string, unknown>[]>),
        req(`para_stats?class_code=eq.${enc(code)}&select=*&limit=20000`).then((r) => r.json() as Promise<Record<string, unknown>[]>),
      ]);
      return {
        students: st.map((r) => ({ id: r.id as string, classCode: r.class_code as string, nickname: r.nickname as string, simulated: r.simulated as boolean })),
        stats: ps.map(rowToStat),
      };
    },
    async getReview(chapterId) {
      const rows = (await (await req(`reviews?chapter_id=eq.${enc(chapterId)}&select=*`)).json()) as Record<string, unknown>[];
      const map: ReviewMap = {};
      for (const r of rows) map[r.key as string] = { status: r.status as ReviewEntry['status'], body: (r.body as ReviewEntry['body']) ?? undefined, at: r.updated_at as string };
      return map;
    },
    async setReview(chapterId, key, entry) {
      await upsert('reviews', [{ chapter_id: chapterId, key, status: entry.status, body: entry.body ?? null, updated_at: entry.at }], 'chapter_id,key');
    },
    async deleteSimulated(code) {
      await req(`para_stats?class_code=eq.${enc(code)}&simulated=eq.true`, { method: 'DELETE' });
      await req(`students?class_code=eq.${enc(code)}&simulated=eq.true`, { method: 'DELETE' });
    },
  };
}

let cached: Store | undefined;
export function getStore(): Store {
  if (cached) return cached;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  cached = SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY ? supabaseStore(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) : fileStore();
  return cached;
}
