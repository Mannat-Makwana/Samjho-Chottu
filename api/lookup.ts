import { bad, json, readJson, safe, validChapter } from './_lib/http.js';
import { geminiLookup } from './_lib/gemini.js';
import { chapters } from '../content/index.js';
import {
  STOPWORDS,
  classifySelection,
  isEnglishSingleWord,
  lookupLocal,
  normalizeDisplaySelection,
  selectionInPara,
  stripOuterPunct,
  wordCandidates,
} from '../src/engine/dictionary.js';
import type { Lang, LookupKeyWord, LookupResult } from '../src/types.js';

type DictApiEntry = {
  word?: string;
  meanings?: {
    partOfSpeech?: string;
    definitions?: { definition?: string; example?: string }[];
  }[];
};

async function fetchEnglishWebDict(word: string): Promise<LookupResult | null> {
  const candidates = wordCandidates(word).slice(0, 2);
  for (const cand of candidates) {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 4_000);
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cand)}`, {
        signal: ctrl.signal,
      });
      if (!res.ok) continue;
      const entries = (await res.json()) as DictApiEntry[];
      const first = entries?.[0];
      const meaningItem = first?.meanings?.[0];
      const def = meaningItem?.definitions?.[0];
      if (!meaningItem || !def?.definition) continue;
      return {
        query: word,
        headword: first.word || cand,
        partOfSpeech: meaningItem.partOfSpeech || undefined,
        kind: 'word',
        meaning: { en: def.definition, hi: '' },
        example: def.example ? { en: def.example, hi: '' } : undefined,
        source: 'web-dict',
      };
    } catch {
      // Try next candidate or return null cleanly
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

// POST { query, lang, chapterId, paraId } -> { result: LookupResult | null, source }
// The AI is asked only about text that is part of the named paragraph (see selectionInPara): never free text.
export const POST = safe(async (req: Request) => {
  const b = await readJson<{
    query?: unknown;
    lang?: unknown;
    chapterId?: unknown;
    paraId?: unknown;
  }>(req, 8_000);
  if (!b) return bad('invalid payload');

  const query = typeof b.query === 'string' ? normalizeDisplaySelection(b.query) : '';
  if (!query) return bad('missing query');

  const lang: Lang = b.lang === 'hi' ? 'hi' : 'en';
  const kind = classifySelection(query);

  const chapter = validChapter(b.chapterId) ? chapters[b.chapterId] : undefined;
  const para = chapter && typeof b.paraId === 'string' ? chapter.paras.find((p) => p.id === b.paraId) : undefined;
  if (!chapter || !para) return bad('unknown chapter or part');
  const trustedContext = `${para.title[lang]}: ${para.text[lang]}`;

  const prompt = `You are a friendly bilingual (English and simple Hindi) reading dictionary for a Grade ${chapter.grade} student in India.
Explain the selected ${kind} clearly in simple everyday words using the reading context below.
Rules:
- Keep meaningEn and meaningHi short (1 to 2 simple sentences), warm, and easy for a 12-year-old.
- Give an everyday example in exampleEn and exampleHi. If the selection is a full sentence, rephrase it even more simply in exampleEn/exampleHi.
- Set headword to the base word (for a single word) or a short 2-5 word title (for a phrase/sentence).
- Set altTerm to the Hindi equivalent if the selection is English, or the English equivalent if the selection is Hindi.
- If the selection is a phrase or sentence, include up to 3 tricky words from it in keyWords; otherwise return an empty array [].

READING CONTEXT:
${trustedContext || '(No extra paragraph context provided)'}

STUDENT SELECTED (${kind}):
"${query}"`;

  const ai = selectionInPara(query, para) ? await geminiLookup(prompt) : null;
  if (ai) {
    const result: LookupResult = {
      query,
      headword: ai.headword || stripOuterPunct(query),
      altTerm: ai.altTerm || undefined,
      partOfSpeech: ai.partOfSpeech || undefined,
      kind,
      meaning: { en: ai.meaningEn.trim(), hi: ai.meaningHi.trim() },
      example:
        ai.exampleEn?.trim() || ai.exampleHi?.trim()
          ? { en: ai.exampleEn.trim(), hi: ai.exampleHi.trim() }
          : undefined,
      keyWords: Array.isArray(ai.keyWords)
        ? ai.keyWords.slice(0, 4).map((k) => ({
            term: k.term,
            termHi: k.termHi || undefined,
            meaning: { en: k.meaningEn, hi: k.meaningHi },
          }))
        : undefined,
      source: 'ai',
    };
    return json({ result, source: 'ai' });
  }

  if (kind === 'word' && isEnglishSingleWord(query) && query.length <= 40) {
    const dict = await fetchEnglishWebDict(stripOuterPunct(query));
    if (dict) return json({ result: dict, source: 'web-dict' });
  }

  // If Gemini is unavailable for a multi-word selection, look up up to 3 unknown English content words via web dict.
  if (kind !== 'word') {
    const tokens = stripOuterPunct(query).split(/\s+/).filter(Boolean);
    const unknown: string[] = [];
    for (const tok of tokens) {
      const clean = stripOuterPunct(tok);
      if (!isEnglishSingleWord(clean) || STOPWORDS.has(clean.toLowerCase())) continue;
      if (lookupLocal(clean, para, chapter, lang)) continue;
      if (!unknown.some((u) => u.toLowerCase() === clean.toLowerCase())) unknown.push(clean);
      if (unknown.length >= 3) break;
    }
    if (unknown.length > 0) {
      const resolved = await Promise.all(unknown.map((w) => fetchEnglishWebDict(w)));
      const keyWords: LookupKeyWord[] = resolved
        .filter((r): r is LookupResult => r !== null)
        .map((r) => ({ term: r.headword, meaning: r.meaning }));
      if (keyWords.length > 0) {
        return json({
          result: {
            query,
            headword: query,
            kind,
            meaning: {
              en: `In simple words for this part: ${para.simple.en}`,
              hi: `इस भाग का सरल अर्थ: ${para.simple.hi}`,
            },
            keyWords,
            source: 'web-dict',
          } satisfies LookupResult,
          source: 'web-dict',
        });
      }
    }
  }

  return json({ result: null, source: 'unavailable' });
});
