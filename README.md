# Samjho: a reading tutor that notices when a child is stuck

> **ChatGPT waits for a child to ask. Samjho notices when they can't.** It helps with teacher-approved lessons even with zero signal, and tells the teacher what to reteach tomorrow.

Built for BUILD 4 ALL 2026. Two Grade 7 chapters in English and Hindi: Science, "How Plants Make Their Food", and Maths, "Simple Equations". It's an installable web app (PWA) that works offline on low-end Android phones.

## What it does

**Student (phone)**
1. The child reads one short part at a time. There is no chat box.
2. A small model **on the phone** watches *how* they read: active time compared to their usual pace (phone-down and app-closed time is ignored), going back to re-read, skimming, recent wrong answers and recent help taps.
3. When the stuck-score passes 60%, it **asks instead of judging**: *"Taking a moment? I was busy · A word was hard · I didn't get the idea."*
4. Next comes a quick check. Wrong options are linked to known misconceptions (e.g. "plants get food from soil"), so the feedback targets that exact wrong idea.
5. The help ladder: hint → simpler words → real-life example → practice question. Every step shows whether a teacher has approved it.
6. **The model learns this child.** Every tap and answer is a training label ("busy" = not stuck), and one SGD step updates the weights on the phone. "Why did the app pause?" shows the reasons in plain words, and "How Samjho learns me" shows the weights moving.
7. Brave Reader: the app praises sticking with a hard part, never speed. "Many students pause here too" makes being stuck feel normal.
8. Works fully **offline** after the first visit. A sync badge shows queued summaries, which upload when the signal returns.
9. Read-aloud (browser speech), a hard-words panel in English and Hindi, an English/Hindi toggle, a text-size control, and several readers on one shared phone.
10. A **"What this phone knows about me"** card, a share-with-teacher switch and a one-tap **Forget me**.
11. **Maths stuck-step finder.** Worked examples are revealed one step at a time, with the working shown line by line. The same detector times each step, so help lands on the exact step ("why did we divide both sides by 3?"). The wrong options in each quick check are linked to maths misconceptions such as "changes only one side".
12. **Class-ranked help.** On each part, the help ladder starts with the step that most often cleared up confusion for this class (⭐ "Helped most classmates here"). This needs at least 3 resolutions, and only counts leave the server.
13. **Spot the mistake 🕵️.** Another student's notes or working with one planted, stored mistake taken from a known misconception. The child taps the first line that goes wrong, and the answer is always revealed and explained. Three per chapter, each unlocking after the parts it covers. Results stay on the phone.
14. **Book mode 📗** (menu, Science). For children who study from the printed textbook: the phone hides the text and shows only the part's title, words to look for, and Done / Help. The detector times the gap between Done taps, and help works as usual. A "No book with you?" link shows the text. Honest limits: the app's parts are its own text, not NCERT's paragraphs, so the child finds the matching section by title and words; timing is rougher, and reading speed is not learned in book mode.
15. **Progress QR 📱 (zero-data sync).** For a child whose phone has no internet: Menu → "Show progress to teacher" shows the same part summaries `/api/sync` would get, packed into one or more QR codes (≤600 characters each). The teacher's Scan QR tab reads them with the camera (the phone's built-in detector, or jsQR on older phones) and uploads them; if the teacher is offline too, scans wait on their phone. It respects the child's "share with my teacher" switch. Both QR libraries load only when opened, and are precached for offline use.
16. **Word & sentence helper 📖.** Select any word, phrase or sentence in the lesson (like copying text) and tap Meaning. Answers come from the chapter glossary, then a built-in bilingual Grade 7 dictionary, then the phone's cache, then `/api/lookup` online (Gemini, or the free dictionaryapi.dev for single English words). The server asks the AI only about text that is part of that lesson paragraph, never anything typed, so the endpoint can't be used as a free AI proxy. AI answers are labelled "Written by AI · not checked by your teacher". Inside the answer, select any part to hear just that (with a slow 0.7× option). "Still confused" goes to the normal help ladder.
17. **Better Hindi speech.** Long text is split at sentence ends (including ।), each piece uses a matching hi-IN/en-IN voice, and Hard-words 🔊 reads Hindi in Hindi mode. If the phone has no voice for a language, the app says how to install one rather than staying silent. (No server-side audio: the only free option was an unofficial Google Translate endpoint.)

**Teacher (`/#/teacher`, needs a passcode)**
- Where the class paused, part by part: why students paused, quick-check results, common wrong ideas and what helped.
- **✨ Tomorrow's 5 minutes**: Gemini writes a 5-minute starter activity from *anonymous counts* plus the reviewed help text. Without a key, it falls back to a fixed template. Plans can be saved for the class (kept on the teacher's device).
- **Chapter switcher**: Science or Maths. For Maths, the bars show which *step* of a worked example the class stalled on.
- **Pilot measures** (real students only, sample data never counts): the false-alarm rate (said "I was busy" when the app checked in), missed struggles (asked for help before the app noticed), how often help worked, and quick-check accuracy. A **CSV download** has no names.
- **Review help**: approve, edit or reject every AI-drafted item. Students see "✓ Teacher-approved" only on approved items, and rejected items are hidden.
- **Share**: a student link with the class code and chapter filled in, plus a WhatsApp button.

## Real vs simulated (read this before the demo)

| Real and working | Simulated or not yet validated |
|---|---|
| Event logging, active-time tracking, the struggle score, on-device model updates, pause chips, "why" panel | The **starting weights** are hand-set (about 3× the usual time triggers a check). They have not been trained on real students. |
| Personal reading-pace baseline that adapts from the child's normal reading | The **starting pace** (80 words/min) is a preset. **Demo timing** (menu) fixes 6 s per part so a pause happens in about 20 s on stage. |
| Offline reading, quick checks and help ladder; idempotent sync queue with backoff | **Sample class** students on the dashboard are seeded and flagged `sim`. Real students show `real`. |
| Teacher dashboard from real synced data; review queue; Gemini plan (if a key is set) | The chapter text and help items are **AI-drafted and not yet reviewed by a teacher**. Hindi especially needs a native speaker's check. |
| Maths step finder: per-step timing, step-linked hints and misconceptions | Each maths step gets a **preset 8 s** on top of its words, for following the working. It has not been measured. |
| Book mode: same detector on Done taps | Book-mode timing uses the app's own paragraph lengths as a stand-in for the textbook's. |
| Class-ranked help from real resolutions | In the `DEMO7` sample class, the ranking comes from **simulated** students. |
| | **No claim of learning gains.** We have no study data yet. |

## Privacy

- **Stays on the phone:** raw reading events (auto-deleted after 14 days), model weights, reading speed.
- **Synced (if the share switch is on):** nickname, class code, and one summary per part per day (time bucket <1 / 1–3 / >3 min, whether the app checked in, chip, quick-check result, misconception id, what helped).
- **Sent to Gemini:** only chapter text, reviewed help text and anonymous class counts. Never names, never anything a child typed. Note that free-tier Gemini keys may let Google use prompts to improve its products, so use a paid key for a real pilot.
- API keys exist only on the server (environment variables) and never in the browser bundle.

## Run it locally

```bash
npm install
cp .env.example .env.local      # set TEACHER_PASSCODE (and GEMINI_API_KEY if you have one)
npm run dev                     # http://localhost:5173  (also shown on your LAN IP)
```
- Teacher view: `http://localhost:5173/#/teacher`, using the passcode from `.env.local`. Tap **Load a sample class** for demo data.
- Locally, data lives in `.data/db.json`. Delete it to reset.
- `npm test` runs the unit tests: the struggle model, content integrity for both chapters, ranked help and pilot measures. `npm run build` typechecks and builds the PWA.
- To test on a phone over Wi-Fi, open the Network URL. The service worker (offline mode) needs HTTPS, so test offline on the deployed site or on `localhost`.

## Deploy (Vercel + Supabase, both free tiers)

1. **Supabase:** create a project, open the SQL Editor, paste `supabase/schema.sql` and run it. Copy the project URL and the **service_role** key (Settings → API).
2. **Vercel:** import this repo (framework: Vite, auto-detected). The `api/*.ts` files become serverless functions automatically.
3. In Vercel → Settings → Environment Variables, set `TEACHER_PASSCODE`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and optionally `GEMINI_API_KEY` and `GEMINI_MODEL`.
4. Deploy, open `/#/teacher`, then use **Share** to send students the link.

Without Supabase, the deployed server stores data in `/tmp`, which **disappears**. The dashboard shows a red warning when that happens.

## Code map

```
src/engine/model.ts     struggle model: features, logistic score, SGD update, explanations (unit-tested)
src/engine/tracker.ts   active-time timer (visible + input in the last 45 s)
src/components/Reader   reading flow: trigger → chips → quick check → ladder → brave reader
src/db.ts, src/sync.ts  IndexedDB (Dexie) tables, outbox sync with backoff
src/teacher/            dashboard, review queue, share link
src/aggregate.ts        class aggregates, class-ranked help, pilot measures (shared by the dashboard and the API)
content/index.ts        list of chapters (add a chapter here)
content/plants-food.ts  Science chapter + help pack + misconceptions (EN/HI)
content/simple-equations.ts  Maths worked examples, one step per part (EN/HI)
api/                    Vercel functions: sync, pack, class, review, teacher-plan, seed
supabase/schema.sql     database tables
```

## Roadmap (cut for the hackathon)

More chapters through an AI-draft → teacher-review pipeline, NCERT-matched paragraph numbers for book mode, voice doubts, a parent summary, and an on-device language model.
