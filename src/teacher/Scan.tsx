import { useEffect, useRef, useState } from 'react';
import { decodeProgress, type DecodedProgress } from '../qr';
import type { ParaStat } from '../types';
import { Button, Card } from '../components/ui';

// Teacher side of the progress QR: scan a child's codes with the camera, then upload them through the same
// /api/sync the child's phone would have used. If the teacher's phone is offline too, the scan waits on this
// phone and uploads later.

const QUEUE_KEY = 'samjho.scanQueue';
type Upload = { student: DecodedProgress['student']; records: ParaStat[] };
type Pending = { student: DecodedProgress['student']; total: number; parts: Record<number, ParaStat[]> };
type Done = { nickname: string; classCode: string; parts: number; state: 'saved' | 'queued' };

const loadQueue = (): Upload[] => JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]') as Upload[];
const saveQueue = (q: Upload[]) => localStorage.setItem(QUEUE_KEY, JSON.stringify(q));

async function upload(u: Upload) {
  for (let i = 0; i < u.records.length || i === 0; i += 100) {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ student: u.student, records: u.records.slice(i, i + 100) }),
    });
    if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `HTTP ${res.status}`);
  }
}

/** Upload anything scanned while offline. Returns how many children are still waiting. */
async function drainQueue(): Promise<number> {
  const q = loadQueue();
  const left: Upload[] = [];
  for (const u of q)
    try {
      await upload(u);
    } catch {
      left.push(u);
    }
  saveQueue(left);
  return left.length;
}

type Detector = (source: HTMLVideoElement, canvas: HTMLCanvasElement) => Promise<string | null>;

async function makeDetector(): Promise<Detector> {
  // Native detector where the browser has one (Chrome on Android); otherwise jsQR, loaded only here.
  const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
  if (BD) {
    try {
      const d = new BD({ formats: ['qr_code'] });
      return async (video) => (await d.detect(video))[0]?.rawValue ?? null;
    } catch {
      /* fall through to jsQR */
    }
  }
  const { default: jsQR } = await import('jsqr');
  return async (video, canvas) => {
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return null;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);
    return jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })?.data ?? null;
  };
}

export function ScanView({ classCode }: { classCode: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [done, setDone] = useState<Done[]>([]);
  const [waiting, setWaiting] = useState(() => loadQueue().length);
  const [paste, setPaste] = useState('');
  const pendingRef = useRef<Pending | null>(null);
  pendingRef.current = pending;

  useEffect(() => {
    const retry = () => void drainQueue().then(setWaiting);
    retry();
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, []);

  const finish = async (p: Pending) => {
    const u: Upload = { student: p.student, records: Object.values(p.parts).flat() };
    const base = { nickname: p.student.nickname, classCode: p.student.classCode, parts: u.records.length };
    setPending(null);
    try {
      await upload(u);
      setDone((d) => [{ ...base, state: 'saved' }, ...d]);
    } catch {
      saveQueue([...loadQueue(), u]);
      setWaiting(loadQueue().length);
      setDone((d) => [{ ...base, state: 'queued' }, ...d]);
    }
  };

  /** Feed one scanned text. Returns a message for the paste box. */
  const accept = (text: string): string => {
    let d: DecodedProgress;
    try {
      d = decodeProgress(text);
    } catch {
      return 'That is not a Samjho progress code.';
    }
    const cur = pendingRef.current;
    const p: Pending = cur && cur.student.id === d.student.id && cur.total === d.total ? { ...cur, parts: { ...cur.parts } } : { student: d.student, total: d.total, parts: {} };
    if (p.parts[d.part]) return '';
    p.parts[d.part] = d.stats;
    navigator.vibrate?.(60);
    if (Object.keys(p.parts).length === p.total) void finish(p);
    else setPending(p);
    pendingRef.current = p;
    return '';
  };

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null;
    let stopped = false;
    let last = '';
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        const v = videoRef.current;
        if (!v || stopped) return;
        v.srcObject = stream;
        await v.play();
        const detect = await makeDetector();
        while (!stopped) {
          const text = await detect(v, canvasRef.current!).catch(() => null);
          if (text && text !== last) {
            last = text;
            accept(text);
          }
          await new Promise((r) => setTimeout(r, 200));
        }
      } catch (e) {
        setErr(e instanceof Error && e.name === 'NotAllowedError' ? 'Camera permission was refused. Allow the camera for this site and try again.' : 'Could not open the camera.');
        setOn(false);
      }
    })();
    return () => {
      stopped = true;
      stream?.getTracks().forEach((tr) => tr.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  return (
    <div className="grid gap-4">
      <Card>
        <h2 className="font-bold">Scan a student’s progress QR</h2>
        <p className="text-sm text-stone-600">
          For children whose phones have no internet. On their phone: Menu → “Show progress to teacher”. Hold your camera over the code. Some children have more than one
          code; scan each one.
        </p>
        <div className="mt-3">
          {on ? (
            <div className="relative overflow-hidden rounded-xl bg-black">
              <video ref={videoRef} className="block aspect-square w-full max-w-sm object-cover" muted playsInline />
              <Button className="absolute bottom-2 right-2" variant="ghost" onClick={() => setOn(false)}>
                Stop camera
              </Button>
            </div>
          ) : (
            <Button
              onClick={() => {
                setErr('');
                setOn(true);
              }}
            >
              📷 Start camera
            </Button>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
        {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
        {pending && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 font-semibold text-amber-900" role="status">
            {pending.student.nickname}: got {Object.keys(pending.parts).length} of {pending.total} codes. Ask them to show the next one.
          </p>
        )}
        {waiting > 0 && (
          <p className="mt-3 rounded-xl bg-stone-100 p-3 text-sm" role="status">
            {waiting} scan{waiting > 1 ? 's' : ''} saved on this phone. They upload when you are online.
          </p>
        )}
        {done.length > 0 && (
          <ul className="mt-3 grid gap-1">
            {done.map((d, i) => (
              <li key={i} className="rounded-xl bg-leaf-50 px-3 py-2 text-sm text-leaf-900">
                {d.state === 'saved' ? '✓' : '⏳'} {d.nickname}: {d.parts} part{d.parts === 1 ? '' : 's'} {d.state === 'saved' ? 'saved' : 'waiting for internet'}
                {d.classCode !== classCode && <span className="text-amber-800"> (their class code is {d.classCode}, not {classCode})</span>}
              </li>
            ))}
          </ul>
        )}
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-stone-500">No camera? Paste the code text</summary>
          <textarea
            aria-label="Code text"
            className="mt-2 min-h-20 w-full rounded-xl border border-stone-300 p-2 font-mono text-xs"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
          />
          <Button
            className="mt-2"
            variant="soft"
            onClick={() => {
              const msg = accept(paste);
              setErr(msg);
              if (!msg) setPaste('');
            }}
          >
            Add code
          </Button>
        </details>
      </Card>
    </div>
  );
}
