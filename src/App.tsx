import { lazy, Suspense, useEffect, useState } from 'react';
import { chapterList, chapters, DEFAULT_CHAPTER } from '../content/index';
import { db, DEFAULT_WPM, forgetProfile, getModel, pruneEvents, type ModelRow, type Profile } from './db';
import type { Chapter, Lang } from './types';
import { useLive, useOnline } from './hooks';
import { startSync, flush } from './sync';
import { t, tl } from './i18n';
import { Reader, type Settings } from './components/Reader';
import { Button, Card, Sheet } from './components/ui';
import { WhyPanel } from './components/WhyPanel';
import { MistakeHunt } from './components/Mistake';
import { ProgressQr } from './components/ProgressQr';

const Teacher = lazy(() => import('./teacher/Teacher'));

const ACTIVE_KEY = 'samjho.activeProfile';
const DEMO_KEY = 'samjho.demo';
const BOOK_KEY = 'samjho.book';
const CHAPTER_KEY = 'samjho.chapter';
const SCALE_KEY = 'samjho.textScale';
const SCALES = [1, 1.15, 1.3];

/** Text size: scales the root font, so every rem-based size in the app grows with it. */
const applyScale = (s: number) => {
  document.documentElement.style.fontSize = `${s * 100}%`;
};

function initialChapter(): string {
  const params = new URLSearchParams(location.search);
  const fromLink = params.get('chapter');
  if (fromLink) {
    // Use the link's chapter once, then drop it from the address so a later reload keeps the child's own choice.
    params.delete('chapter');
    const q = params.toString();
    history.replaceState(null, '', `${location.pathname}${q ? `?${q}` : ''}${location.hash}`);
    if (chapters[fromLink]) {
      localStorage.setItem(CHAPTER_KEY, fromLink);
      return fromLink;
    }
  }
  const saved = localStorage.getItem(CHAPTER_KEY);
  return saved && chapters[saved] ? saved : DEFAULT_CHAPTER;
}

export const uuid = () =>
  globalThis.crypto?.randomUUID?.() ??
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}

export default function App() {
  const hash = useHash();
  if (hash.startsWith('#/teacher'))
    return (
      <Suspense fallback={<div className="p-6">Loading…</div>}>
        <Teacher chapters={chapterList} />
      </Suspense>
    );
  return <StudentApp />;
}

function StudentApp() {
  const [activeId, setActiveId] = useState<string | null>(() => localStorage.getItem(ACTIVE_KEY));
  const profiles = useLive(() => db.profiles.toArray(), [], null as Profile[] | null);
  const [settings, setSettings] = useState<Settings>(() => ({ demo: localStorage.getItem(DEMO_KEY) === '1', book: localStorage.getItem(BOOK_KEY) === '1' }));
  const [panel, setPanel] = useState<null | 'menu' | 'privacy' | 'model' | 'add' | 'chapters' | 'mistakes' | 'qr'>(null);
  const [chapterId, setChapterId] = useState(initialChapter);
  const [scale, setScale] = useState(() => Number(localStorage.getItem(SCALE_KEY)) || 1);
  const chapter = chapters[chapterId];

  useEffect(() => {
    startSync(chapterList.map((c) => c.id));
    void pruneEvents();
  }, []);
  useEffect(() => {
    applyScale(scale);
    return () => applyScale(1); // the teacher view keeps the normal size
  }, [scale]);

  const pickChapter = (id: string) => {
    localStorage.setItem(CHAPTER_KEY, id);
    setChapterId(id);
    setPanel(null);
  };

  if (profiles === null) return null;
  const profile = profiles.find((p) => p.id === activeId) ?? null;

  const choose = (id: string | null) => {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
    setActiveId(id);
    setPanel(null);
  };

  if (!profile || panel === 'add')
    return (
      <Onboarding
        existing={profiles}
        onPick={choose}
        onCancel={profile ? () => setPanel(null) : undefined}
      />
    );

  const lang = profile.lang;
  const setLang = (l: Lang) => db.profiles.update(profile.id, { lang: l });

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-4 py-2">
          <div className="min-w-0 flex-1">
            <div className="text-lg font-extrabold text-leaf-800">Samjho</div>
            <button className="block max-w-full truncate text-left text-xs text-stone-500 underline decoration-dotted" onClick={() => setPanel('chapters')}>
              {profile.nickname} · {tl(chapter.title, lang)} ▾
            </button>
          </div>
          <SyncBadge lang={lang} />
          <button
            className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-sm font-semibold"
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            aria-label="Switch language"
          >
            {lang === 'en' ? 'हिंदी' : 'English'}
          </button>
          <button className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-sm" onClick={() => setPanel('menu')} aria-label={t('menu', lang)}>
            ☰
          </button>
        </div>
        <OfflineBanner lang={lang} />
      </header>

      <Reader key={`${profile.id}:${chapter.id}`} profile={profile} chapter={chapter} settings={settings} onMistakes={() => setPanel('mistakes')} />

      {panel === 'menu' && (
        <Sheet>
          <h3 className="text-lg font-bold">{t('switchReader', lang)}</h3>
          <div className="mt-2 grid gap-2">
            {profiles.map((p) => (
              <Button key={p.id} variant={p.id === profile.id ? 'soft' : 'ghost'} onClick={() => choose(p.id)}>
                {p.id === profile.id ? '● ' : ''}
                {p.nickname}
              </Button>
            ))}
            <Button variant="ghost" onClick={() => setPanel('add')}>
              + {t('addReader', lang)}
            </Button>
          </div>
          <hr className="my-4 border-stone-200" />
          <div className="grid gap-2">
            <Button variant="ghost" onClick={() => setPanel('chapters')}>
              📚 {t('changeChapter', lang)}
            </Button>
            <Button variant="ghost" onClick={() => setPanel('qr')}>
              📱 {t('qrTitle', lang)}
            </Button>
            {chapter.mistakes?.length ? (
              <Button variant="ghost" onClick={() => setPanel('mistakes')}>
                {t('spotTitle', lang)}
              </Button>
            ) : null}
            <div className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-stone-300 bg-white px-4">
              <span>{t('textSize', lang)}</span>
              <div className="flex gap-1">
                {SCALES.map((s2, i) => (
                  <button
                    key={s2}
                    aria-label={`${t('textSize', lang)} ${i + 1}`}
                    aria-pressed={scale === s2}
                    className={`h-10 w-10 rounded-lg font-bold ${scale === s2 ? 'bg-leaf-700 text-white' : 'bg-stone-100 text-stone-700'}`}
                    style={{ fontSize: `${0.85 + i * 0.2}rem` }}
                    onClick={() => {
                      localStorage.setItem(SCALE_KEY, String(s2));
                      setScale(s2);
                    }}
                  >
                    A
                  </button>
                ))}
              </div>
            </div>
            <Button variant="ghost" onClick={() => setPanel('model')}>
              🧠 {t('myModel', lang)}
            </Button>
            <Button variant="ghost" onClick={() => setPanel('privacy')}>
              🔒 {t('privacy', lang)}
            </Button>
            <label className="flex min-h-12 items-center justify-between rounded-xl border border-stone-300 bg-white px-4">
              <span>
                Demo timing <span className="text-xs text-stone-500">(pauses after ~20 s; for presenting)</span>
              </span>
              <input
                type="checkbox"
                className="h-5 w-5 accent-leaf-700"
                checked={settings.demo}
                onChange={(e) => {
                  localStorage.setItem(DEMO_KEY, e.target.checked ? '1' : '0');
                  setSettings((s) => ({ ...s, demo: e.target.checked }));
                }}
              />
            </label>
            <label className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2">
              <span>
                📗 {t('bookMode', lang)} <span className="block text-xs text-stone-500">{t('bookModeNote', lang)}</span>
              </span>
              <input
                type="checkbox"
                aria-label={t('bookMode', lang)}
                className="h-5 w-5 accent-leaf-700"
                checked={settings.book}
                onChange={(e) => {
                  localStorage.setItem(BOOK_KEY, e.target.checked ? '1' : '0');
                  setSettings((s) => ({ ...s, book: e.target.checked }));
                }}
              />
            </label>
            <a className="text-center text-sm text-stone-500 underline" href="#/teacher">
              Teacher view
            </a>
            <Button variant="ghost" onClick={() => setPanel(null)}>
              {t('close', lang)}
            </Button>
          </div>
        </Sheet>
      )}

      {panel === 'qr' && <ProgressQr profile={profile} onClose={() => setPanel(null)} />}
      {panel === 'mistakes' && <MistakeHunt profile={profile} chapter={chapter} onClose={() => setPanel(null)} />}
      {panel === 'chapters' && <ChapterPicker profile={profile} current={chapter.id} onPick={pickChapter} onClose={() => setPanel(null)} />}
      {panel === 'model' && <ModelView profile={profile} demo={settings.demo} onClose={() => setPanel(null)} />}
      {panel === 'privacy' && <Privacy profile={profile} onClose={() => setPanel(null)} onForgotten={() => choose(null)} />}
    </div>
  );
}

function ChapterPicker({ profile, current, onPick, onClose }: { profile: Profile; current: string; onPick: (id: string) => void; onClose: () => void }) {
  const lang = profile.lang;
  const done = useLive(
    async () => {
      const rows = await db.progress.where('profileId').equals(profile.id).toArray();
      const out: Record<string, number> = {};
      for (const r of rows) if (r.done) out[r.chapterId] = (out[r.chapterId] ?? 0) + 1;
      return out;
    },
    [profile.id],
    {} as Record<string, number>,
  );
  return (
    <Sheet>
      <h3 className="text-xl font-bold">📚 {t('chapters', lang)}</h3>
      <div className="mt-3 grid gap-2">
        {chapterList.map((c: Chapter) => (
          <button
            key={c.id}
            onClick={() => onPick(c.id)}
            className={`rounded-xl border-2 p-4 text-left ${c.id === current ? 'border-leaf-600 bg-leaf-50' : 'border-stone-200 bg-white'}`}
          >
            <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
              {c.subject === 'Maths' ? '➗ ' : '🌿 '}
              {c.subject} · Grade {c.grade}
            </p>
            <p className="mt-0.5 text-lg font-bold">{tl(c.title, lang)}</p>
            <p className="text-sm text-stone-600">
              {done[c.id] ?? 0}/{c.paras.length} {t('done', lang)}
            </p>
          </button>
        ))}
      </div>
      <Button className="mt-4 w-full" variant="ghost" onClick={onClose}>
        {t('close', lang)}
      </Button>
    </Sheet>
  );
}

function ModelView({ profile, demo, onClose }: { profile: Profile; demo: boolean; onClose: () => void }) {
  const model = useLive(() => getModel(profile.id), [profile.id], null as ModelRow | null);
  if (!model) return null;
  return <WhyPanel lang={profile.lang} trigger={null} model={model} profile={profile} demo={demo} onClose={onClose} />;
}

function OfflineBanner({ lang }: { lang: Lang }) {
  const online = useOnline();
  if (online) return null;
  return <div className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">{t('offlineBanner', lang)}</div>;
}

function SyncBadge({ lang }: { lang: Lang }) {
  const online = useOnline();
  const waiting = useLive(() => db.outbox.count(), [], 0);
  if (!online)
    return (
      <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900">
        ⚡ {t('offline', lang)}
        {waiting > 0 && ` · ${waiting} ⟳`}
      </span>
    );
  return waiting > 0 ? (
    <button className="shrink-0 whitespace-nowrap rounded-full bg-stone-100 px-2 py-1 text-xs text-stone-700" onClick={() => void flush()}>
      ⟳ {waiting} {t('waiting', lang)}
    </button>
  ) : (
    <span className="shrink-0 whitespace-nowrap rounded-full bg-leaf-50 px-2 py-1 text-xs text-leaf-800">✓ {t('synced', lang)}</span>
  );
}

function Onboarding({ existing, onPick, onCancel }: { existing: Profile[]; onPick: (id: string) => void; onCancel?: () => void }) {
  const params = new URLSearchParams(location.search);
  const [nickname, setNickname] = useState('');
  const [classCode, setClassCode] = useState((params.get('class') ?? localStorage.getItem('samjho.lastClass') ?? 'DEMO7').toUpperCase());
  const [lang, setLang] = useState<Lang>(params.get('lang') === 'hi' ? 'hi' : 'en');
  const valid = nickname.trim().length >= 1 && /^[A-Z0-9-]{3,16}$/.test(classCode);

  const create = async () => {
    if (!valid) return;
    const p: Profile = {
      id: uuid(),
      nickname: nickname.trim().slice(0, 24),
      classCode,
      lang,
      wpm: DEFAULT_WPM,
      wpmN: 0,
      share: true,
      createdAt: Date.now(),
    };
    await db.profiles.add(p);
    localStorage.setItem('samjho.lastClass', classCode);
    onPick(p.id);
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 py-10">
      <div className="text-4xl">🌱</div>
      <h1 className="mt-2 text-3xl font-extrabold text-leaf-800">Samjho</h1>
      <p className="mt-1 text-stone-600">{t('appTagline', lang)}</p>

      {existing.length > 0 && (
        <Card className="mt-6">
          <p className="mb-2 text-sm font-semibold text-stone-600">{t('switchReader', lang)}</p>
          <div className="grid gap-2">
            {existing.map((p) => (
              <Button key={p.id} variant="ghost" onClick={() => onPick(p.id)}>
                {p.nickname}
              </Button>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-6 space-y-5">
        <div className="flex gap-2">
          {(['en', 'hi'] as Lang[]).map((l) => (
            <Button key={l} variant={lang === l ? 'primary' : 'ghost'} className="flex-1" onClick={() => setLang(l)}>
              {l === 'en' ? 'English' : 'हिंदी'}
            </Button>
          ))}
        </div>
        <label className="block">
          <span className="font-semibold">{t('yourName', lang)}</span>
          <input
            className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-lg"
            value={nickname}
            maxLength={24}
            autoComplete="off"
            onChange={(e) => setNickname(e.target.value)}
          />
          <span className="text-sm text-stone-500">{t('nicknameHint', lang)}</span>
        </label>
        <label className="block">
          <span className="font-semibold">{t('classCode', lang)}</span>
          <input
            className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-lg uppercase tracking-wider"
            value={classCode}
            maxLength={16}
            autoComplete="off"
            onChange={(e) => setClassCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
          />
        </label>
        <Button className="w-full text-lg" disabled={!valid} onClick={create}>
          {t('start', lang)} →
        </Button>
        {onCancel && (
          <Button variant="ghost" className="w-full" onClick={onCancel}>
            {t('close', lang)}
          </Button>
        )}
      </div>
      <a className="mt-10 block text-center text-sm text-stone-500 underline" href="#/teacher">
        I’m a teacher
      </a>
    </div>
  );
}

function Privacy({ profile, onClose, onForgotten }: { profile: Profile; onClose: () => void; onForgotten: () => void }) {
  const counts = useLive(
    async () => ({
      events: await db.events.where('profileId').equals(profile.id).count(),
      progress: await db.progress.where('profileId').equals(profile.id).count(),
    }),
    [profile.id],
    { events: 0, progress: 0 },
  );
  const [confirm, setConfirm] = useState(false);
  const hi = profile.lang === 'hi';

  return (
    <Sheet>
      <h3 className="text-xl font-bold">🔒 {t('privacy', profile.lang)}</h3>
      <div className="mt-3 space-y-3 text-[15px]">
        <div className="rounded-xl bg-leaf-50 p-3">
          <p className="font-semibold">{hi ? 'सिर्फ़ इस फ़ोन पर रहता है' : 'Stays only on this phone'}</p>
          <ul className="mt-1 list-disc pl-5 text-stone-700">
            <li>{hi ? `तुमने कैसे पढ़ा, उसकी बारीक जानकारी (${counts.events} बातें, 14 दिन बाद अपने-आप मिट जाती हैं)` : `Second-by-second reading details (${counts.events} events, deleted automatically after 14 days)`}</li>
            <li>{hi ? 'वह छोटा मॉडल जो तुम्हें समझना सीखता है' : 'The small model that learns how you read'}</li>
            <li>{hi ? 'तुम्हारी पढ़ने की रफ़्तार' : 'Your reading speed'}</li>
          </ul>
        </div>
        <div className="rounded-xl bg-stone-100 p-3">
          <p className="font-semibold">{hi ? 'टीचर को भेजा जाता है (अगर चालू हो)' : 'Sent to your teacher (if switched on)'}</p>
          <ul className="mt-1 list-disc pl-5 text-stone-700">
            <li>{hi ? `तुम्हारा छोटा नाम "${profile.nickname}" और कक्षा कोड ${profile.classCode}` : `Your nickname “${profile.nickname}” and class code ${profile.classCode}`}</li>
            <li>{hi ? `हर भाग का एक छोटा सार (${counts.progress} भाग): कितना समय (मोटा-मोटा), मदद ली या नहीं, क्या मदद काम आई` : `A short summary per part (${counts.progress} parts): rough time (<1, 1–3, >3 min), whether help was used, what helped`}</li>
          </ul>
          <p className="mt-2 text-sm text-stone-600">
            {hi
              ? 'तुम्हारा नाम या लिखी बातें कभी किसी AI कंपनी को नहीं भेजी जातीं। किसी वाक्य का अर्थ पूछने पर सिर्फ़ पाठ का वह वाक्य भेजा जाता है।'
              : 'Your name and anything you type are never sent to an AI company. When you ask what a sentence means, only that sentence from the lesson is sent.'}
          </p>
        </div>
        <label className="flex min-h-12 items-center justify-between rounded-xl border border-stone-300 px-4">
          <span>{hi ? 'टीचर को सार भेजो' : 'Share summaries with my teacher'}</span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-leaf-700"
            checked={profile.share}
            onChange={async (e) => {
              await db.profiles.update(profile.id, { share: e.target.checked });
              if (!e.target.checked) await db.outbox.where('profileId').equals(profile.id).delete();
            }}
          />
        </label>
        {!confirm ? (
          <Button variant="danger" className="w-full" onClick={() => setConfirm(true)}>
            {hi ? 'इस फ़ोन से मुझे भूल जाओ' : 'Forget me on this phone'}
          </Button>
        ) : (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3">
            <p>{hi ? `"${profile.nickname}" की सारी जानकारी इस फ़ोन से मिट जाएगी। पक्का?` : `This deletes everything about “${profile.nickname}” from this phone. Sure?`}</p>
            <div className="mt-2 flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setConfirm(false)}>
                {hi ? 'नहीं' : 'No'}
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={async () => {
                  await forgetProfile(profile.id);
                  onForgotten();
                }}
              >
                {hi ? 'हाँ, मिटाओ' : 'Yes, delete'}
              </Button>
            </div>
          </div>
        )}
      </div>
      <Button className="mt-4 w-full" variant="ghost" onClick={onClose}>
        {t('close', profile.lang)}
      </Button>
    </Sheet>
  );
}
