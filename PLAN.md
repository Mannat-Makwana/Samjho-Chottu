# PLAN.md: AI tutor that notices when a child is stuck

**Working name:** *Samjho* ("understand"), a placeholder you can change.
**Event:** BUILD 4 ALL 2026. Submit by **13 Dec, 9:30 AM IST**. Our own deadline: **12 Dec, 9:30 PM IST** (12-hour buffer).
**Team:** 1 developer working with Claude Code. **AI:** Gemini API. **Content:** Grade 7 Science (hero) + Grade 7 Maths (slice).
**Target prize:** Best AI/ML, with a strong impact story for the overall prizes.

> **Why not just use a chatbot? (one sentence for the pitch)**
> *ChatGPT waits for a child to ask; Samjho notices when they can't, helps with teacher-approved lessons even with zero signal, and tells the teacher what to reteach tomorrow.*

---

## 0. Decisions I made for you (change any of them)

| Topic | Decision | Why |
|---|---|---|
| Language | English text, with explanations available in **Hindi** through a toggle | Widest reach. Swap for Gujarati or Marathi later; it is only data. |
| Stack | **React + Vite + TypeScript PWA**, Tailwind, Dexie (IndexedDB), vite-plugin-pwa (Workbox) | Fastest path for one person with Claude Code. Installable on Android, works offline. |
| Server | **Vercel serverless functions** (`/api/*`) | Keeps the Gemini key off the client. Free tier. One deploy command. |
| Database | **Supabase Postgres** (free tier), accessed only from the server | Gives the teacher dashboard real shared data. Has a table viewer for debugging. |
| Gemini | Current **Gemini Flash** model, name set in `GEMINI_MODEL` env var, JSON output via `responseSchema` | Cheap and fast. Structured output means no parsing bugs. |
| Science chapter | **Plant nutrition / photosynthesis**, about 12 short paragraphs | Reading-heavy, so the dwell signal fits well. Rich in known misconceptions ("plants eat soil"). |
| Maths chapter | **Simple equations**: 3 worked examples, 4–5 steps each | Step-by-step solving is where maths students get stuck, so the signal maps to steps. |
| Content source | We **write our own** short chapter text aligned to the NCERT syllabus (Gemini drafts it, you edit) | No copyright worry. We control reading level and length. |
| Who reaches the help | **No chat box on the main student screen.** Help is proactive and tap-based. | This is the clearest "not a chatbot" signal. |
| Repo location | **Internal disk** (e.g. `~/code/samjho`) + GitHub. **Not the USB stick.** | The USB is **exFAT**, which has no symlinks or Unix permissions, so `npm install` bin links and git exec bits break. Use the USB for backups only. |

**Assumption:** about 7–8 focused hours a day from 8 to 12 Dec. If you have less, see the cut list in §4.

---

## 1. Three biggest risks and how we reduce them

| # | Risk | Why it matters | How we reduce it |
|---|---|---|---|
| 1 | **Dwell time is a noisy signal.** Chores, siblings, a phone in a pocket and slow second-language reading all look like "stuck". | False alarms annoy the child and make the AI look dumb. Missed struggle is the original problem. | Count **active time only**: page visible + touch or scroll in the last 45 s. Compare to a **personal baseline**, not a class average. Combine several signals into one score. **Ask before testing**: one tap on "why did you pause?" (Idea A). The model **recalibrates per child** from those answers. Limit to **one prompt per 3 paragraphs**. Label the baseline **"simulated"** in the demo. |
| 2 | **"It's just a Gemini wrapper" / hallucinated teaching.** | Judges for Best AI/ML will look for real AI work beyond prompting. A wrong explanation in Hindi to a 12-year-old is a real harm. | Core explanations and questions are **pre-generated, teacher-approved, and shipped offline** (Idea B). The live LLM is used only for long-tail parts and is always grounded on the exact paragraph. The **struggle detector is our own small on-device ML model** that is explainable and learns per child. This is the AI/ML story, not the chatbot. |
| 3 | **Solo scope overrun.** Two subjects, offline mode, a teacher view and AI, built by one person in 5 days. | A half-working demo loses to a polished small one. | **Science is the hero flow; Maths is a 1-day slice.** One end-to-end path is working by Tuesday night. Feature freeze Friday 8 PM. A written cut list (§4). Seeded **simulated class data** for the dashboard, clearly labelled. |

**Smaller risks to watch**
- **Child privacy with Gemini.** The free tier of the Gemini API may let Google use prompts to improve its products; check the current terms. Rule: **never send identity or a child's free text** to Gemini. Pack generation and teacher plans send only chapter text and anonymous aggregates. If we add a live doubt box, use a paid key or leave it out.
- **Slow low-end phones.** Budget: under 200 KB of gzipped JS, no heavy animation libraries. Test on a real Android phone and on Chrome "Slow 4G" throttling.
- **Hindi quality.** Gemini's Hindi is decent but not perfect. You review every approved item; this is exactly what the teacher review queue is for.

---

## 2. Ten new feature ideas (none of them in brief §6)

Effort assumes one developer working with Claude Code. Impact means impact on the demo and pitch.

| # | Idea | Problem it solves | How it works | Why a chatbot can't | Effort | Impact | Main risk |
|---|---|---|---|---|---|---|---|
| **A** | **"Why did you pause?" chips + self-calibrating detector** | Dwell time can't tell "stuck" from "busy". | When the struggle score crosses a threshold, a gentle card offers 3 taps: *I was busy* · *A word was hard* · *I didn't get the idea*. Each answer, plus later quick-check results, becomes a training label for a **tiny logistic-regression model that runs on the phone**, so the detector adapts to *this* child. A "why did the app pause?" panel shows the top reasons in plain words. | A chatbot sees no behaviour, has no per-child model, and can't explain a proactive decision. | 8 h | **High** | Kids tap "busy" to skip. Fix: "busy" just resumes, nothing is gained either way, and each answer moves the model only a little. |
| **B** | **"AI drafts, teacher signs" offline help pack** | LLM answers can be wrong and need signal; rural phones often have neither good data nor a reviewer. | A build-time script asks Gemini to write, for each paragraph: a hint, a simpler explanation (English and Hindi), a worked example, 2 quick-check questions whose wrong options map to known misconceptions, and practice items. A teacher **approves or edits each item** in a review queue. Approved items ship as about 150 KB of JSON, precached, so **the full tutoring ladder works with Wi-Fi off**. | A chatbot needs a connection for every answer and has no human sign-off. | 10 h | **High** | Review takes teacher time. Fix: one-tap approve, and edit only what is wrong. |
| **C** | **Progress QR: zero-data sync** | Some kids never get data, so the teacher never sees their progress. | The app compresses the week's paragraph-level progress into a QR code (under 1 KB). The teacher scans it in class with their own phone and the dashboard updates, with no data plan needed on the child's phone. | A chatbot has no offline state to hand over. | 5 h | Medium | Payload size limits; teacher has to scan each phone. |
| **D** | **Stuck-step finder (Maths)** | In maths, the struggle sits at one *step* of a solution, not on a page. | Worked solutions are revealed one step at a time ("next step"). Time per step against the baseline, plus going back, feeds the same detector. On a stall the child gets a hint **for that exact step**, such as "why did we subtract 5 from both sides?" | A chatbot dumps the whole solution and never learns which step failed. | 6 h | Med–High | Doubles content work. Fix: only 3 examples. |
| **E** | **"You're not alone" + crowd-ranked help** | Kids feel ashamed to be stuck. The best explanation for a paragraph is unknown. | At a struggle moment: "Many students pause here too 🌱", a normalising message from behavioural science. Across the class, the app tracks **which ladder step actually resolved confusion on each paragraph** and offers that one first. | A chatbot has no outcome data across many learners. | 4 h | Medium | Needs real volume; simulated in the demo and labelled. |
| **F** | **Brave Reader moments** | Detecting struggle can feel like being watched and judged. | When a child gets through a hard paragraph (struggle flagged, then quick check passed), the app names that specific effort: "You stayed with a tough part and got it." It rewards productive struggle, never speed. | A chatbot doesn't know that struggle happened. | 2 h | Medium | Can feel patronising. Keep it rare and specific. |
| **G** | **"Tomorrow's 5 minutes" teacher card** | A dashboard shows data, but busy teachers need an *action*. | From anonymous class aggregates ("17 of 28 paused on ¶4; the analogy helped most"), Gemini writes one **5-minute starter activity for tomorrow's class**, grounded in that paragraph and using items from the approved pack. The teacher can save it or regenerate it. | A chatbot has no class-level data. | 4 h | **High** | Generic advice. Fix: strict grounding plus the specific numbers in the prompt. |
| **H** | **"What this phone knows about me" privacy card** | Parents and NGOs worry about surveillance of children. | A plain-language card lists exactly what is stored on the phone, what is synced (aggregates only, no raw events, no names), and a one-tap "forget me" button. Raw behaviour events **never leave the device**. | Chatbots store full conversations on the server. | 3 h | Medium | Hard to explain simply to a child. |
| **I** | **Book-companion mode** | Kids study from printed books; screen time and battery are limited. | The child reads the *printed* NCERT book and taps "done" after each paragraph, numbered to match the book. The same detector runs on those taps, and help appears only when it is needed. | A chatbot can't follow a physical book. | 5 h | Medium | Kids forget to tap, so the signal is weaker. |
| **J** | **Catch the tutor's mistake** | Recognition-only quizzes are shallow. | The tutor shows a worked solution with **one deliberate, stored mistake** taken from a known misconception. The child taps the wrong line, and the app then reveals and explains it. Error-spotting is a proven assessment method. | Chatbots try never to make mistakes and can't pick a pedagogically useful one. | 5 h | Med–High | Could reinforce the wrong idea. Fix: always reveal, and use stored content only. |

### Ranking (pitch impact ÷ effort)

| Rank | Idea | Impact | Effort | Note |
|---|---|---|---|---|
| 1 | G: Tomorrow's 5 minutes | High | 4 h | Closes the loop to the teacher cheaply |
| 2 | A: Pause chips + self-calibrating detector | High | 8 h | **The AI/ML core.** Answers risk #1 |
| 3 | B: AI drafts, teacher signs | High | 10 h | Makes the Wi-Fi-off demo strong. Answers risk #2 |
| 4 | F: Brave Reader | Med | 2 h | Rides along for free |
| 5 | H: Privacy card | Med | 3 h | Strong for an NGO or school pitch |
| 6 | E: Not alone + crowd-ranked help | Med | 4 h | Message is free; ranking needs data |
| 7 | J: Catch the mistake | Med–High | 5 h | Fun, but a second "assessment" story |
| 8 | D: Stuck-step finder | Med–High | 6 h | This is how Maths gets in (stretch) |
| 9 | C: Progress QR | Med | 5 h | Great roadmap item |
| 10 | I: Book-companion | Med | 5 h | Roadmap item |

---

## 3. Recommended three: one story

**A + B + G: "Notice honestly → help even at zero bars → teacher acts tomorrow."**

1. **A** notices struggle *and asks before judging*. This is the AI/ML piece: an explainable on-device model that learns each child.
2. **B** helps with **teacher-approved** content that works **offline**, which answers both "hallucination" and "rural connectivity".
3. **G** turns the class's struggle into **one concrete action** for the teacher.

Cheap extras that ride along: F (Brave Reader, 2 h) and E's "many students pause here" line (30 min).
**Maths** comes in through D, the stuck-step finder, on Thursday afternoon **only if we are on schedule**. Otherwise it becomes a roadmap slide, and the content model already supports it.

### What we build from brief §6 (the core) vs. what we cut

| Build (core MVP) | Cut for the hackathon (roadmap) |
|---|---|
| Dwell trigger (inside A), quick check (1–2 questions), tutoring ladder (hint → simpler → worked example → practice), Hindi explanations, a minimal teacher dashboard, no negative labels | Voice input/read-aloud, doubt box (unless time allows, with a paid key), photo doubt, IVR, parent summary, multi-profile switching (one demo profile + nickname), prerequisite concept map, confusion heatmap visual (a simple per-paragraph bar instead), spaced revision, village goals |

---

## 4. Day-by-day plan (owner: You; CC = Claude Code)

Today is **Mon 7 Dec**. About 7–8 focused hours a day.

| Day | You | CC (you review) | End-of-day milestone |
|---|---|---|---|
| **Mon 7** | Approve this plan. Create the Gemini key, Vercel and Supabase accounts, and a GitHub repo. Draft the Science chapter (12 ¶) with Gemini and edit it. | Scaffold the repo on the internal disk. Reader screen renders the chapter from JSON. Deploy "hello" to Vercel. | Chapter readable on your phone through a live URL |
| **Tue 8** | Write 2 quick-check questions for ¶1–4 by hand (stub pack). Test the feel on your phone. | Event logger (Dexie), active-time tracking, baseline preset, struggle score, pause chips, quick check, ladder UI reading from the stub pack. | **Thin vertical slice:** read → pause → chips → quick check → help. All local. |
| **Wed 9** | Run pack generation and review the Hindi. Approve items in the review queue. | `generate-pack` script (Gemini JSON schema). Teacher review queue. Service worker precache. Outbox sync + `/api/sync` + Supabase tables. Online model update (A). | **Wi-Fi off: full ladder still works.** Sync flushes when back online. |
| **Thu 10** | Write 3 Maths worked examples (only if on track). Draft the pitch narrative. | Teacher dashboard (per-paragraph pauses, what helped). Synthetic class seed (labelled). "Tomorrow's 5 minutes" (G). "Why did the app pause?" panel. *Stretch:* Maths stuck-step finder (D). | Teacher view reflects the student's struggle |
| **Fri 11** | Low-end phone and Slow 4G test. Show it to 2–3 kids or a relative's child if you can (with parent consent). Note what confused them. | Brave Reader, "not alone" line, Hindi toggle polish, accessibility (font size, contrast), README with a **real vs simulated** table. | **FEATURE FREEZE 8 PM.** Bug fixes only after this. |
| **Sat 12** | AM: **testing slot** (real phone, offline, throttled, fresh install). PM: record the 3-minute demo video, make 3 pitch slides, write the submission text. | Fix bugs from testing only. Final deploy. Tag `v1.0`. | **Submitted by 9:30 PM IST** (12 h buffer) |
| **Sun 13** | Buffer. Fix only problems with the submission itself. | — | Deadline 9:30 AM |

**Cut order if behind** (cut from the top): D Maths slice → F Brave Reader → "why did the app pause?" panel (keep it as one line of text) → teacher review *UI* (approve in the JSON file by hand instead) → G falls back to a fixed template. **Never cut:** the A trigger + chips, the offline ladder, sync to the teacher view.

---

## 5. Architecture and data model

```
┌──────────────────────── PHONE (PWA, works offline) ─────────────────────────┐
│ Reader UI ──► Event logger ──► Dexie.events (raw, stays on phone)           │
│                    │                                                         │
│                    ▼                                                         │
│            Struggle engine (pure TS)  ◄── Dexie.model (per-child weights)    │
│            features → logistic score → pause chips → quick check → ladder    │
│                    │                          ▲                              │
│                    │                 Help pack JSON (approved, precached)    │
│                    ▼                                                         │
│            Dexie.progress ──► Dexie.outbox (aggregates only) ──► sync loop   │
│ Service worker: precaches app shell + chapter + help pack                    │
└──────────────────────────────────────────┬──────────────────────────────────┘
                                           │ HTTPS when online
┌──────────────────── VERCEL SERVERLESS ───▼──────────────────────────────────┐
│ POST /api/sync           idempotent ingest of paragraph stats                │
│ GET  /api/pack/:chapter  latest approved help pack (cached by the SW)        │
│ GET  /api/class/:code    teacher dashboard aggregates                        │
│ POST /api/teacher/plan   Gemini → "Tomorrow's 5 minutes" (aggregates only)   │
│ POST /api/review         approve/edit/reject help items                      │
│ (stretch) POST /api/ask  grounded doubt answer, paid key only                │
└───────────────┬────────────────────────────────────┬───────────────────────┘
                ▼                                    ▼
        Supabase Postgres                       Gemini API (key in env var only)
                                                ▲
          scripts/generate-pack.ts (build time) ┘ → drafts → review queue
```

### What runs where

| Where | What |
|---|---|
| **Browser only** | Reading, event logging, the struggle model and its training, quick checks, the full ladder from the approved pack, progress saving, the outbox |
| **Cloud** | Gemini calls (pack generation, teacher plan), shared class data, teacher review |
| **Cached (service worker)** | App shell (HTML/JS/CSS/fonts), chapter JSON, approved help pack, last dashboard response (teacher) |
| **Never leaves the phone** | Raw events, the per-child model weights, timing at second-level detail |

### Struggle detection

**Events logged** (`Dexie.events`): `para_enter`, `para_exit`, `scroll_back` (re-read), `visibility_hidden` / `visibility_visible`, `touch` (throttled to once every 5 s), `idle_start` (>45 s with no input), `chip` (reason), `qc_answer` (correct / chosen distractor), `hint_open`, `ladder_step`, `step_next` / `step_back` (Maths).

**Features per paragraph visit**
- `activeMs` = time with the page visible *and* input in the last 45 s (pocket and chore time removed)
- `dwellRatio` = activeMs ÷ expected time (words ÷ the child's words-per-minute baseline; a preset for the demo, labelled *simulated*)
- `rereads` = number of times scrolled back into this paragraph
- `skim` = dwellRatio < 0.3
- `recentWrong`, `recentHints` = over the last 3 paragraphs

**Score:** `p = σ(w0 + w1·log(dwellRatio) + w2·rereads + w3·skim + w4·recentWrong + w5·recentHints)`
Starting weights are set by hand (a sensible prior). If `p > 0.6` and no prompt appeared in the last 3 paragraphs, show the pause chips.

**Learning (on device):** each chip answer or quick-check result becomes a label: *busy* → 0, *hard word / didn't get it* → 1, quick check wrong → 1, right → 0.3 (weak). One small SGD step updates that child's weights in `Dexie.model`. The "why did the app pause?" panel lists the two features that contributed most, in plain words. **Honesty:** this is a real, working online model, but with no real student data it has not been validated. The UI and README say so.

### Data model

**On the phone (Dexie)**

| Table | Fields |
|---|---|
| `profile` | id (uuid), nickname, classCode, wpmBaseline, lang |
| `events` | id, sessionId, t, type, paraId, data |
| `model` | profileId, weights[6], nUpdates |
| `progress` | paraId, visits, triggered, chip, qcCorrect, resolvedBy, updatedAt |
| `outbox` | id (uuid), kind, payload, createdAt, attempts, nextTryAt |
| `pack` | chapterId, version, items |

**On the server (Supabase)**

| Table | Fields |
|---|---|
| `classes` | code (PK), label, created_at |
| `students` | id (uuid, pseudonymous), class_code, nickname, simulated bool |
| `para_stats` | id (client uuid, PK, so writes are idempotent), student_id, chapter_id, para_id, day, active_bucket (`<1m`/`1–3m`/`>3m`), triggered, chip, qc_correct, resolved_by, simulated |
| `help_items` | id, chapter_id, para_id, kind (hint/simple/example/qc/practice), lang, body jsonb, status (draft/approved/rejected), updated_at |
| `teacher_plans` | id, class_code, chapter_id, para_id, body, created_at |

### How the sync queue works
1. Every progress change writes a `para_stats` record to `outbox`, with a client-generated uuid.
2. The sync loop runs on the `online` event, when the app comes back into focus, and every 30 s while online. It POSTs up to 50 items to `/api/sync`.
3. The server **upserts by id**, so retries never create duplicates, and returns the ids it accepted. The client deletes those from `outbox`.
4. On failure: `attempts++`, then back off for 30 s → 2 m → 10 m (capped). The UI shows a small "3 updates waiting ⟳" badge, never an error.
5. The help pack syncs the other way: `GET /api/pack/:chapter?since=version`. If it fails, the bundled pack is used.

### Gemini usage
- Calls happen **server-side only**. The key lives in a Vercel env var and `.env.local` (gitignored).
- Pack generation: one call per paragraph, with JSON output defined by a `responseSchema` and low temperature. The prompt contains **only** that paragraph, its neighbours and the chapter's concept list. Retrieval is simply looking up the paragraph by id; with 12 paragraphs we don't need a vector database.
- Teacher plan: the prompt contains anonymous counts plus the approved items for that paragraph. No names.

### Repo layout
```
samjho/
  app/            React PWA (src/reader, src/engine, src/teacher, src/db)
  api/            Vercel functions
  content/        chapters/*.json, packs/*.json
  scripts/        generate-pack.ts, seed-simulated-class.ts
  README.md       includes the "real vs simulated" table
  PLAN.md
```

---

## 6. Demo script (about 3 min)

Setup: laptop with the phone screen mirrored (scrcpy) or Chrome device mode, plus a second tab with the teacher view. The **Wi-Fi switch must be visible** on screen.

| Time | Screen | Say |
|---|---|---|
| 0:00–0:20 | Title card, then a photo of a shared phone | "Riya, 12, studies science on her mother's phone. When she gets stuck on a page, nobody notices. ChatGPT can't either: it waits for her to ask, and she doesn't know what to ask." |
| 0:20–0:40 | Student app: nickname, chapter, small "Baseline: simulated preset" tag | "Samjho is a reading-first tutor. No chat box. It watches *how* she reads, on the phone itself." |
| 0:40–1:10 | Linger on ¶4 (photosynthesis) → a gentle card: *"Taking a moment? 🌱"* → tap **"I didn't get the idea"** → quick check → pick "plants take food from soil" → a simpler explanation in **Hindi** with a "✓ Teacher-approved" badge | "It doesn't assume she's stuck; it asks. Her wrong answer tells us *which* misconception she has, and the explanation targets it." |
| 1:10–1:45 | **Turn Wi-Fi OFF** on screen. Read ¶5, take a quick check, get a hint, all working. Reload the page: it still loads. Badge: "3 updates waiting" | "Village signal drops. Everything keeps working: reading, checks, the whole help ladder. Progress is saved on the phone." |
| 1:45–2:05 | Open "Why did the app pause?" → "2.4× your usual time · re-read twice · 3 min phone-down ignored". Show the model update counter. | "This is our AI: a small model on her phone that learns *her*. Each tap teaches it the difference between 'busy' and 'stuck'. No raw data leaves the phone." |
| 2:05–2:15 | **Wi-Fi ON**: badge goes 3 → 0 | "Back online, only summaries sync." |
| 2:15–2:45 | Teacher view (banner: "Class data simulated, except Riya"): ¶4 shows the most pauses and "the analogy helped most". Tap **Tomorrow's 5 minutes** → Gemini writes a 5-minute leaf-and-sunlight activity. Glimpse the review queue → approve one AI-drafted explanation. | "The teacher doesn't get a spreadsheet; she gets tomorrow's first five minutes. Every explanation the kids see was drafted by AI and signed off by a teacher." |
| 2:45–3:00 | Closing card | "ChatGPT waits for a child to ask. Samjho notices when they can't. Next: a 2-week pilot with one school class. What's real and what's simulated is in our README." |

---

## 7. Real vs simulated (goes into the README and the pitch)

| Real | Simulated / not yet validated |
|---|---|
| Event logging, active-time tracking, the struggle score, on-device model updates, pause chips | The child's reading baseline (a preset) and the starting model weights (hand-set) |
| Offline reading, quick checks and help ladder; the sync queue | The teacher dashboard's other students (seeded, flagged `simulated`) |
| Gemini-generated help pack, reviewed by us; Gemini teacher plan | "Teacher approval" in the demo is done by us, not a real teacher |
| | No claim of learning gains: we have no study data yet |

## 8. Path to a pilot
1. **Pilot:** 1 class (about 30 students) at a partner school or NGO for 2 weeks, 1 chapter, on shared phones.
2. **Measures:** how often a prompt was a false alarm (the share of "busy" chip answers), whether quick-check accuracy rises after help, what share of teachers open "Tomorrow's 5 minutes", and offline usage share.
3. **Cost story:** help packs are generated once per chapter, so most help costs no AI calls at all. Live AI calls are rare, which makes the cost per student very low. Schools, NGOs or CSR funds pay per class.
4. **Then:** more chapters and languages via the same pack pipeline, Progress QR (C), book-companion mode (I), and an on-device small model.

---

**Next step:** reply "approved" (or tell me what to change). I'll then scaffold the repo on your internal disk and build Tuesday's thin slice first.
