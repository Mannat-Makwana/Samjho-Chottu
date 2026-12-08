import { db, setMeta, type ProgressRow, type Profile } from './db';
import type { ActiveBucket, ParaStat, ReviewMap } from './types';
import type { BestHelp } from './aggregate';

// Outbox → /api/sync. Only per-paragraph daily summaries leave the phone; raw events never do.

const BACKOFF_MS = [30_000, 120_000, 600_000];

const bucket = (ms: number): ActiveBucket => (ms < 60_000 ? '<1m' : ms < 180_000 ? '1-3m' : '>3m');

/** The daily summary of one part: the only thing about reading that ever leaves the phone (by sync or progress QR). */
export function toStat(p: ProgressRow, profile: Profile): ParaStat {
  return {
    id: `${profile.id}:${p.chapterId}:${p.paraId}:${p.day}`,
    studentId: profile.id,
    classCode: profile.classCode,
    chapterId: p.chapterId,
    paraId: p.paraId,
    day: p.day,
    visits: p.visits,
    activeBucket: bucket(p.activeMs),
    triggered: p.triggered,
    triggerKind: p.triggerKind,
    chip: p.chip,
    qcCorrect: p.qcCorrect,
    mis: p.mis,
    resolvedBy: p.resolvedBy,
  };
}

export async function queueProgress(p: ProgressRow, profile: Profile) {
  if (!profile.share) return;
  const payload = toStat(p, profile);
  const id = payload.id;
  // Same id ⇒ the newer summary replaces the queued one.
  await db.outbox.put({ id, profileId: profile.id, payload, attempts: 0, nextTryAt: 0 });
  void flush();
}

let flushing = false;

export async function flush(): Promise<void> {
  if (flushing || !navigator.onLine) return;
  flushing = true;
  try {
    const due = await db.outbox.where('nextTryAt').belowOrEqual(Date.now()).limit(50).toArray();
    if (!due.length) return;
    const byProfile = new Map<string, typeof due>();
    for (const row of due) byProfile.set(row.profileId, [...(byProfile.get(row.profileId) ?? []), row]);
    for (const [profileId, rows] of byProfile) {
      const profile = await db.profiles.get(profileId);
      if (!profile) {
        await db.outbox.bulkDelete(rows.map((r) => r.id));
        continue;
      }
      try {
        const res = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            student: { id: profile.id, nickname: profile.nickname, classCode: profile.classCode },
            records: rows.map((r) => r.payload),
          }),
        });
        if (!res.ok) throw new Error(`sync ${res.status}`);
        const { accepted } = (await res.json()) as { accepted: string[] };
        // Only delete what the server confirmed, and only if it wasn't re-queued with newer data meanwhile.
        await db.transaction('rw', db.outbox, async () => {
          for (const r of rows) {
            if (!accepted.includes(r.id)) continue;
            const cur = await db.outbox.get(r.id);
            if (cur && JSON.stringify(cur.payload) === JSON.stringify(r.payload)) await db.outbox.delete(r.id);
          }
        });
      } catch {
        await db.transaction('rw', db.outbox, async () => {
          for (const r of rows) {
            const cur = await db.outbox.get(r.id);
            if (!cur) continue;
            const attempts = cur.attempts + 1;
            await db.outbox.update(r.id, { attempts, nextTryAt: Date.now() + BACKOFF_MS[Math.min(attempts - 1, 2)] });
          }
        });
      }
    }
  } finally {
    flushing = false;
  }
}

/** Retry now: called when the network comes back. Clears backoff so the badge empties quickly. */
async function retryAll() {
  await db.outbox.toCollection().modify({ nextTryAt: 0 });
  void flush();
}

/** Fetch teacher reviews and class-ranked help for every chapter, for each class that has a reader on this phone. */
export async function refreshPacks(chapterIds: string[]): Promise<void> {
  if (!navigator.onLine) return;
  const classes = [...new Set((await db.profiles.toArray()).map((p) => p.classCode))];
  for (const chapterId of chapterIds) {
    for (const code of classes.length ? classes : [null]) {
      try {
        const q = `chapter=${encodeURIComponent(chapterId)}${code ? `&class=${encodeURIComponent(code)}` : ''}`;
        const res = await fetch(`/api/pack?${q}`);
        if (!res.ok) continue;
        const { review, best } = (await res.json()) as { review: ReviewMap; best?: BestHelp };
        await setMeta(`review:${chapterId}`, review);
        if (code && best) await setMeta(`best:${chapterId}:${code}`, best);
      } catch {
        /* offline or server down: keep the cached copies */
      }
    }
  }
}

let started = false;
export function startSync(chapterIds: string[]) {
  if (started) return;
  started = true;
  window.addEventListener('online', () => {
    void retryAll();
    void refreshPacks(chapterIds);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void flush();
  });
  setInterval(() => void flush(), 30_000);
  void flush();
  void refreshPacks(chapterIds);
}
