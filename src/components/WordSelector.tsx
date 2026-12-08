import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { lookupLocal, normalizeDisplaySelection } from '../engine/dictionary';
import { canSpeak, useOnline, useSpeech } from '../hooks';
import { t, tl } from '../i18n';
import { resolveSelectionLookup } from '../lookup';
import type { Chapter, Lang, LookupResult, LookupSource, Para } from '../types';
import { Button, Sheet } from './ui';

type SelectionBox = {
  text: string;
  top: number;
  left: number;
  centered: boolean;
};

const SOURCE_KEY: Record<LookupSource, 'sourceGlossary' | 'sourceDictionary' | 'sourceAi' | 'sourceWebDict' | 'sourceOfflineHelper'> = {
  glossary: 'sourceGlossary',
  dictionary: 'sourceDictionary',
  ai: 'sourceAi',
  'web-dict': 'sourceWebDict',
  'offline-helper': 'sourceOfflineHelper',
};

const HAS_WORD_CHAR = /[\p{L}\p{N}]/u;

function computeBox(rect: DOMRect): Omit<SelectionBox, 'text'> {
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  // Prefer placing below the selection so mobile OS copy bars above the text don't collide.
  const placeBelow = rect.bottom + 84 <= vh - 84;
  const top = placeBelow ? Math.min(vh - 148, rect.bottom + 10) : Math.max(66, rect.top - 58);

  if (vw < 520) {
    return { top, left: vw / 2, centered: true };
  }
  const center = rect.left + rect.width / 2;
  const left = Math.min(Math.max(center, 180), vw - 180);
  return { top, left, centered: false };
}

/** Shared text-selection observer scoped to specific DOM containers while ignoring taps inside `barRef`. */
function useContainerSelection({
  containerRefs,
  barRef,
  enabled,
  onSelect,
  onClear,
}: {
  containerRefs: RefObject<HTMLElement | null>[];
  barRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  onSelect: (text: string, rect: DOMRect) => void;
  onClear: () => void;
}) {
  const refsRef = useRef(containerRefs);
  refsRef.current = containerRefs;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onClearRef = useRef(onClear);
  onClearRef.current = onClear;

  useEffect(() => {
    if (!enabled) {
      onClearRef.current();
      return;
    }

    let timerId: number | undefined;
    let interactingWithBar = false;

    const inspectSelection = () => {
      if (interactingWithBar) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        onClearRef.current();
        return;
      }
      const range = sel.getRangeAt(0);
      const isInside = (node: Node) => refsRef.current.some((r) => r.current?.contains(node));
      if (!isInside(range.startContainer) || !isInside(range.endContainer)) {
        onClearRef.current();
        return;
      }

      const text = normalizeDisplaySelection(sel.toString());
      if (!text || !HAS_WORD_CHAR.test(text)) {
        onClearRef.current();
        return;
      }

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        onClearRef.current();
        return;
      }

      onSelectRef.current(text, rect);
    };

    const schedule = (delayMs: number) => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(inspectSelection, delayMs);
    };

    const onPointerDown = (e: Event) => {
      interactingWithBar = Boolean(e.target instanceof Node && barRef.current?.contains(e.target));
    };

    const onPointerDone = (e: Event) => {
      if (e.target instanceof Node && barRef.current?.contains(e.target)) {
        interactingWithBar = false;
        return;
      }
      interactingWithBar = false;
      schedule(25);
    };

    const onSelectionChange = () => {
      if (interactingWithBar) return;
      schedule(180);
    };

    const onScroll = () => {
      if (window.getSelection()?.isCollapsed) onClearRef.current();
      else schedule(60);
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('selectionchange', onSelectionChange);
    document.addEventListener('mouseup', onPointerDone);
    document.addEventListener('touchend', onPointerDone);
    document.addEventListener('keyup', onPointerDone);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('selectionchange', onSelectionChange);
      document.removeEventListener('mouseup', onPointerDone);
      document.removeEventListener('touchend', onPointerDone);
      document.removeEventListener('keyup', onPointerDone);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enabled, barRef]);
}

export function SelectionBar({
  containerRefs,
  para,
  chapter,
  lang,
  enabled,
  onExplain,
}: {
  containerRefs: RefObject<HTMLElement | null>[];
  para: Para;
  chapter: Chapter;
  lang: Lang;
  enabled: boolean;
  onExplain: (query: string) => void;
}) {
  const [box, setBox] = useState<SelectionBox | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const speech = useSpeech();

  useContainerSelection({
    containerRefs,
    barRef,
    enabled,
    onSelect: (text, rect) => setBox({ text, ...computeBox(rect) }),
    onClear: () => setBox(null),
  });

  if (!enabled || !box) return null;

  const quickLocal = lookupLocal(box.text, para, chapter, lang);
  const preview = quickLocal?.altTerm ? `${quickLocal.headword} · ${quickLocal.altTerm}` : box.text;

  const clearSelection = () => {
    window.getSelection()?.removeAllRanges();
    setBox(null);
  };

  return (
    <div
      ref={barRef}
      style={{ top: `${box.top}px`, left: box.centered ? '50%' : `${box.left}px` }}
      onMouseDown={(e) => e.preventDefault()}
      className="sheet-in fixed z-20 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1.5 rounded-full border border-leaf-300 bg-white/95 px-2.5 py-1.5 shadow-lg backdrop-blur"
      role="region"
      aria-label={t('lookupTitle', lang)}
    >
      <span className="max-w-36 truncate pl-1 text-xs font-medium text-stone-600">{preview}</span>
      <button
        type="button"
        onClick={() => {
          const picked = box.text;
          clearSelection();
          onExplain(picked);
        }}
        className="rounded-full bg-leaf-700 px-3 py-1.5 text-sm font-semibold text-white active:bg-leaf-800"
      >
        📖 {t('meaningBtn', lang)}
      </button>
      {canSpeak && (
        <button
          type="button"
          onClick={() => (speech.speaking ? speech.stop() : speech.speak(box.text, lang))}
          className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-sm active:bg-stone-100"
          aria-label={t('listen', lang)}
        >
          {speech.speaking ? '⏹' : '🔊'}
        </button>
      )}
      <button
        type="button"
        onClick={clearSelection}
        className="rounded-full px-2 py-1 text-sm text-stone-400 hover:text-stone-700"
        aria-label={t('close', lang)}
      >
        ✕
      </button>
    </div>
  );
}

export function LookupSheet({
  query,
  para,
  chapter,
  lang,
  onSelectQuery,
  onClose,
  onStillConfused,
}: {
  query: string;
  para: Para;
  chapter: Chapter;
  lang: Lang;
  onSelectQuery?: (nextQuery: string) => void;
  onClose: () => void;
  onStillConfused: () => void;
}) {
  const online = useOnline();
  const speech = useSpeech();
  const [result, setResult] = useState<LookupResult | null>(() => lookupLocal(query, para, chapter, lang));
  const [loading, setLoading] = useState<boolean>(() => !lookupLocal(query, para, chapter, lang));
  const [subSelection, setSubSelection] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);

  const quoteRef = useRef<HTMLParagraphElement | null>(null);
  const headwordRef = useRef<HTMLDivElement | null>(null);
  const meaningRef = useRef<HTMLDivElement | null>(null);
  const exampleRef = useRef<HTMLDivElement | null>(null);
  const subBarRef = useRef<HTMLDivElement | null>(null);
  const selectableRefs = useMemo(() => [quoteRef, headwordRef, meaningRef, exampleRef], []);

  useContainerSelection({
    containerRefs: selectableRefs,
    barRef: subBarRef,
    enabled: !loading && Boolean(result),
    onSelect: (text) => setSubSelection(text),
    onClear: () => setSubSelection(null),
  });

  useEffect(() => {
    setSubSelection(null);
    const local = lookupLocal(query, para, chapter, lang);
    setResult(local);
    if (local) {
      setLoading(false);
      return;
    }

    const ctrl = new AbortController();
    setLoading(true);
    void resolveSelectionLookup({
      query,
      para,
      chapter,
      lang,
      online,
      signal: ctrl.signal,
    }).then((resolved) => {
      if (ctrl.signal.aborted) return;
      setResult(resolved);
      setLoading(false);
    });

    return () => ctrl.abort();
  }, [query, para, chapter, lang, online]);

  const otherLang: Lang = lang === 'en' ? 'hi' : 'en';
  const rate = slow ? 0.72 : 0.9;
  const speakText = (txt: string) => {
    if (speech.speaking) speech.stop();
    else speech.speak(txt, lang, { rate });
  };
  const slowToggle = (
    <button
      type="button"
      onClick={() => setSlow((s) => !s)}
      aria-pressed={slow}
      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
        slow ? 'border-leaf-600 bg-white text-leaf-800' : 'border-stone-300 bg-white text-stone-600'
      }`}
    >
      🐢 {t('slowVoice', lang)} {slow ? '0.7×' : ''}
    </button>
  );

  return (
    <Sheet>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-bold">{t('lookupTitle', lang)}</h3>
        {result && (
          <span className="rounded-full bg-leaf-50 px-2.5 py-0.5 text-xs font-semibold text-leaf-800">
            {t(SOURCE_KEY[result.source], lang)}
          </span>
        )}
      </div>

      {loading && (
        <div className="mt-4 rounded-2xl border border-stone-200 bg-cream/60 p-4 text-stone-700">
          <p className="font-medium">“{query}”</p>
          <p className="mt-2 text-sm text-stone-500">{t('lookingUp', lang)}</p>
        </div>
      )}

      {!loading && result && (
        <div className="mt-3 space-y-3">
          {result.kind !== 'word' && result.headword !== result.query && (
            <div className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2">
              <p ref={quoteRef} className="flex-1 select-text text-sm text-stone-800">
                {result.query}
              </p>
              {canSpeak && (
                <button
                  type="button"
                  className="shrink-0 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium"
                  aria-label={t('pronounceBtn', lang)}
                  onClick={() => speakText(result.query)}
                >
                  {speech.speaking ? '⏹' : '🔊'}
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <div ref={headwordRef} className="flex flex-wrap items-baseline gap-2 select-text">
              <span className="text-lg font-bold text-stone-900">{result.headword}</span>
              {result.altTerm && <span className="text-lg font-semibold text-leaf-800">· {result.altTerm}</span>}
            </div>
            {result.partOfSpeech && (
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">{result.partOfSpeech}</span>
            )}
            {canSpeak && (
              <button
                type="button"
                className="ml-auto rounded-full border border-stone-200 bg-white px-2.5 py-1 text-sm"
                aria-label={t('pronounceBtn', lang)}
                onClick={() => speakText(result.headword)}
              >
                {speech.speaking ? '⏹' : '🔊'}
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="select-none text-xs font-semibold uppercase tracking-wide text-stone-400">{t('inSimpleWords', lang)}</span>
              {canSpeak && (
                <button
                  type="button"
                  className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs"
                  aria-label={t('listen', lang)}
                  onClick={() => speakText(tl(result.meaning, lang))}
                >
                  🔊
                </button>
              )}
            </div>
            <div ref={meaningRef} className="mt-1 select-text">
              <p className="text-lg leading-relaxed text-stone-900">{tl(result.meaning, lang)}</p>
              {result.meaning[otherLang] && result.meaning[otherLang] !== tl(result.meaning, lang) && (
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{result.meaning[otherLang]}</p>
              )}
            </div>
          </div>

          {result.example && (result.example.en || result.example.hi) && (
            <div className="rounded-2xl bg-leaf-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="select-none text-xs font-semibold uppercase tracking-wide text-leaf-800">{t('exampleLabel', lang)}</span>
                {canSpeak && (
                  <button
                    type="button"
                    className="rounded-full border border-leaf-200 bg-white px-2 py-0.5 text-xs"
                    aria-label={t('listen', lang)}
                    onClick={() => speakText(tl(result.example!, lang))}
                  >
                    🔊
                  </button>
                )}
              </div>
              <div ref={exampleRef} className="mt-1 select-text">
                <p className="text-base text-stone-800">{tl(result.example, lang)}</p>
                {result.example[otherLang] && result.example[otherLang] !== tl(result.example, lang) && (
                  <p className="mt-1 text-sm text-stone-600">{result.example[otherLang]}</p>
                )}
              </div>
            </div>
          )}

          {result.keyWords && result.keyWords.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">{t('keyWordsInSelection', lang)}</div>
              <ul className="mt-2 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white px-3.5">
                {result.keyWords.map((kw) => (
                  <li key={kw.term} className="py-2.5">
                    <div className="flex items-center gap-1.5 font-semibold text-stone-900">
                      <span>{kw.term}</span>
                      {kw.termHi && <span className="text-leaf-800">· {kw.termHi}</span>}
                      {canSpeak && (
                        <button
                          type="button"
                          className="ml-auto text-sm"
                          aria-label={t('listen', lang)}
                          onClick={() => speakText(`${lang === 'hi' && kw.termHi ? kw.termHi : kw.term}. ${tl(kw.meaning, lang)}`)}
                        >
                          🔊
                        </button>
                      )}
                    </div>
                    <div className="text-sm text-stone-700">{tl(kw.meaning, lang)}</div>
                    {kw.meaning[otherLang] && kw.meaning[otherLang] !== tl(kw.meaning, lang) && (
                      <div className="text-xs text-stone-500">{kw.meaning[otherLang]}</div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {canSpeak && (
            <div
              ref={subBarRef}
              onMouseDown={(e) => e.preventDefault()}
              className={`rounded-2xl border px-3 py-2.5 transition-colors ${
                subSelection ? 'border-leaf-400 bg-leaf-50' : 'border-stone-200 bg-stone-50'
              }`}
            >
              {subSelection ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 text-xs font-medium text-leaf-900">
                      <span className="text-stone-500">{t('selectedPortion', lang)}: </span>
                      <span className="font-semibold">“{subSelection}”</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        window.getSelection()?.removeAllRanges();
                        setSubSelection(null);
                      }}
                      className="shrink-0 rounded-full px-1.5 py-0.5 text-xs text-stone-400 hover:text-stone-700"
                      aria-label={t('close', lang)}
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakText(subSelection)}
                      className="rounded-full bg-leaf-700 px-3 py-1.5 text-sm font-semibold text-white active:bg-leaf-800"
                    >
                      {speech.speaking ? '⏹ ' + t('stop', lang) : '🔊 ' + t('pronounceBtn', lang)}
                    </button>
                    {slowToggle}
                    {onSelectQuery && subSelection.toLowerCase() !== result.query.toLowerCase() && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = subSelection;
                          window.getSelection()?.removeAllRanges();
                          setSubSelection(null);
                          onSelectQuery(next);
                        }}
                        className="ml-auto rounded-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700"
                      >
                        📖 {t('meaningBtn', lang)}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-stone-500">{t('reselectHint', lang)}</span>
                  {slowToggle}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {speech.error && <p className="mt-3 text-xs text-amber-800">{t('ttsUnavailable', lang)}</p>}

      <div className="mt-5 grid gap-2">
        <Button onClick={onClose}>{t('gotIt', lang)}</Button>
        <Button variant="ghost" onClick={onStillConfused}>
          {t('stillConfused', lang)}
        </Button>
      </div>
    </Sheet>
  );
}
