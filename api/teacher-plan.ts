import { getStore } from './_lib/store.js';
import { bad, CLASS_RE, json, readJson, requireTeacher, validChapter, safe } from './_lib/http.js';
import { geminiPlan, type PlanJson } from './_lib/gemini.js';
import { chapters } from '../content/index.js';
import { aggregate, HELP_LABEL } from '../src/aggregate.js';

// POST { code, chapter, paraId } (teacher) → { plan, source: 'gemini' | 'template', counts }
// The prompt holds only the paragraph, the approved help items and anonymous counts. Never names.
export const POST = safe(async (req: Request) => {
  const denied = requireTeacher(req);
  if (denied) return denied;
  const b = await readJson<{ code?: unknown; chapter?: unknown; paraId?: unknown }>(req);
  const code = typeof b?.code === 'string' ? b.code.toUpperCase() : '';
  if (!CLASS_RE.test(code)) return bad('bad class code');
  if (!validChapter(b?.chapter) || !chapters[b.chapter]) return bad('bad chapter');
  const chapter = chapters[b.chapter];
  const para = chapter.paras.find((p) => p.id === b?.paraId);
  if (!para) return bad('bad paragraph');

  const store = getStore();
  const [{ students, stats }, review] = await Promise.all([store.listClass(code), store.getReview(chapter.id)]);
  const agg = aggregate(chapter, students, stats).paras.find((p) => p.paraId === para.id)!;
  const mis = agg.topMis ? chapter.misconceptions[agg.topMis] : null;
  const help = agg.topHelp ? HELP_LABEL[agg.topHelp] : null;
  const simple = review[`${para.id}:simple`]?.body ?? para.simple;
  const example = review[`${para.id}:example`]?.body ?? para.example;

  const counts = {
    readers: agg.readers,
    paused: agg.paused,
    didntGetIdea: agg.chips.idea,
    hardWord: agg.chips.word,
    qcRight: agg.qcRight,
    qcAsked: agg.qcAsked,
    topMisconception: mis?.label ?? null,
    topMisconceptionCount: agg.topMis ? agg.mis[agg.topMis] : 0,
    helpedMost: help,
  };

  const maths = chapter.subject === 'Maths';
  const things = maths ? 'chalk, the blackboard, small stones or seeds for counting, sticks' : 'leaves, water, chalk, a glass, sunlight';
  const prompt = `You help a Grade ${chapter.grade} ${chapter.subject} teacher in a rural Indian government school.
Write ONE 5-minute starter activity for the start of tomorrow's class that re-teaches the idea below.
Rules: use only things found in a village classroom or home (${things}). No worksheets, no projector, no phones.${maths ? '\nThis part is one step of a worked example. Use new numbers in the activity, and have children say why the step works, not just do it.' : ''}
Keep each step to one or two short sentences a teacher can read aloud. Address the misconception directly if one is given.
Never label or single out students. Steps should be doable with 30-40 children.

${maths ? 'STEP' : 'PARAGRAPH'} ${para.n}: "${para.title.en}"
${para.problem ? `Problem: ${para.problem.en}\nWorking so far: ${(para.work ?? []).map((w) => (typeof w === 'string' ? w : w.en)).join(' | ')}\n` : ''}${para.text.en}

WHAT THE CLASS DID (anonymous counts):
- ${counts.readers} students read this part; the app checked in with ${counts.paused}.
- ${counts.didntGetIdea} said "I didn't get the idea", ${counts.hardWord} said "a word was hard".
- Quick check: ${counts.qcRight} of ${counts.qcAsked} right.
${mis ? `- Most common wrong idea (${counts.topMisconceptionCount} students): ${mis.label}.` : ''}
${help ? `- What helped most in the app: ${help}.` : ''}

TEACHER-REVIEWED EXPLANATIONS YOU MAY REUSE:
- Simple: ${simple.en}
- Example: ${example.en}

Return JSON: title, minutes (5), materials, steps (3-5), checkQuestion (one question to ask the class at the end).`;

  const ai = await geminiPlan(prompt);
  if (ai) return json({ plan: ai, source: 'gemini', counts });

  const template: PlanJson = {
    title: `5-minute starter: ${para.title.en}`,
    minutes: 5,
    materials: maths ? ['Blackboard and chalk', 'A handful of small stones or seeds'] : ['A few leaves from outside', 'Blackboard and chalk'],
    steps: [
      `Ask the class: "${para.qc[0].q.en}" Read the options aloud and take a show of hands for each.`,
      mis
        ? `Several students picked an answer showing this idea: ${mis.label.toLowerCase()}. Say: "${mis.fix.en}"`
        : maths
          ? `Work the step on the board together: ${para.title.en.split(': ').pop()}. Ask a child to say why it works.`
          : `Read paragraph ${para.n} aloud together, slowly.`,
      `Explain it this way: ${help === HELP_LABEL.example || !help ? example.en : simple.en}`,
      'In pairs, each child explains the idea to their partner in their own words (1 minute).',
    ],
    checkQuestion: para.practice.q.en,
  };
  return json({ plan: template, source: 'template', counts });
});
