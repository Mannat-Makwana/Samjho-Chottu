import { useState } from 'react';
import type { Chapter, L, Mistake } from '../types';
import { db, getMeta, logEvent, setMeta, type Profile } from '../db';
import { t, tl } from '../i18n';
import { useLive } from '../hooks';
import { Button, Sheet } from './ui';

// "Spot the mistake": another student's notes or working with one planted, stored mistake taken from a known
// misconception. The child taps the line they think is wrong. The answer is always revealed and explained, so the
// wrong idea is never left standing. Results stay on this phone.

export type MistakeResults = Record<string, { caught: boolean; at: number }>;

const key = (profileId: string, chapterId: string) => `mistakes:${profileId}:${chapterId}`;

export function useMistakes(profile: Profile, chapter: Chapter) {
  const results = useLive(() => getMeta<MistakeResults>(key(profile.id, chapter.id), {}), [profile.id, chapter.id], {} as MistakeResults);
  const done = useLive(
    async () =>
      new Set(
        (await db.progress.where('profileId').equals(profile.id).toArray()).filter((r) => r.chapterId === chapter.id && r.done).map((r) => r.paraId),
      ),
    [profile.id, chapter.id],
    new Set<string>(),
  );
  const items = chapter.mistakes ?? [];
  const unlocked = (m: Mistake) => done.has(m.after);
  const fresh = items.filter((m) => unlocked(m) && !results[m.id]);
  return { items, results, unlocked, fresh };
}

const line = (l: string | L, lang: Profile['lang']) => (typeof l === 'string' ? l : tl(l, lang));
const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

export function MistakeHunt({ profile, chapter, onClose }: { profile: Profile; chapter: Chapter; onClose: () => void }) {
  const lang = profile.lang;
  const { items, results, unlocked } = useMistakes(profile, chapter);
  const [open, setOpen] = useState<string | null>(null);
  const caught = Object.values(results).filter((r) => r.caught).length;
  const current = items.find((m) => m.id === open);

  if (current)
    return (
      <Sheet>
        <MistakeView
          key={current.id}
          profile={profile}
          chapter={chapter}
          m={current}
          onDone={() => {
            const next = items.find((m) => m.id !== current.id && unlocked(m) && !results[m.id]);
            setOpen(next ? next.id : null);
          }}
          onBack={() => setOpen(null)}
        />
      </Sheet>
    );

  return (
    <Sheet>
      <h3 className="text-xl font-bold">{t('spotTitle', lang)}</h3>
      <p className="mt-1 text-stone-600">{t('spotAbout', lang)}</p>
      {Object.keys(results).length > 0 && <p className="mt-2 text-sm font-semibold text-leaf-800">{fill(t('spotScore', lang), { a: caught, b: Object.keys(results).length })}</p>}
      <div className="mt-3 grid gap-2">
        {items.map((m) => {
          const ok = unlocked(m);
          const r = results[m.id];
          const n = chapter.paras.find((p) => p.id === m.after)?.n ?? 0;
          return (
            <button
              key={m.id}
              disabled={!ok}
              onClick={() => setOpen(m.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-left ${ok ? 'border-stone-200 bg-white' : 'border-dashed border-stone-200 bg-stone-50 text-stone-400'}`}
            >
              <span>
                <span className="block font-semibold">{tl(m.title, lang)}</span>
                {!ok && <span className="text-xs">🔒 {fill(t('spotLocked', lang), { n })}</span>}
              </span>
              <span className="shrink-0 text-sm">{r ? (r.caught ? '🕵️ ✓' : '👀') : ok ? '→' : ''}</span>
            </button>
          );
        })}
      </div>
      <Button className="mt-4 w-full" variant="ghost" onClick={onClose}>
        {t('close', lang)}
      </Button>
    </Sheet>
  );
}

function MistakeView({ profile, chapter, m, onDone, onBack }: { profile: Profile; chapter: Chapter; m: Mistake; onDone: () => void; onBack: () => void }) {
  const lang = profile.lang;
  const [picked, setPicked] = useState<number | null>(null);
  const caught = picked === m.wrong;
  const fix = chapter.misconceptions[m.mis]?.fix;

  const pick = async (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const k = key(profile.id, chapter.id);
    const prev = await getMeta<MistakeResults>(k, {});
    // Only the first try counts; later tries are practice.
    if (!prev[m.id]) await setMeta(k, { ...prev, [m.id]: { caught: i === m.wrong, at: Date.now() } });
    void logEvent({ profileId: profile.id, type: 'mistake', data: { id: m.id, caught: i === m.wrong } });
  };

  return (
    <div>
      <button className="text-sm text-stone-500 underline" onClick={onBack}>
        ← {t('spotTitle', lang)}
      </button>
      <h3 className="mt-1 text-lg font-bold">{tl(m.title, lang)}</h3>
      <p className="text-stone-600">{t('spotIntro', lang)}</p>
      <ol className="mt-3 grid gap-2">
        {m.lines.map((l, i) => {
          const state =
            picked === null ? 'border-stone-200 bg-white' : i === m.wrong ? 'border-amber-500 bg-amber-50' : i === picked ? 'border-stone-400 bg-stone-50' : 'border-stone-200 bg-white opacity-60';
          return (
            <li key={i}>
              <button
                disabled={picked !== null}
                onClick={() => void pick(i)}
                className={`flex min-h-12 w-full items-start gap-2 rounded-xl border-2 px-3 py-2 text-left ${state} ${typeof l === 'string' ? 'font-mono text-lg' : ''}`}
                aria-label={`${i + 1}: ${line(l, lang)}`}
              >
                <span className="font-sans text-sm text-stone-400">{i + 1}</span>
                <span className={picked !== null && i === m.wrong ? 'line-through decoration-amber-600' : ''}>{line(l, lang)}</span>
              </button>
              {picked !== null && i === m.wrong && (
                <p className={`mt-1 rounded-xl bg-leaf-50 px-3 py-2 text-leaf-900 ${typeof m.fixed === 'string' ? 'font-mono text-lg' : ''}`}>✓ {line(m.fixed, lang)}</p>
              )}
            </li>
          );
        })}
      </ol>
      {picked !== null && (
        <div className={`mt-3 rounded-xl p-3 ${caught ? 'bg-leaf-50' : 'bg-amber-50'}`}>
          <p className="font-semibold">{caught ? t('spotCaught', lang) : fill(t('spotMissed', lang), { n: m.wrong + 1 })}</p>
          <p className="mt-1 text-stone-700">{tl(m.explain, lang)}</p>
          {fix && <p className="mt-1 text-sm text-stone-600">{tl(fix, lang)}</p>}
          <Button className="mt-3 w-full" onClick={onDone}>
            {t('continue', lang)}
          </Button>
        </div>
      )}
    </div>
  );
}
