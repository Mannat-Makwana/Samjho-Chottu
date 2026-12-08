import { getStore } from './_lib/store.js';
import { bad, json, readJson, requireTeacher, validChapter, safe } from './_lib/http.js';
import { chapters } from '../content/index.js';
import { ITEM_KINDS, type ItemKind, type ReviewEntry } from '../src/types.js';

// POST { chapter, paraId, kind, status, body? } (teacher) → { review }
export const POST = safe(async (req: Request) => {
  const denied = requireTeacher(req);
  if (denied) return denied;
  const b = await readJson<{ chapter?: unknown; paraId?: unknown; kind?: unknown; status?: unknown; body?: { en?: unknown; hi?: unknown } }>(req);
  if (!b || !validChapter(b.chapter) || !chapters[b.chapter]) return bad('bad chapter');
  const chapter = chapters[b.chapter];
  if (!chapter.paras.some((p) => p.id === b.paraId)) return bad('bad paragraph');
  if (!ITEM_KINDS.includes(b.kind as ItemKind)) return bad('bad kind');
  if (!['draft', 'approved', 'rejected'].includes(b.status as string)) return bad('bad status');
  const entry: ReviewEntry = { status: b.status as ReviewEntry['status'], at: new Date().toISOString() };
  if (b.body) {
    if (!['hint', 'simple', 'example'].includes(b.kind as string)) return bad('only hint/simple/example can be edited');
    const { en, hi } = b.body;
    if (typeof en !== 'string' || typeof hi !== 'string' || !en.trim() || en.length > 2000 || hi.length > 2000) return bad('bad body');
    entry.body = { en: en.trim(), hi: hi.trim() };
  }
  const store = getStore();
  const key = `${b.paraId}:${b.kind}`;
  // Approving or rejecting without a new body keeps an earlier teacher edit.
  if (!entry.body) {
    const prev = (await store.getReview(chapter.id))[key];
    if (prev?.body) entry.body = prev.body;
  }
  await store.setReview(chapter.id, key, entry);
  return json({ review: await store.getReview(chapter.id) });
});
