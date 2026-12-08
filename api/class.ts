import { getStore } from './_lib/store.js';
import { bad, CLASS_RE, json, requireTeacher } from './_lib/http.js';

// GET ?code=CLASS (teacher) → { students, stats, store }
export async function GET(req: Request) {
  const denied = requireTeacher(req);
  if (denied) return denied;
  const code = new URL(req.url).searchParams.get('code')?.toUpperCase() ?? '';
  if (!CLASS_RE.test(code)) return bad('bad class code');
  const store = getStore();
  const data = await store.listClass(code);
  return json({ ...data, store: store.kind, ephemeral: store.kind === 'file' && !!process.env.VERCEL });
}
