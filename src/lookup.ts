import { getCachedLookup, putCachedLookup } from './db';
import { extractKeyWords, lookupLocal, normalizeLookupKey, offlineFallback } from './engine/dictionary';
import type { Chapter, Lang, LookupKeyWord, LookupResult, Para } from './types';

function mergeKeyWords(primary: LookupKeyWord[] | undefined, extra: LookupKeyWord[]): LookupKeyWord[] | undefined {
  const seen = new Set<string>();
  const merged: LookupKeyWord[] = [];
  for (const k of [...(primary ?? []), ...extra]) {
    const norm = k.term.toLowerCase();
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    merged.push(k);
    if (merged.length >= 6) break;
  }
  return merged.length > 0 ? merged : undefined;
}

export function lookupCacheKey(lang: Lang, chapterId: string, paraId: string, query: string): string {
  return `${lang}:${chapterId}:${paraId}:${normalizeLookupKey(query)}`;
}

/**
 * Resolves a selected word, phrase or sentence in order:
 * 1) Chapter glossary & built-in Grade 7 offline dictionary (0 ms)
 * 2) IndexedDB offline lookup cache
 * 3) Lightweight AI / dictionary server endpoint (/api/lookup) when online
 * 4) Offline phrase/context helper
 */
export async function resolveSelectionLookup(params: {
  query: string;
  para: Para;
  chapter: Chapter;
  lang: Lang;
  online: boolean;
  signal?: AbortSignal;
}): Promise<LookupResult> {
  const { query, para, chapter, lang, online, signal } = params;

  const local = lookupLocal(query, para, chapter, lang);
  if (local) return local;

  const key = lookupCacheKey(lang, chapter.id, para.id, query);
  const cached = await getCachedLookup(key);
  if (cached) return cached;

  const localKeys = extractKeyWords(query, para, chapter);

  if (online) {
    try {
      const res = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal,
        body: JSON.stringify({
          query,
          lang,
          chapterId: chapter.id,
          paraId: para.id,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: LookupResult | null };
        if (data.result) {
          const merged: LookupResult = {
            ...data.result,
            keyWords: data.result.kind === 'word' ? undefined : mergeKeyWords(localKeys, data.result.keyWords ?? []),
          };
          await putCachedLookup(key, merged);
          return merged;
        }
      }
    } catch {
      // Aborted or network failure: fall through to offline helper
    }
  }

  return offlineFallback(query, para, chapter, lang, !online);
}
