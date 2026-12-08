import { getStore } from './_lib/store.js';
import { bad, json, validChapter } from './_lib/http.js';

// GET ?chapter=ID → { review } : teacher approvals and edits for that chapter's help items.
// The help content itself ships inside the app bundle, so it works offline; this only adds the review layer.
export async function GET(req: Request) {
  const chapter = new URL(req.url).searchParams.get('chapter');
  if (!validChapter(chapter)) return bad('bad chapter');
  const review = await getStore().getReview(chapter);
  return json({ review });
}
