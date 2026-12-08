import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Chapter, Chip, L, LadderStep, Para, Question, ReviewMap, TriggerKind } from '../types';
import { db, getBestHelp, getMeta, getModel, getReviewMap, logEvent, progressKey, setMeta, today, type ModelRow, type Profile, type ProgressRow } from '../db';
import type { BestHelp } from '../aggregate';
import { ActiveTimer, wordCount } from '../engine/tracker';
import { THRESHOLD, score, toVector, update, type VisitFeatures } from '../engine/model';
import { classifySelection } from '../engine/dictionary';
import { queueProgress } from '../sync';
import { t, tl } from '../i18n';
import { useLive, useSpeech, canSpeak } from '../hooks';
import { Sheet, Button, Badge } from './ui';
import { WhyPanel, type TriggerInfo } from './WhyPanel';
import { useMistakes } from './Mistake';
import { LookupSheet, SelectionBar } from './WordSelector';

type Mode = 'read' | 'pause' | 'words' | 'qc' | 'ladder' | 'brave' | 'done' | 'why' | 'lookup';

/** demo: fixed 6 s per part for presenting. book: the child reads the printed textbook; the phone shows only cues. */
export type Settings = { demo: boolean; book: boolean };

const DEMO_EXPECTED_MS = 6_000;
/** Extra time a maths step needs on top of its words: reading and following the working. Preset, not measured. */
const MATH_STEP_MS = 8_000;

export function Reader({ profile, chapter, settings, onMistakes }: { profile: Profile; chapter: Chapter; settings: Settings; onMistakes?: () => void }) {
  const lang = profile.lang;
  const [idx, setIdx] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>('read');
  const [whyReturn, setWhyReturn] = useState<Mode>('pause');
  const [tick, setTick] = useState(0);
  const [trigger, setTrigger] = useState<TriggerInfo | null>(null);
  const [lookupQuery, setLookupQuery] = useState<string | null>(null);
  const [model, setModel] = useState<ModelRow | null>(null);
  const [showText, setShowText] = useState(false);
  const review = useLive(() => getReviewMap(chapter.id), [chapter.id], {} as ReviewMap);
  const best = useLive(() => getBestHelp(chapter.id, profile.classCode), [chapter.id, profile.classCode], {} as BestHelp);
  const progress = useLive(
    () => db.progress.where('profileId').equals(profile.id).filter((r) => r.chapterId === chapter.id).toArray(),
    [profile.id, chapter.id],
    [] as ProgressRow[],
  );
  const posKey = `pos:${profile.id}:${chapter.id}`;
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const textRef = useRef<HTMLParagraphElement | null>(null);
  const selectionRefs = useMemo(() => [titleRef, textRef], []);
  const speech = useSpeech();
  const mistakes = useMistakes(profile, chapter);

  const timer = useRef<ActiveTimer>(null as unknown as ActiveTimer);
  if (!timer.current) timer.current = new ActiveTimer(() => setTick((n) => n + 1));
  const sessionVisits = useRef(new Map<string, number>());
  const lastPromptIdx = useRef(-99);
  const triggeredThisVisit = useRef(false);
  const recent = useRef(new Map<number, { wrong: number; hints: number }>());

  const para: Para | undefined = idx !== null ? chapter.paras[idx] : undefined;
  const cooldown = settings.demo ? 1 : 3;
  // Book mode applies to reading parts only; maths steps need their working on screen.
  const bookMode = settings.book && !!para && !para.work && !showText;

  // ---- load position + model
  useEffect(() => {
    void (async () => {
      setModel(await getModel(profile.id));
      const pos = await getMeta<number>(posKey, 0);
      setIdx(Math.min(pos, chapter.paras.length - 1));
    })();
    return () => timer.current.pause();
  }, [profile.id, chapter]);

  const expectedMs = useCallback(
    (p: Para) => (settings.demo ? DEMO_EXPECTED_MS : (wordCount(p.text[lang]) / profile.wpm) * 60_000 + (p.work ? MATH_STEP_MS : 0)),
    [settings.demo, lang, profile.wpm],
  );

  const features = (dwellRatio: number, skim: boolean): VisitFeatures => {
    let recentWrong = 0;
    let recentHints = 0;
    for (let i = (idx ?? 0) - 2; i <= (idx ?? 0); i++) {
      const r = recent.current.get(i);
      if (r) {
        recentWrong += r.wrong;
        recentHints += r.hints;
      }
    }
    return { dwellRatio, rereads: (sessionVisits.current.get(para!.id) ?? 1) - 1, skim, recentWrong, recentHints };
  };

  const bumpRecent = (key: 'wrong' | 'hints') => {
    const r = recent.current.get(idx!) ?? { wrong: 0, hints: 0 };
    r[key]++;
    recent.current.set(idx!, r);
  };

  // ---- persistence helpers
  const patchProgress = async (p: Para, patch: (cur: ProgressRow) => Partial<ProgressRow>) => {
    const key = progressKey(profile.id, chapter.id, p.id);
    const day = today();
    const existing = await db.progress.get(key);
    const base: ProgressRow =
      existing && existing.day === day
        ? existing
        : {
            key,
            profileId: profile.id,
            chapterId: chapter.id,
            paraId: p.id,
            day,
            visits: 0,
            activeMs: 0,
            triggered: false,
            triggerKind: null,
            chip: null,
            qcCorrect: null,
            mis: null,
            resolvedBy: null,
            done: existing?.done ?? false,
            updatedAt: 0,
          };
    const next = { ...base, ...patch(base), updatedAt: Date.now() };
    await db.progress.put(next);
    await queueProgress(next, profile);
  };

  const label = async (x: number[], y: number, source: string) => {
    const m = model ?? (await getModel(profile.id));
    const next: ModelRow = {
      ...m,
      weights: update(m.weights, x, y),
      nUpdates: m.nUpdates + 1,
      lastLabels: [...m.lastLabels.slice(-9), { t: Date.now(), y, source }],
    };
    await db.models.put(next);
    setModel(next);
  };

  // ---- entering a paragraph
  useEffect(() => {
    if (!para) return;
    const tm = timer.current;
    tm.pause();
    tm.reset();
    sessionVisits.current.set(para.id, (sessionVisits.current.get(para.id) ?? 0) + 1);
    triggeredThisVisit.current = false;
    setTrigger(null);
    setLookupQuery(null);
    setMode('read');
    speech.stop();
    window.scrollTo(0, 0);
    setShowText(false);
    void logEvent({ profileId: profile.id, type: 'para_enter', paraId: para.id, data: settings.book ? { book: true } : undefined });
    void patchProgress(para, (c) => ({ visits: c.visits + 1 }));
    void setMeta(posKey, idx);
    tm.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  // ---- live struggle check, once a second while reading
  useEffect(() => {
    if (mode !== 'read' || !para || !model || triggeredThisVisit.current) return;
    if ((idx ?? 0) - lastPromptIdx.current < cooldown) return;
    const dwellRatio = timer.current.activeMs / expectedMs(para);
    if (dwellRatio < 1.5) return;
    const f = features(dwellRatio, false);
    const x = toVector(f);
    const p = score(model.weights, x);
    if (p > THRESHOLD) fire('slow', x, p, f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const fire = (kind: TriggerKind, x: number[], p: number, f: VisitFeatures) => {
    const tm = timer.current;
    tm.pause();
    triggeredThisVisit.current = true;
    lastPromptIdx.current = idx!;
    setTrigger({ kind, x, p, features: f, activeMs: tm.activeMs, ignoredMs: tm.ignoredMs });
    void logEvent({ profileId: profile.id, type: 'trigger', paraId: para!.id, data: { kind, p } });
    void patchProgress(para!, () => ({ triggered: true, triggerKind: kind }));
    setMode(kind === 'skim' ? 'qc' : 'pause');
  };

  const resume = () => {
    setMode('read');
    timer.current.start();
  };

  // ---- buttons
  const onStuck = () => {
    if (!para || !model) return;
    bumpRecent('hints');
    void logEvent({ profileId: profile.id, type: 'hint_open', paraId: para.id });
    if (triggeredThisVisit.current) {
      timer.current.pause();
      setTrigger((tr) => (tr ? { ...tr, kind: 'help' } : tr));
      setMode('pause');
      return;
    }
    const f = features(timer.current.activeMs / expectedMs(para), false);
    const x = toVector(f);
    // The child needed help and the model didn't fire: teach it that this pattern meant "stuck".
    void label(x, 1, 'asked-for-help');
    fire('help', x, score(model.weights, x), f);
  };

  const onChip = (chip: Chip) => {
    if (!trigger || !para) return;
    void logEvent({ profileId: profile.id, type: 'chip', paraId: para.id, data: { chip } });
    void patchProgress(para, () => ({ chip }));
    if (trigger.kind !== 'help') void label(trigger.x, chip === 'busy' ? 0 : 1, `chip-${chip}`);
    if (chip === 'busy') resume();
    else if (chip === 'word') setMode('words');
    else setMode('qc');
  };

  const finishPara = async () => {
    if (!para) return;
    const tm = timer.current;
    tm.pause();
    const dwellRatio = tm.activeMs / expectedMs(para);
    // Personal baseline: learn from ordinary visits only (not flagged, not extreme), never in demo mode.
    // Maths steps are skipped: following working is not reading speed.
    // Book reading is skipped too: the textbook's paragraphs are not the same length as ours.
    if (!settings.demo && !settings.book && !para.work && !triggeredThisVisit.current && dwellRatio > 0.4 && dwellRatio < 2.5 && tm.activeMs > 3000) {
      const observed = wordCount(para.text[lang]) / (tm.activeMs / 60_000);
      const wpm = Math.round(0.8 * profile.wpm + 0.2 * Math.min(250, Math.max(30, observed)));
      await db.profiles.update(profile.id, { wpm, wpmN: profile.wpmN + 1 });
    }
    await patchProgress(para, (c) => ({ activeMs: c.activeMs + tm.activeMs, done: true }));
    void logEvent({ profileId: profile.id, type: 'para_exit', paraId: para.id, data: { activeMs: tm.activeMs, ignoredMs: tm.ignoredMs } });
    if (idx! + 1 < chapter.paras.length) setIdx(idx! + 1);
    else {
      setMode('done');
      void setMeta(posKey, 0);
    }
  };

  const onNext = () => {
    if (!para || !model) return;
    const tm = timer.current;
    const dwellRatio = tm.activeMs / expectedMs(para);
    const wasDone = progress.find((p) => p.paraId === para.id)?.done;
    const f = features(dwellRatio, dwellRatio < 0.3 && !wasDone);
    if (f.skim && !triggeredThisVisit.current && idx! - lastPromptIdx.current >= cooldown) {
      const x = toVector(f);
      const p = score(model.weights, x);
      if (p > THRESHOLD) return fire('skim', x, p, f);
    }
    void finishPara();
  };

  const onBack = async () => {
    if (!para || idx === 0) return;
    const tm = timer.current;
    tm.pause();
    await patchProgress(para, (c) => ({ activeMs: c.activeMs + tm.activeMs }));
    setIdx(idx! - 1);
  };

  const onQcResult = (correct: boolean, mis: string | null) => {
    if (!para) return;
    if (!correct) bumpRecent('wrong');
    void patchProgress(para, () => ({ qcCorrect: correct, mis, ...(correct ? { resolvedBy: 'qc' as const } : {}) }));
    if (trigger) {
      // Weak positive when they were checked and got it right; strong positive when they got it wrong.
      const y = correct ? (trigger.kind === 'skim' ? 0 : 0.3) : 1;
      if (trigger.kind !== 'help') void label(trigger.x, y, correct ? 'qc-right' : 'qc-wrong');
    }
    if (correct) {
      if (trigger?.kind === 'skim') void finishPara();
      else setMode('brave');
    } else setMode('ladder');
  };

  const onResolved = (step: LadderStep) => {
    if (!para) return;
    void logEvent({ profileId: profile.id, type: 'ladder_resolved', paraId: para.id, data: { step } });
    void patchProgress(para, () => ({ resolvedBy: step }));
    setMode('brave');
  };

  // ---- render
  if (idx === null || !para) return <div className="p-6 text-center text-stone-500">…</div>;

  if (mode === 'done') {
    const brave = progress.filter((p) => p.triggered && p.resolvedBy).length;
    return (
      <div className="mx-auto max-w-xl p-6 text-center">
        <div className="mt-10 text-5xl">🌳</div>
        <h2 className="mt-4 text-2xl font-bold">{t('chapterDone', lang)}</h2>
        <p className="mt-6 text-lg">
          {t('braveCount', lang)}: <b>{brave}</b>
        </p>
        {mistakes.items.length > 0 && onMistakes && (
          <Button className="mt-8 w-full" variant="soft" onClick={onMistakes}>
            {t('spotTitle', lang)}
          </Button>
        )}
        <Button className="mt-3 w-full" variant={mistakes.items.length ? 'ghost' : 'primary'} onClick={() => setIdx(0)}>
          {t('readAgainChapter', lang)}
        </Button>
      </div>
    );
  }

  const isApproved = (kind: string) => review[`${para.id}:${kind}`]?.status === 'approved';
  const isRejected = (kind: string) => review[`${para.id}:${kind}`]?.status === 'rejected';
  const body = (kind: 'hint' | 'simple' | 'example') => review[`${para.id}:${kind}`]?.body ?? para[kind];
  const qcs = isRejected('qc') ? [] : para.qc;
  const text = tl(para.text, lang);

  return (
    <div className="mx-auto max-w-xl px-4 pb-32">
      <div className="flex items-center gap-1.5 py-3" aria-label={`${t('para', lang)} ${para.n} ${t('of', lang)} ${chapter.paras.length}`}>
        {chapter.paras.map((p, i) => {
          const pr = progress.find((x) => x.paraId === p.id);
          return (
            <span
              key={p.id}
              className={`h-1.5 flex-1 rounded-full ${i === idx ? 'bg-leaf-700' : pr?.done ? 'bg-leaf-300' : 'bg-stone-300'}`}
            />
          );
        })}
      </div>
      <p className="text-sm font-medium text-stone-500">
        {t('para', lang)} {para.n} {t('of', lang)} {chapter.paras.length}
        {settings.demo && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">demo timing</span>}
        {settings.book && !para.work && <span className="ml-2 rounded bg-sky-100 px-1.5 py-0.5 text-sky-800">📗 {t('bookMode', lang)}</span>}
      </p>
      <h2 ref={titleRef} className="mt-1 select-text text-2xl font-bold leading-snug text-stone-900">
        {tl(para.title, lang)}
      </h2>

      <div className="mt-3 flex gap-2">
        {canSpeak && !bookMode && (
          <button
            className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-sm"
            onClick={() => (speech.speaking ? speech.stop() : speech.speak(text, lang))}
          >
            {speech.speaking ? '⏹ ' + t('stop', lang) : '🔊 ' + t('listen', lang)}
          </button>
        )}
        <button
          className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-sm"
          onClick={() => {
            timer.current.pause();
            setMode('words');
          }}
        >
          📖 {t('words', lang)}
        </button>
      </div>

      {para.problem && para.work && <Working problem={para.problem} work={para.work} lang={lang} />}

      {bookMode ? (
        <div className="mt-5 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4">
          <p className="text-lg font-bold text-sky-900">📗 {t('bookRead', lang)}</p>
          {para.words.length > 0 && (
            <>
              <p className="mt-3 text-sm font-semibold text-sky-900">{t('bookLook', lang)}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {para.words.map((w) => (
                  <span key={w.term} className="rounded-full bg-white px-3 py-1 text-sm ring-1 ring-sky-200">
                    {w.term} · {w.termHi}
                  </span>
                ))}
              </div>
            </>
          )}
          <p className="mt-3 text-stone-700">{t('bookThen', lang)}</p>
          <button className="mt-3 text-sm text-sky-800 underline" onClick={() => setShowText(true)}>
            {t('bookShow', lang)}
          </button>
        </div>
      ) : (
        <>
          <p className="mt-2 text-xs text-stone-500">{t('selectTip', lang)}</p>
          <p ref={textRef} className="reading mt-3 select-text text-stone-900">
            {text}
          </p>
        </>
      )}
      {speech.error && <p className="mt-1.5 text-xs text-amber-800">{t('ttsUnavailable', lang)}</p>}

      <SelectionBar
        containerRefs={selectionRefs}
        para={para}
        chapter={chapter}
        lang={lang}
        enabled={mode === 'read'}
        onExplain={(query) => {
          timer.current.pause();
          speech.stop();
          setLookupQuery(query);
          setMode('lookup');
          void logEvent({
            profileId: profile.id,
            type: 'word_lookup',
            paraId: para.id,
            data: { query, kind: classifySelection(query) },
          });
        }}
      />

      {mistakes.fresh.length > 0 && onMistakes && (
        <button className="mt-4 w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-left font-semibold text-amber-900" onClick={onMistakes}>
          🕵️ {t('spotReady', lang)} →
        </button>
      )}

      {/* bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button variant="ghost" onClick={onBack} disabled={idx === 0} className="flex-1">
            ← {t('back', lang)}
          </Button>
          <Button variant="soft" onClick={onStuck} className="flex-1">
            🙋 {t('stuck', lang)}
          </Button>
          <Button onClick={onNext} className="flex-1">
            {settings.book && !para.work ? t('doneRead', lang) : idx + 1 < chapter.paras.length ? t('next', lang) + ' →' : t('finish', lang) + ' ✓'}
          </Button>
        </div>
      </nav>

      {mode === 'pause' && trigger && (
        <Sheet>
          <h3 className="text-xl font-bold">{trigger.kind === 'help' ? t('helpTitle', lang) : t('pauseTitle', lang)}</h3>
          <p className="mt-1 text-stone-600">{trigger.kind === 'help' ? t('helpBody', lang) : t('pauseBody', lang)}</p>
          <div className="mt-4 grid gap-2">
            {trigger.kind !== 'help' && (
              <Button variant="ghost" onClick={() => onChip('busy')}>
                {t('chipBusy', lang)}
              </Button>
            )}
            <Button variant="soft" onClick={() => onChip('word')}>
              {t('chipWord', lang)}
            </Button>
            <Button variant="soft" onClick={() => onChip('idea')}>
              {t(para.work ? 'chipStep' : 'chipIdea', lang)}
            </Button>
          </div>
          {trigger.kind !== 'help' && (
            <button
              className="mt-4 text-sm text-leaf-800 underline"
              onClick={() => {
                setWhyReturn('pause');
                setMode('why');
              }}
            >
              {t('whyPause', lang)}
            </button>
          )}
        </Sheet>
      )}

      {mode === 'why' && model && (
        <WhyPanel lang={lang} trigger={trigger} model={model} profile={profile} demo={settings.demo} book={settings.book && !para.work} onClose={() => setMode(whyReturn)} />
      )}

      {mode === 'words' && (
        <Sheet>
          <h3 className="text-xl font-bold">{t('wordsTitle', lang)}</h3>
          <ul className="mt-3 divide-y divide-stone-200">
            {para.words.map((w) => (
              <li key={w.term} className="py-3">
                <div className="text-lg font-semibold">
                  {w.term} · <span className="text-leaf-800">{w.termHi}</span>
                  {canSpeak && (
                    <button
                      className="ml-2 text-base"
                      aria-label={t('listen', lang)}
                      onClick={() => speech.speak(lang === 'hi' ? `${w.termHi}. ${w.meaning.hi}` : `${w.term}. ${w.meaning.en}`, lang)}
                    >
                      🔊
                    </button>
                  )}
                </div>
                <div className="text-stone-700">{w.meaning.en}</div>
                <div className="text-stone-700">{w.meaning.hi}</div>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid gap-2">
            <Button onClick={resume}>{t('gotIt', lang)}</Button>
            <Button variant="ghost" onClick={() => setMode(qcs.length ? 'qc' : 'ladder')}>
              {t('stillConfused', lang)}
            </Button>
          </div>
        </Sheet>
      )}

      {mode === 'lookup' && lookupQuery && (
        <LookupSheet
          query={lookupQuery}
          para={para}
          chapter={chapter}
          lang={lang}
          onSelectQuery={(nextQuery) => {
            setLookupQuery(nextQuery);
            void logEvent({
              profileId: profile.id,
              type: 'word_lookup',
              paraId: para.id,
              data: { query: nextQuery, kind: classifySelection(nextQuery) },
            });
          }}
          onClose={() => {
            setLookupQuery(null);
            resume();
          }}
          onStillConfused={() => {
            setLookupQuery(null);
            bumpRecent('hints');
            void patchProgress(para, () => ({ chip: 'word' }));
            setMode(qcs.length ? 'qc' : 'ladder');
          }}
        />
      )}

      {mode === 'qc' &&
        (qcs.length ? (
          <Sheet>
            <QuickCheck
              key={`${para.id}-${trigger?.kind}`}
              questions={trigger?.kind === 'skim' ? qcs.slice(0, 1) : qcs}
              title={trigger?.kind === 'skim' ? t('qcSkimTitle', lang) : t('qcTitle', lang)}
              lang={lang}
              chapter={chapter}
              approved={isApproved('qc')}
              onResult={onQcResult}
              onSkip={trigger?.kind === 'skim' ? () => void finishPara() : undefined}
            />
          </Sheet>
        ) : (
          <AutoAdvance to={() => setMode('ladder')} />
        ))}

      {mode === 'ladder' && (
        <Sheet>
          <Ladder
            key={para.id}
            para={para}
            lang={lang}
            chapter={chapter}
            body={body}
            isApproved={isApproved}
            isRejected={isRejected}
            best={best[para.id]?.step}
            onResolved={onResolved}
            onExhausted={resume}
          />
        </Sheet>
      )}

      {mode === 'brave' && (
        <Sheet>
          <div className="text-center">
            <div className="text-5xl">🌱</div>
            <h3 className="mt-2 text-2xl font-bold">{t('braveTitle', lang)}</h3>
            <p className="mt-2 text-lg text-stone-700">{t('braveBody', lang)}</p>
            <Button className="mt-5 w-full" onClick={resume}>
              {t('continue', lang)}
            </Button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function AutoAdvance({ to }: { to: () => void }) {
  useEffect(() => to(), [to]);
  return null;
}

function QuickCheck({
  questions,
  title,
  lang,
  chapter,
  approved,
  onResult,
  onSkip,
}: {
  questions: Question[];
  title: string;
  lang: Profile['lang'];
  chapter: Chapter;
  approved: boolean;
  onResult: (correct: boolean, mis: string | null) => void;
  onSkip?: () => void;
}) {
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [firstMis, setFirstMis] = useState<string | null>(null);
  const [anyWrong, setAnyWrong] = useState(false);
  const q = questions[qi];
  const chosen = picked !== null ? q.options[picked] : null;

  const advance = () => {
    if (qi + 1 < questions.length) {
      setQi(qi + 1);
      setPicked(null);
    } else onResult(!anyWrong, firstMis);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h3 className="text-lg font-bold">{title}</h3>
        <Badge approved={approved} lang={lang} />
      </div>
      <p className="mt-3 text-lg">{tl(q.q, lang)}</p>
      <div className="mt-3 grid gap-2">
        {q.options.map((o, i) => {
          const state = picked === null ? '' : o.correct ? 'border-leaf-600 bg-leaf-50' : i === picked ? 'border-amber-500 bg-amber-50' : 'opacity-60';
          return (
            <button
              key={i}
              disabled={picked !== null}
              className={`min-h-12 rounded-xl border-2 border-stone-200 bg-white px-4 py-3 text-left text-base ${state}`}
              onClick={() => {
                setPicked(i);
                if (!o.correct) {
                  setAnyWrong(true);
                  if (!firstMis && o.mis) setFirstMis(o.mis);
                }
              }}
            >
              {tl(o.t, lang)}
            </button>
          );
        })}
      </div>
      {chosen && (
        <div className={`mt-3 rounded-xl p-3 ${chosen.correct ? 'bg-leaf-50' : 'bg-amber-50'}`}>
          <p className="font-semibold">{chosen.correct ? t('correct', lang) : t('notQuite', lang)}</p>
          <p className="mt-1 text-stone-700">
            {!chosen.correct && chosen.mis && chapter.misconceptions[chosen.mis]
              ? tl(chapter.misconceptions[chosen.mis].fix, lang)
              : tl(q.explain, lang)}
          </p>
          <Button className="mt-3 w-full" onClick={advance}>
            {qi + 1 < questions.length ? t('next', lang) + ' →' : anyWrong ? t('letsHelp', lang) : t('continue', lang)}
          </Button>
        </div>
      )}
      {onSkip && picked === null && (
        <button className="mt-3 text-sm text-stone-500 underline" onClick={onSkip}>
          {t('notNow', lang)}
        </button>
      )}
    </div>
  );
}

const STEP_LABEL = { hint: 'stepHint', simple: 'stepSimple', example: 'stepExample', practice: 'stepPractice' } as const;

function Ladder({
  para,
  lang,
  chapter,
  body,
  isApproved,
  isRejected,
  best,
  onResolved,
  onExhausted,
}: {
  para: Para;
  lang: Profile['lang'];
  chapter: Chapter;
  body: (k: 'hint' | 'simple' | 'example') => { en: string; hi: string };
  isApproved: (k: string) => boolean;
  isRejected: (k: string) => boolean;
  /** The step that most often helped this class on this part: offered first. */
  best?: LadderStep;
  onResolved: (s: LadderStep) => void;
  onExhausted: () => void;
}) {
  const allowed = (['hint', 'simple', 'example', 'practice'] as LadderStep[]).filter((s) => !isRejected(s));
  const steps = best && allowed.includes(best) ? [best, ...allowed.filter((s) => s !== best)] : allowed;
  const [si, setSi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const speech = useSpeech();
  const step = steps[si];

  if (!step)
    return (
      <div>
        <p className="text-lg">{t('notAlone', lang)}</p>
        <Button className="mt-4 w-full" onClick={onExhausted}>
          {t('readAgain', lang)}
        </Button>
      </div>
    );

  const more = si + 1 < steps.length;
  const chosen = picked !== null ? para.practice.options[picked] : null;

  return (
    <div>
      <p className="text-sm text-leaf-800">{t('notAlone', lang)}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h3 className="text-lg font-bold">{t(STEP_LABEL[step], lang)}</h3>
        <Badge approved={isApproved(step)} lang={lang} />
      </div>
      {step === best && <p className="mt-1 text-xs font-semibold text-amber-800">⭐ {t('helpedMost', lang)}</p>}

      {step !== 'practice' ? (
        <>
          <p className="mt-3 text-lg leading-relaxed">{tl(body(step), lang)}</p>
          {canSpeak && (
            <button className="mt-2 text-sm text-stone-600" onClick={() => speech.speak(tl(body(step), lang), lang)}>
              🔊 {t('listen', lang)}
            </button>
          )}
          <div className="mt-4 grid gap-2">
            <Button onClick={() => onResolved(step)}>{t('getItNow', lang)}</Button>
            <Button variant="ghost" onClick={() => (more ? setSi(si + 1) : onExhausted())}>
              {more ? t('anotherWay', lang) : t('readAgain', lang)}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-lg">{tl(para.practice.q, lang)}</p>
          <div className="mt-3 grid gap-2">
            {para.practice.options.map((o, i) => (
              <button
                key={i}
                disabled={picked !== null}
                className={`min-h-12 rounded-xl border-2 border-stone-200 bg-white px-4 py-3 text-left ${
                  picked === null ? '' : o.correct ? 'border-leaf-600 bg-leaf-50' : i === picked ? 'border-amber-500 bg-amber-50' : 'opacity-60'
                }`}
                onClick={() => setPicked(i)}
              >
                {tl(o.t, lang)}
              </button>
            ))}
          </div>
          {chosen && (
            <div className={`mt-3 rounded-xl p-3 ${chosen.correct ? 'bg-leaf-50' : 'bg-amber-50'}`}>
              <p className="font-semibold">{chosen.correct ? t('correct', lang) : t('notQuite', lang)}</p>
              <p className="mt-1 text-stone-700">
                {!chosen.correct && chosen.mis && chapter.misconceptions[chosen.mis]
                  ? tl(chapter.misconceptions[chosen.mis].fix, lang)
                  : tl(para.practice.explain, lang)}
              </p>
              <Button className="mt-3 w-full" onClick={() => (chosen.correct ? onResolved('practice') : onExhausted())}>
                {chosen.correct ? t('continue', lang) : t('readAgain', lang)}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** A worked example: the problem, then the working so far. Earlier lines fade; the current step stands out. */
function Working({ problem, work, lang }: { problem: L; work: (string | L)[]; lang: Profile['lang'] }) {
  return (
    <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-4">
      <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{t('problem', lang)}</p>
      <p className="mt-0.5 text-[1.05rem] font-medium text-stone-900">{tl(problem, lang)}</p>
      <div className="mt-3 space-y-1.5 border-t border-dashed border-stone-200 pt-3">
        {work.map((line, i) => {
          const current = i === work.length - 1;
          return (
            <p
              key={i}
              className={`rounded-lg px-2 py-1 font-mono text-xl ${current ? 'bg-leaf-50 font-bold text-leaf-900 ring-1 ring-leaf-300' : 'text-stone-400'}`}
              aria-current={current ? 'step' : undefined}
            >
              {typeof line === 'string' ? line : tl(line, lang)}
            </p>
          );
        })}
      </div>
    </div>
  );
}
