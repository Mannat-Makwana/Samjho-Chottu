import { getStore } from './_lib/store.js';
import { bad, CLASS_RE, json, safe, validChapter } from './_lib/http.js';
import { chapters } from '../content/index.js';
import { bestHelp, type BestHelp } from '../src/aggregate.js';

// GET ?chapter=ID[&class=CODE] → { review, best? }
// review: teacher approvals and edits for that chapter's help items. The help content itself ships inside the
// app bundle, so it works offline; this only adds the review layer.
// best (with a class code): for each part, the help step that most often resolved confusion for this class,
// so the phone can offer it first. Counts only; no names or ids leave the server.
export const GET = safe(async (req: Request) => {
  const url = new URL(req.url);
  const chapterId = url.searchParams.get('chapter');
  if (!validChapter(chapterId)) return bad('bad chapter');
  const store = getStore();
  const review = await store.getReview(chapterId);
  const code = url.searchParams.get('class')?.toUpperCase();
  let best: BestHelp | undefined;
  if (code && CLASS_RE.test(code) && chapters[chapterId]) {
    const { students, stats } = await store.listClass(code);
    best = bestHelp(chapters[chapterId], students, stats);
  }
  return json({ review, best });
});
