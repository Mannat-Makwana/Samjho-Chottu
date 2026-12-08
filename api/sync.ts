import { getStore } from './_lib/store.js';
import { bad, cleanStat, CLASS_RE, json, readJson, validId, safe } from './_lib/http.js';

// POST { student: {id, nickname, classCode}, records: ParaStat[] } → { accepted: string[] }
// Upserts by deterministic id, so retries and duplicates are harmless.
export const POST = safe(async (req: Request) => {
  const body = await readJson<{ student?: { id?: unknown; nickname?: unknown; classCode?: unknown }; records?: unknown[] }>(req);
  if (!body?.student || !Array.isArray(body.records)) return bad('bad body');
  const { id, nickname, classCode } = body.student;
  if (!validId(id)) return bad('bad student id');
  if (typeof classCode !== 'string' || !CLASS_RE.test(classCode)) return bad('bad class code');
  const nick = typeof nickname === 'string' ? nickname.trim().slice(0, 24) : '';
  if (!nick) return bad('bad nickname');
  if (body.records.length > 100) return bad('too many records');

  const clean = body.records.map((r) => cleanStat(r, id, classCode)).filter((r) => r !== null);
  const store = getStore();
  await store.upsertStudent({ id, classCode, nickname: nick, simulated: false });
  await store.upsertStats(clean);
  return json({ accepted: clean.map((r) => r.id) });
});
