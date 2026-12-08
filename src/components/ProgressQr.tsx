import { useEffect, useState } from 'react';
import { db, type Profile } from '../db';
import { t } from '../i18n';
import { useLive } from '../hooks';
import { encodeProgress } from '../qr';
import { toStat } from '../sync';
import { Button, Sheet } from './ui';

// Zero-data sync: the phone shows its part summaries as QR codes, and the teacher's phone scans them.
// Same content as /api/sync, so the same consent switch ("share with my teacher") applies.

type Matrix = boolean[][];

export function ProgressQr({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const lang = profile.lang;
  const codes = useLive(
    async () => {
      const rows = (await db.progress.where('profileId').equals(profile.id).toArray()).filter((r) => r.visits > 0);
      return rows.length ? encodeProgress(profile, rows.map((r) => toStat(r, profile))) : [];
    },
    [profile.id, profile.nickname, profile.classCode],
    null as string[] | null,
  );
  const [i, setI] = useState(0);
  const [matrix, setMatrix] = useState<Matrix | null>(null);
  const code = codes?.[Math.min(i, codes.length - 1)];

  useEffect(() => {
    if (!code) return;
    let live = true;
    // Loaded only when a child opens this sheet, so the main bundle stays small. Precached for offline use.
    void import('qrcode-generator').then(({ default: qrcode }) => {
      const qr = qrcode(0, 'M');
      qr.addData(code);
      qr.make();
      const n = qr.getModuleCount();
      if (live) setMatrix(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c))));
    });
    return () => {
      live = false;
    };
  }, [code]);

  const body = () => {
    if (!profile.share) return <p className="mt-3 rounded-xl bg-amber-50 p-3 text-amber-900">{t('qrOff', lang)}</p>;
    if (codes === null) return null;
    if (!codes.length) return <p className="mt-3 rounded-xl bg-stone-100 p-3">{t('qrEmpty', lang)}</p>;
    return (
      <>
        <div className="mx-auto mt-3 w-full max-w-xs rounded-xl bg-white p-3 ring-1 ring-stone-200">
          {matrix && <QrSvg m={matrix} payload={code ?? ''} />}
        </div>
        {codes.length > 1 && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
              ←
            </Button>
            <span className="font-semibold">
              {t('qrCode', lang)} {i + 1} {t('of', lang)} {codes.length}
            </span>
            <Button variant="ghost" disabled={i + 1 >= codes.length} onClick={() => setI(i + 1)}>
              →
            </Button>
          </div>
        )}
        <p className="mt-3 text-sm text-stone-500">{t('qrWhat', lang)}</p>
      </>
    );
  };

  return (
    <Sheet>
      <h3 className="text-xl font-bold">📱 {t('qrTitle', lang)}</h3>
      <p className="mt-1 text-stone-600">{t('qrAbout', lang)}</p>
      {body()}
      <Button className="mt-4 w-full" variant="ghost" onClick={onClose}>
        {t('close', lang)}
      </Button>
    </Sheet>
  );
}

function QrSvg({ m, payload }: { m: Matrix; payload: string }) {
  const n = m.length;
  const q = 4; // quiet zone, in modules
  let d = '';
  m.forEach((row, r) => row.forEach((dark, c) => dark && (d += `M${c + q} ${r + q}h1v1h-1z`)));
  return (
    <svg viewBox={`0 0 ${n + 2 * q} ${n + 2 * q}`} className="block h-auto w-full" shapeRendering="crispEdges" role="img" aria-label="Progress QR code" data-payload={payload}>
      <rect width="100%" height="100%" fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
