import { useEffect, useMemo, useState } from 'react';
import type { Chapter, ItemKind, L, ParaStat, ReviewMap, StudentRow } from '../types';
import { ITEM_KINDS } from '../types';
import { aggregate, HELP_LABEL, type ParaAgg } from '../aggregate';
import { Button, Card } from '../components/ui';

type Auth = { code: string; key: string };
type ClassData = { students: StudentRow[]; stats: ParaStat[]; store: string; ephemeral: boolean };
type Plan = { title: string; minutes: number; materials: string[]; steps: string[]; checkQuestion: string };

const AUTH_KEY = 'samjho.teacher';

async function api<T>(auth: Auth, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { 'x-teacher-key': auth.key, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `HTTP ${res.status}`);
  return data as T;
}

export default function Teacher({ chapter }: { chapter: Chapter }) {
  const [auth, setAuth] = useState<Auth | null>(() => {
    const s = sessionStorage.getItem(AUTH_KEY);
    return s ? (JSON.parse(s) as Auth) : null;
  });
  const [tab, setTab] = useState<'class' | 'review' | 'share'>('class');

  if (!auth)
    return (
      <Login
        onLogin={(a) => {
          sessionStorage.setItem(AUTH_KEY, JSON.stringify(a));
          setAuth(a);
        }}
      />
    );

  return (
    <div className="min-h-dvh bg-stone-50">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex-1">
            <div className="text-lg font-extrabold text-leaf-800">Samjho · Teacher</div>
            <div className="text-xs text-stone-500">
              Class {auth.code} · {chapter.title.en}
            </div>
          </div>
          <nav className="flex gap-1 rounded-xl bg-stone-100 p-1 text-sm">
            {(['class', 'review', 'share'] as const).map((k) => (
              <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 font-semibold ${tab === k ? 'bg-white shadow-sm' : 'text-stone-600'}`}>
                {k === 'class' ? 'Class' : k === 'review' ? 'Review help' : 'Share'}
              </button>
            ))}
          </nav>
          <button
            className="text-sm text-stone-500 underline"
            onClick={() => {
              sessionStorage.removeItem(AUTH_KEY);
              setAuth(null);
            }}
          >
            Sign out
          </button>
          <a className="text-sm text-stone-500 underline" href="#/">
            Student app
          </a>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4">
        {tab === 'class' && <ClassView auth={auth} chapter={chapter} />}
        {tab === 'review' && <ReviewView auth={auth} chapter={chapter} />}
        {tab === 'share' && <ShareView code={auth.code} />}
      </main>
    </div>
  );
}

function Login({ onLogin }: { onLogin: (a: Auth) => void }) {
  const [code, setCode] = useState(localStorage.getItem('samjho.lastClass') ?? 'DEMO7');
  const [key, setKey] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-sm px-5 py-14">
      <h1 className="text-2xl font-extrabold text-leaf-800">Samjho · Teacher</h1>
      <p className="mt-1 text-stone-600">See where your class got stuck, and what to reteach tomorrow.</p>
      <form
        className="mt-6 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr('');
          const a = { code: code.toUpperCase(), key };
          try {
            await api(a, `/api/class?code=${encodeURIComponent(a.code)}`);
            onLogin(a);
          } catch (e) {
            setErr(e instanceof Error ? e.message : 'failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block">
          <span className="font-semibold">Class code</span>
          <input className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 px-4 uppercase" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))} />
        </label>
        <label className="block">
          <span className="font-semibold">Teacher passcode</span>
          <input type="password" className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 px-4" value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <Button className="w-full" disabled={busy || !key}>
          {busy ? 'Checking…' : 'Open dashboard'}
        </Button>
      </form>
      <a className="mt-8 block text-center text-sm text-stone-500 underline" href="#/">
        ← Student app
      </a>
    </div>
  );
}

function ClassView({ auth, chapter }: { auth: Auth; chapter: Chapter }) {
  const [data, setData] = useState<ClassData | null>(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const cacheKey = `samjho.class.${auth.code}`;

  const load = async () => {
    setErr('');
    try {
      const d = await api<ClassData>(auth, `/api/class?code=${encodeURIComponent(auth.code)}`);
      setData(d);
      localStorage.setItem(cacheKey, JSON.stringify(d));
    } catch (e) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) setData(JSON.parse(cached) as ClassData);
      setErr(`${e instanceof Error ? e.message : 'failed'}${cached ? ' (showing last saved data)' : ''}`);
    }
  };
  useEffect(() => {
    void load();
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.code]);

  const agg = useMemo(() => (data ? aggregate(chapter, data.students, data.stats) : null), [data, chapter]);

  const seed = async (action: 'seed' | 'clear') => {
    try {
      await api(auth, '/api/seed', { code: auth.code, action });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'failed');
    }
  };

  if (!agg) return <p className="p-4 text-stone-500">{err || 'Loading…'}</p>;
  const maxPaused = Math.max(1, ...agg.paras.map((p) => p.paused));
  const hardest = [...agg.paras].sort((a, b) => b.paused - a.paused)[0];
  const selected = agg.paras.find((p) => p.paraId === (sel ?? hardest?.paraId));

  return (
    <div className="space-y-4">
      {agg.anySimulated && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          ⚠ This class includes <b>simulated students</b> (sample data). Real students are marked “real” below.{' '}
          <button className="underline" onClick={() => seed('clear')}>
            Remove sample data
          </button>
        </div>
      )}
      {data?.ephemeral && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
          Storage is temporary on this server (no Supabase configured). Data can disappear. See README → Deploy.
        </div>
      )}
      {err && <p className="text-sm text-red-700">{err}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <div className="text-3xl font-bold">{agg.students.length}</div>
          <div className="text-sm text-stone-600">students</div>
        </Card>
        <Card>
          <div className="text-3xl font-bold">{agg.paras.reduce((s, p) => s + p.paused, 0)}</div>
          <div className="text-sm text-stone-600">times the app checked in</div>
        </Card>
        <Card>
          <div className="text-3xl font-bold">{hardest && hardest.paused ? `Part ${hardest.n}` : '–'}</div>
          <div className="text-sm text-stone-600">where most students paused</div>
        </Card>
      </div>

      {agg.students.length === 0 && (
        <Card>
          <p>No students yet. Share the student link (Share tab), or</p>
          <Button className="mt-3" variant="soft" onClick={() => seed('seed')}>
            Load a sample class (simulated)
          </Button>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <h2 className="font-bold">Where the class paused</h2>
          <p className="text-xs text-stone-500">Tap a part for details</p>
          <div className="mt-3 space-y-1.5">
            {agg.paras.map((p) => {
              const para = chapter.paras.find((x) => x.id === p.paraId)!;
              return (
                <button
                  key={p.paraId}
                  onClick={() => setSel(p.paraId)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${selected?.paraId === p.paraId ? 'bg-leaf-50 ring-1 ring-leaf-300' : 'hover:bg-stone-50'}`}
                >
                  <span className="w-6 text-stone-500">{p.n}</span>
                  <span className="w-40 shrink-0 truncate sm:w-56">{para.title.en}</span>
                  <span className="relative h-3 flex-1 rounded bg-stone-100">
                    <span className="absolute inset-y-0 left-0 rounded bg-amber-400" style={{ width: `${(p.paused / maxPaused) * 100}%` }} />
                  </span>
                  <span className="w-16 text-right tabular-nums text-stone-600">
                    {p.paused}/{p.readers}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-stone-500">Bar = students the app checked in with ÷ students who read that part.</p>
        </Card>

        {selected && <ParaDetail key={selected.paraId} auth={auth} chapter={chapter} agg={selected} />}
      </div>

      {agg.students.length > 0 && (
        <Card>
          <h2 className="font-bold">Students</h2>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-stone-500">
                <tr>
                  <th className="py-1 pr-3">Name</th>
                  <th className="py-1 pr-3">Parts read</th>
                  <th className="py-1 pr-3">Worked through help on</th>
                  <th className="py-1">Last active</th>
                </tr>
              </thead>
              <tbody>
                {[...agg.students]
                  .sort((a, b) => Number(a.simulated) - Number(b.simulated) || a.nickname.localeCompare(b.nickname))
                  .map((s) => (
                    <tr key={s.id} className="border-t border-stone-100">
                      <td className="py-1.5 pr-3">
                        {s.nickname}{' '}
                        {s.simulated ? (
                          <span className="rounded bg-stone-100 px-1 text-xs text-stone-500">sim</span>
                        ) : (
                          <span className="rounded bg-leaf-100 px-1 text-xs text-leaf-800">real</span>
                        )}
                      </td>
                      <td className="py-1.5 pr-3 tabular-nums">
                        {s.read}/{chapter.paras.length}
                      </td>
                      <td className="py-1.5 pr-3">{s.helpedOn.length ? s.helpedOn.map((n) => `Part ${n}`).join(', ') : '–'}</td>
                      <td className="py-1.5 text-stone-500">{s.lastDay ?? '–'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {!agg.anySimulated && (
            <button className="mt-3 text-xs text-stone-500 underline" onClick={() => seed('seed')}>
              Add sample students (simulated) for a demo
            </button>
          )}
        </Card>
      )}
    </div>
  );
}

function ParaDetail({ auth, chapter, agg }: { auth: Auth; chapter: Chapter; agg: ParaAgg }) {
  const para = chapter.paras.find((p) => p.id === agg.paraId)!;
  const [plan, setPlan] = useState<{ plan: Plan; source: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const misList = Object.entries(agg.mis).sort((a, b) => b[1] - a[1]);
  const helpList = (Object.entries(agg.resolved) as [keyof typeof HELP_LABEL, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);

  const makePlan = async () => {
    setBusy(true);
    setErr('');
    try {
      setPlan(await api(auth, '/api/teacher-plan', { code: auth.code, chapter: chapter.id, paraId: para.id }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <p className="text-xs font-semibold text-stone-500">PART {para.n}</p>
      <h2 className="font-bold">{para.title.en}</h2>
      <p className="mt-1 line-clamp-3 text-sm text-stone-600">{para.text.en}</p>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-stone-500">Didn’t get idea</dt>
          <dd className="text-xl font-bold">{agg.chips.idea}</dd>
        </div>
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-stone-500">Hard word</dt>
          <dd className="text-xl font-bold">{agg.chips.word}</dd>
        </div>
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-stone-500">Was busy</dt>
          <dd className="text-xl font-bold">{agg.chips.busy}</dd>
        </div>
      </dl>
      <p className="mt-2 text-sm">
        Quick check: <b>{agg.qcRight}</b> of {agg.qcAsked} right
      </p>

      {misList.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-semibold">Common wrong ideas</p>
          <ul className="mt-1 space-y-1 text-sm">
            {misList.map(([m, n]) => (
              <li key={m} className="flex justify-between gap-2 rounded bg-amber-50 px-2 py-1">
                <span>{chapter.misconceptions[m]?.label ?? m}</span>
                <b>{n}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
      {helpList.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-semibold">What helped</p>
          <ul className="mt-1 space-y-1 text-sm">
            {helpList.map(([k, n]) => (
              <li key={k} className="flex justify-between gap-2 rounded bg-leaf-50 px-2 py-1">
                <span>{HELP_LABEL[k]}</span>
                <b>{n}</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button className="mt-4 w-full" onClick={makePlan} disabled={busy}>
        {busy ? 'Writing…' : plan ? '↻ Write another' : '✨ Tomorrow’s 5 minutes'}
      </Button>
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
      {plan && (
        <div className="mt-3 rounded-xl border border-leaf-200 bg-leaf-50 p-3 text-sm">
          <p className="font-bold">{plan.plan.title}</p>
          {plan.plan.materials.length > 0 && <p className="mt-1 text-stone-600">You need: {plan.plan.materials.join(', ')}</p>}
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {plan.plan.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <p className="mt-2">
            <b>Check:</b> {plan.plan.checkQuestion}
          </p>
          <p className="mt-2 text-xs text-stone-500">
            {plan.source === 'gemini'
              ? 'Written by Gemini from anonymous class counts and the reviewed help text. No student names were sent.'
              : 'Built from a fixed template (no Gemini key set on the server).'}
          </p>
        </div>
      )}
    </Card>
  );
}

const KIND_LABEL: Record<ItemKind, string> = { hint: 'Hint', simple: 'Simpler explanation', example: 'Real-life example', qc: 'Quick-check questions', practice: 'Practice question' };

function ReviewView({ auth, chapter }: { auth: Auth; chapter: Chapter }) {
  const [review, setReview] = useState<ReviewMap | null>(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<string>(chapter.paras[0].id);

  useEffect(() => {
    fetch(`/api/pack?chapter=${chapter.id}`)
      .then((r) => r.json())
      .then((d: { review: ReviewMap }) => setReview(d.review))
      .catch(() => setErr('Could not load review state'));
  }, [chapter.id]);

  const set = async (paraId: string, kind: ItemKind, status: 'approved' | 'rejected' | 'draft', body?: L) => {
    setErr('');
    try {
      const d = await api<{ review: ReviewMap }>(auth, '/api/review', { chapter: chapter.id, paraId, kind, status, body });
      setReview(d.review);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'failed');
    }
  };

  if (!review) return <p className="p-4 text-stone-500">{err || 'Loading…'}</p>;
  const total = chapter.paras.length * ITEM_KINDS.length;
  const approved = Object.values(review).filter((r) => r.status === 'approved').length;

  return (
    <div className="space-y-3">
      <Card>
        <p className="font-semibold">
          {approved} of {total} help items approved
        </p>
        <p className="text-sm text-stone-600">
          AI drafted every hint, explanation and question. Students see “✓ Teacher-approved” only on what you approve. Rejected items are hidden from students.
        </p>
        {err && <p className="mt-1 text-sm text-red-700">{err}</p>}
      </Card>
      {chapter.paras.map((p) => {
        const nApproved = ITEM_KINDS.filter((k) => review[`${p.id}:${k}`]?.status === 'approved').length;
        return (
          <Card key={p.id}>
            <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(open === p.id ? '' : p.id)}>
              <span className="font-semibold">
                {p.n}. {p.title.en}
              </span>
              <span className={`text-sm ${nApproved === ITEM_KINDS.length ? 'text-leaf-700' : 'text-stone-500'}`}>
                {nApproved}/{ITEM_KINDS.length} ✓
              </span>
            </button>
            {open === p.id && (
              <div className="mt-3 space-y-3">
                <Button
                  variant="soft"
                  className="w-full"
                  onClick={async () => {
                    for (const k of ITEM_KINDS) if (review[`${p.id}:${k}`]?.status !== 'approved') await set(p.id, k, 'approved');
                  }}
                >
                  Approve everything in this part
                </Button>
                {ITEM_KINDS.map((k) => (
                  <ReviewItem key={k} chapter={chapter} paraId={p.id} kind={k} entry={review[`${p.id}:${k}`]} onSet={set} />
                ))}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function ReviewItem({
  chapter,
  paraId,
  kind,
  entry,
  onSet,
}: {
  chapter: Chapter;
  paraId: string;
  kind: ItemKind;
  entry: ReviewMap[string] | undefined;
  onSet: (paraId: string, kind: ItemKind, status: 'approved' | 'rejected' | 'draft', body?: L) => Promise<void>;
}) {
  const para = chapter.paras.find((p) => p.id === paraId)!;
  const status = entry?.status ?? 'draft';
  const editable = kind === 'hint' || kind === 'simple' || kind === 'example';
  const current: L | null = editable ? (entry?.body ?? para[kind]) : null;
  const [editing, setEditing] = useState(false);
  const [en, setEn] = useState(current?.en ?? '');
  const [hi, setHi] = useState(current?.hi ?? '');

  return (
    <div className="rounded-xl border border-stone-200 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{KIND_LABEL[kind]}</p>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            status === 'approved' ? 'bg-leaf-100 text-leaf-800' : status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-stone-100 text-stone-600'
          }`}
        >
          {status}
          {entry?.body ? ' · edited' : ''}
        </span>
      </div>

      {editable && !editing && (
        <div className="mt-1 space-y-1 text-sm">
          <p>{current!.en}</p>
          <p className="text-stone-600">{current!.hi}</p>
        </div>
      )}
      {editable && editing && (
        <div className="mt-2 space-y-2">
          <textarea className="w-full rounded-lg border border-stone-300 p-2 text-sm" rows={3} value={en} onChange={(e) => setEn(e.target.value)} />
          <textarea className="w-full rounded-lg border border-stone-300 p-2 text-sm" rows={3} value={hi} onChange={(e) => setHi(e.target.value)} />
        </div>
      )}
      {(kind === 'qc' || kind === 'practice') && (
        <div className="mt-1 space-y-2 text-sm">
          {(kind === 'qc' ? para.qc : [para.practice]).map((q) => (
            <div key={q.id}>
              <p className="font-medium">{q.q.en}</p>
              <ul className="ml-4 list-disc">
                {q.options.map((o, i) => (
                  <li key={i} className={o.correct ? 'text-leaf-800' : ''}>
                    {o.t.en} {o.correct ? '✓' : ''}
                    {o.mis && <span className="text-xs text-amber-700"> (wrong idea: {chapter.misconceptions[o.mis]?.label})</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        {editing ? (
          <>
            <Button
              className="min-h-9 py-1 text-sm"
              onClick={async () => {
                await onSet(paraId, kind, 'approved', { en, hi });
                setEditing(false);
              }}
            >
              Save & approve
            </Button>
            <Button variant="ghost" className="min-h-9 py-1 text-sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            {status !== 'approved' && (
              <Button className="min-h-9 py-1 text-sm" onClick={() => onSet(paraId, kind, 'approved')}>
                Approve
              </Button>
            )}
            {editable && (
              <Button variant="ghost" className="min-h-9 py-1 text-sm" onClick={() => setEditing(true)}>
                Edit
              </Button>
            )}
            {status !== 'rejected' && (
              <Button variant="danger" className="min-h-9 py-1 text-sm" onClick={() => onSet(paraId, kind, 'rejected')}>
                Reject
              </Button>
            )}
            {status !== 'draft' && (
              <Button variant="ghost" className="min-h-9 py-1 text-sm" onClick={() => onSet(paraId, kind, 'draft')}>
                Back to draft
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ShareView({ code }: { code: string }) {
  const link = `${location.origin}/?class=${encodeURIComponent(code)}`;
  const [copied, setCopied] = useState(false);
  return (
    <Card>
      <h2 className="font-bold">Give this link to your students</h2>
      <p className="mt-1 text-sm text-stone-600">
        They open it once on any Android phone, type a nickname, and the class code fills in by itself. After the first visit it works without internet. On Chrome,
        “Add to Home screen” installs it like an app.
      </p>
      <div className="mt-3 flex gap-2">
        <input readOnly className="min-h-12 flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 text-sm" value={link} onFocus={(e) => e.target.select()} />
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
            } catch {
              /* clipboard blocked: the field is selectable */
            }
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <a
        className="mt-3 inline-block text-sm text-leaf-800 underline"
        href={`https://wa.me/?text=${encodeURIComponent(`Open this on your phone to read the science chapter with Samjho: ${link}`)}`}
        target="_blank"
        rel="noreferrer"
      >
        Share on WhatsApp
      </a>
    </Card>
  );
}
