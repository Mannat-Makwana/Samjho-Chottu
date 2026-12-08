import Dexie, { type EntityTable } from 'dexie';
import type { Chip, LadderStep, Lang, LookupResult, ParaStat, ReviewMap, TriggerKind } from './types';
import type { BestHelp } from './aggregate';
import { PRIOR, type Weights } from './engine/model';

export type Profile = {
  id: string;
  nickname: string;
  classCode: string;
  lang: Lang;
  wpm: number; // reading-speed baseline, starts from a preset and adapts
  wpmN: number; // how many paragraphs the baseline has learned from
  share: boolean; // send daily summaries to the teacher
  createdAt: number;
};

export type EventRow = {
  id?: number;
  profileId: string;
  t: number;
  type: string;
  paraId?: string;
  data?: Record<string, unknown>;
};

export type ModelRow = {
  profileId: string;
  weights: Weights;
  nUpdates: number;
  lastLabels: { t: number; y: number; source: string }[];
};

export type ProgressRow = {
  key: string; // `${profileId}:${chapterId}:${paraId}`
  profileId: string;
  chapterId: string;
  paraId: string;
  day: string;
  visits: number;
  activeMs: number;
  triggered: boolean;
  triggerKind: TriggerKind | null;
  chip: Chip | null;
  qcCorrect: boolean | null;
  mis: string | null;
  resolvedBy: LadderStep | 'qc' | null;
  done: boolean;
  updatedAt: number;
};

export type OutboxRow = { id: string; profileId: string; payload: ParaStat; attempts: number; nextTryAt: number };
export type MetaRow = { key: string; value: unknown };
export type LookupRow = { key: string; result: LookupResult; updatedAt: number };

export const db = new Dexie('samjho') as Dexie & {
  profiles: EntityTable<Profile, 'id'>;
  events: EntityTable<EventRow, 'id'>;
  models: EntityTable<ModelRow, 'profileId'>;
  progress: EntityTable<ProgressRow, 'key'>;
  outbox: EntityTable<OutboxRow, 'id'>;
  meta: EntityTable<MetaRow, 'key'>;
  lookups: EntityTable<LookupRow, 'key'>;
};

db.version(1).stores({
  profiles: 'id',
  events: '++id, profileId, t',
  models: 'profileId',
  progress: 'key, profileId',
  outbox: 'id, profileId, nextTryAt',
  meta: 'key',
});

// v2: more than one chapter, so paragraph ids (p1, p2…) repeat. Progress, reading position and the review map
// become per chapter. Everything stored before v2 belongs to the Science chapter.
db.version(2)
  .stores({ progress: 'key, profileId, chapterId' })
  .upgrade(async (tx) => {
    const progress = tx.table('progress');
    const rows = (await progress.toArray()) as ProgressRow[];
    await progress.clear();
    await progress.bulkPut(rows.map((r) => ({ ...r, key: progressKey(r.profileId, r.chapterId, r.paraId) })));
    const meta = tx.table('meta');
    for (const m of (await meta.toArray()) as MetaRow[]) {
      if (m.key === 'review') await meta.put({ key: 'review:plants-food', value: m.value });
      else if (/^pos:[^:]+$/.test(m.key)) await meta.put({ key: `${m.key}:plants-food`, value: m.value });
      else continue;
      await meta.delete(m.key);
    }
  });

export const progressKey = (profileId: string, chapterId: string, paraId: string) => `${profileId}:${chapterId}:${paraId}`;

// v3: offline cache of word/sentence meanings looked up while reading (shared by all profiles on this phone).
db.version(3).stores({ lookups: 'key, updatedAt' });

export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

export const DEFAULT_WPM = 80; // preset for Grade 7 second-language readers. Simulated, not measured.

export async function getModel(profileId: string): Promise<ModelRow> {
  return (await db.models.get(profileId)) ?? { profileId, weights: [...PRIOR], nUpdates: 0, lastLabels: [] };
}

export async function logEvent(e: Omit<EventRow, 'id' | 't'>) {
  await db.events.add({ ...e, t: Date.now() });
}

/** Keep raw events for 14 days only. */
export async function pruneEvents() {
  await db.events.where('t').below(Date.now() - 14 * 864e5).delete();
}

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key);
  return row ? (row.value as T) : fallback;
}
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value });

export const getReviewMap = (chapterId: string) => getMeta<ReviewMap>(`review:${chapterId}`, {});
export const getBestHelp = (chapterId: string, classCode: string) => getMeta<BestHelp>(`best:${chapterId}:${classCode}`, {});

export async function getCachedLookup(key: string): Promise<LookupResult | null> {
  try {
    const row = await db.lookups.get(key);
    return row ? row.result : null;
  } catch {
    return null;
  }
}

export async function putCachedLookup(key: string, result: LookupResult): Promise<void> {
  try {
    await db.lookups.put({ key, result, updatedAt: Date.now() });
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function forgetProfile(profileId: string) {
  // Looked-up meanings are cached per phone, not per child; clear them too so nothing hints at what was looked up.
  await db.lookups.clear();
  await db.transaction('rw', [db.profiles, db.events, db.models, db.progress, db.outbox], async () => {
    await db.profiles.delete(profileId);
    await db.events.where('profileId').equals(profileId).delete();
    await db.models.delete(profileId);
    await db.progress.where('profileId').equals(profileId).delete();
    await db.outbox.where('profileId').equals(profileId).delete();
  });
}
