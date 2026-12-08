import { timingSafeEqual } from 'node:crypto';
import type { ParaStat } from '../../src/types.js';

export const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra },
  });

export const bad = (msg: string, status = 400) => json({ error: msg }, status);

export const CLASS_RE = /^[A-Z0-9-]{3,16}$/;
const ID_RE = /^[A-Za-z0-9-]{8,64}$/;
const PARA_RE = /^p\d{1,3}$/;
const CHAPTER_RE = /^[a-z0-9-]{2,40}$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Teacher endpoints need the TEACHER_PASSCODE env var, sent as the x-teacher-key header. */
export function requireTeacher(req: Request): Response | null {
  const expected = process.env.TEACHER_PASSCODE;
  if (!expected) return bad('TEACHER_PASSCODE is not set on the server', 503);
  const got = req.headers.get('x-teacher-key') ?? '';
  const a = Buffer.from(got);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return bad('wrong passcode', 401);
  return null;
}

export async function readJson<T>(req: Request, maxBytes = 200_000): Promise<T | null> {
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

const oneOf = <T extends string>(v: unknown, allowed: readonly T[]): T | null => (allowed.includes(v as T) ? (v as T) : null);
const bool = (v: unknown) => (typeof v === 'boolean' ? v : null);

/** Validate one incoming summary. Returns null if anything is off, so junk never reaches the DB. */
export function cleanStat(r: unknown, studentId: string, classCode: string): ParaStat | null {
  if (!r || typeof r !== 'object') return null;
  const o = r as Record<string, unknown>;
  if (typeof o.chapterId !== 'string' || !CHAPTER_RE.test(o.chapterId)) return null;
  if (typeof o.paraId !== 'string' || !PARA_RE.test(o.paraId)) return null;
  if (typeof o.day !== 'string' || !DAY_RE.test(o.day)) return null;
  const id = `${studentId}:${o.chapterId}:${o.paraId}:${o.day}`;
  if (o.id !== id) return null;
  return {
    id,
    studentId,
    classCode,
    chapterId: o.chapterId,
    paraId: o.paraId,
    day: o.day,
    visits: Math.max(0, Math.min(999, Number(o.visits) | 0)),
    activeBucket: oneOf(o.activeBucket, ['<1m', '1-3m', '>3m'] as const) ?? '<1m',
    triggered: o.triggered === true,
    triggerKind: oneOf(o.triggerKind, ['slow', 'skim', 'help'] as const),
    chip: oneOf(o.chip, ['busy', 'word', 'idea'] as const),
    qcCorrect: bool(o.qcCorrect),
    mis: typeof o.mis === 'string' && /^M_[A-Z0-9_]{1,30}$/.test(o.mis) ? o.mis : null,
    resolvedBy: oneOf(o.resolvedBy, ['hint', 'simple', 'example', 'practice', 'qc'] as const),
    simulated: false,
  };
}

export const validId = (v: unknown): v is string => typeof v === 'string' && ID_RE.test(v);
export const validChapter = (v: unknown): v is string => typeof v === 'string' && CHAPTER_RE.test(v);

/** Turn a storage error into a message a teacher can act on. Never includes keys. */
export function explainError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/42501|permission denied/i.test(msg))
    return 'Database permission denied. In Supabase → SQL Editor, run the two "grant" lines at the end of supabase/schema.sql.';
  if (/PGRST205|42P01|does not exist|Could not find the table/i.test(msg))
    return 'Database tables are missing. In Supabase → SQL Editor, run supabase/schema.sql.';
  if (/supabase 401|Invalid API key|No API key/i.test(msg))
    return 'Supabase rejected the key. Check SUPABASE_SERVICE_ROLE_KEY in Vercel (use the secret / service_role key), then redeploy.';
  if (/fetch failed|ENOTFOUND|getaddrinfo/i.test(msg)) return 'Cannot reach Supabase. Check SUPABASE_URL in Vercel, then redeploy.';
  return `Server error: ${msg.slice(0, 200)}`;
}

/** Wrap a route handler so failures come back as JSON with a readable message, not a bare 500. */
export const safe =
  (fn: (req: Request) => Promise<Response>) =>
  async (req: Request): Promise<Response> => {
    try {
      return await fn(req);
    } catch (e) {
      console.error(e);
      return bad(explainError(e), 500);
    }
  };
