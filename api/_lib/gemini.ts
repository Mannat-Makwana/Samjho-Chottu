// Minimal Gemini REST client with structured JSON output. Server-side only; the key never reaches the browser.

export type PlanJson = { title: string; minutes: number; materials: string[]; steps: string[]; checkQuestion: string };

export type LookupKeyWordJson = { term: string; termHi: string; meaningEn: string; meaningHi: string };
export type LookupAiJson = {
  headword: string;
  altTerm: string;
  partOfSpeech: string;
  meaningEn: string;
  meaningHi: string;
  exampleEn: string;
  exampleHi: string;
  keyWords: LookupKeyWordJson[];
};

const PLAN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    minutes: { type: 'INTEGER' },
    materials: { type: 'ARRAY', items: { type: 'STRING' } },
    steps: { type: 'ARRAY', items: { type: 'STRING' } },
    checkQuestion: { type: 'STRING' },
  },
  required: ['title', 'minutes', 'materials', 'steps', 'checkQuestion'],
};

const LOOKUP_SCHEMA = {
  type: 'OBJECT',
  properties: {
    headword: { type: 'STRING' },
    altTerm: { type: 'STRING' },
    partOfSpeech: { type: 'STRING' },
    meaningEn: { type: 'STRING' },
    meaningHi: { type: 'STRING' },
    exampleEn: { type: 'STRING' },
    exampleHi: { type: 'STRING' },
    keyWords: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          term: { type: 'STRING' },
          termHi: { type: 'STRING' },
          meaningEn: { type: 'STRING' },
          meaningHi: { type: 'STRING' },
        },
        required: ['term', 'termHi', 'meaningEn', 'meaningHi'],
      },
    },
  },
  required: ['headword', 'altTerm', 'partOfSpeech', 'meaningEn', 'meaningHi', 'exampleEn', 'exampleHi', 'keyWords'],
};

async function geminiJson<T>(
  prompt: string,
  responseSchema: unknown,
  opts: { temperature?: number; timeoutMs?: number } = {},
): Promise<T | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 20_000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      signal: ctrl.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: opts.temperature ?? 0.4,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
    });
    if (!res.ok) {
      console.error('gemini', res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch (e) {
    console.error('gemini error', e);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function geminiPlan(prompt: string): Promise<PlanJson | null> {
  const plan = await geminiJson<PlanJson>(prompt, PLAN_SCHEMA);
  if (!plan || !Array.isArray(plan.steps) || !plan.steps.length) return null;
  return plan;
}

export async function geminiLookup(prompt: string): Promise<LookupAiJson | null> {
  const res = await geminiJson<LookupAiJson>(prompt, LOOKUP_SCHEMA, { temperature: 0.2, timeoutMs: 12_000 });
  if (!res || (!res.meaningEn?.trim() && !res.meaningHi?.trim())) return null;
  return res;
}
