// Minimal Gemini REST client with structured JSON output. Server-side only; the key never reaches the browser.

export type PlanJson = { title: string; minutes: number; materials: string[]; steps: string[]; checkQuestion: string };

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

export async function geminiPlan(prompt: string): Promise<PlanJson | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      signal: ctrl.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, responseMimeType: 'application/json', responseSchema: PLAN_SCHEMA },
      }),
    });
    if (!res.ok) {
      console.error('gemini', res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    const plan = JSON.parse(text) as PlanJson;
    if (!Array.isArray(plan.steps) || !plan.steps.length) return null;
    return plan;
  } catch (e) {
    console.error('gemini error', e);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
