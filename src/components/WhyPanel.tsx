import type { Lang, TriggerKind } from '../types';
import type { ModelRow, Profile } from '../db';
import { FEATURES, PRIOR, explain, slowThreshold, type VisitFeatures } from '../engine/model';
import { Button, Sheet } from './ui';
import { t } from '../i18n';

export type TriggerInfo = {
  kind: TriggerKind;
  x: number[];
  p: number;
  features: VisitFeatures;
  activeMs: number;
  ignoredMs: number;
};

const fmt = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
};

const REASON: Record<string, (f: VisitFeatures, lang: Lang) => string> = {
  slow: (f, l) =>
    l === 'hi' ? `तुमने यहाँ अपने सामान्य समय से ${f.dwellRatio.toFixed(1)}× ज़्यादा समय लगाया` : `You spent ${f.dwellRatio.toFixed(1)}× your usual time here`,
  rereads: (f, l) => (l === 'hi' ? `तुम इस भाग पर ${f.rereads} बार वापस आए` : `You came back to this part ${f.rereads} time${f.rereads > 1 ? 's' : ''}`),
  skim: (_f, l) => (l === 'hi' ? 'तुम बहुत जल्दी आगे बढ़ गए' : 'You moved on very quickly'),
  recentWrong: (_f, l) => (l === 'hi' ? 'अभी-अभी एक सवाल मुश्किल लगा था' : 'A quick check just before was tricky'),
  recentHints: (_f, l) => (l === 'hi' ? 'तुमने हाल ही में मदद माँगी थी' : 'You asked for help recently'),
};

const FEATURE_NAME: Record<string, string> = {
  slow: 'Taking longer than usual',
  rereads: 'Going back to re-read',
  skim: 'Moving on very fast',
  recentWrong: 'Recent tricky questions',
  recentHints: 'Recent help taps',
};

const SOURCE_LABEL: Record<string, string> = {
  'chip-busy': '“I was busy” → not stuck',
  'chip-word': '“A word was hard” → stuck',
  'chip-idea': '“I didn’t get the idea” → stuck',
  'qc-right': 'Quick check right → less stuck',
  'qc-wrong': 'Quick check wrong → stuck',
  'asked-for-help': 'Asked for help before the app noticed → stuck',
};

export function WhyPanel({
  lang,
  trigger,
  model,
  profile,
  demo,
  book = false,
  onClose,
}: {
  lang: Lang;
  trigger: TriggerInfo | null;
  model: ModelRow;
  profile: Profile;
  demo: boolean;
  book?: boolean;
  onClose: () => void;
}) {
  const reasons = trigger ? explain(model.weights, trigger.x).slice(0, 3) : [];
  const thr = slowThreshold(model.weights);
  const thr0 = slowThreshold(PRIOR);

  return (
    <Sheet>
      <h3 className="text-xl font-bold">{trigger ? t('whyPause', lang) : t('myModel', lang)}</h3>

      {trigger && (
        <ul className="mt-3 space-y-2">
          {reasons.map((r) => (
            <li key={r.feature} className="rounded-xl bg-leaf-50 px-3 py-2">
              {REASON[r.feature](trigger.features, lang)}
            </li>
          ))}
          {trigger.ignoredMs > 2000 && (
            <li className="rounded-xl bg-stone-100 px-3 py-2 text-stone-700">
              {lang === 'hi'
                ? `${fmt(trigger.ignoredMs)} का समय जब फ़ोन रखा था या ऐप बंद था, गिना नहीं गया`
                : `${fmt(trigger.ignoredMs)} of phone-down or app-closed time was not counted`}
            </li>
          )}
          <li className="px-1 text-sm text-stone-500">
            Active reading: {fmt(trigger.activeMs)} · stuck-score {(trigger.p * 100).toFixed(0)}%
          </li>
        </ul>
      )}

      <div className="mt-5 rounded-2xl border border-stone-200 p-4">
        <p className="font-semibold">A small model on this phone learns how you read</p>
        <p className="mt-1 text-sm text-stone-600">
          Learned from <b>{model.nUpdates}</b> of your answers. Right now it checks in after about{' '}
          <b>{Number.isFinite(thr) ? thr.toFixed(1) : '∞'}×</b> your usual time (started at {thr0.toFixed(1)}×).
        </p>
        <div className="mt-3 space-y-1.5">
          {FEATURES.slice(1).map((f) => {
            const i = FEATURES.indexOf(f);
            const w = model.weights[i];
            const delta = w - PRIOR[i];
            return (
              <div key={f} className="flex items-center gap-2 text-sm">
                <span className="w-44 shrink-0 text-stone-700">{FEATURE_NAME[f]}</span>
                <span className="relative h-2 flex-1 rounded bg-stone-100">
                  <span className="absolute inset-y-0 left-0 rounded bg-leaf-500" style={{ width: `${Math.min(100, Math.max(0, (w / 8) * 100))}%` }} />
                </span>
                <span className={`w-12 text-right tabular-nums ${delta > 0.01 ? 'text-leaf-700' : delta < -0.01 ? 'text-amber-700' : 'text-stone-400'}`}>
                  {delta >= 0 ? '+' : ''}
                  {delta.toFixed(2)}
                </span>
              </div>
            );
          })}
        </div>
        {model.lastLabels.length > 0 && (
          <div className="mt-3 border-t border-stone-100 pt-2 text-xs text-stone-500">
            <p className="font-semibold">Recent lessons it learned</p>
            {model.lastLabels
              .slice(-4)
              .reverse()
              .map((l) => (
                <p key={l.t}>• {SOURCE_LABEL[l.source] ?? l.source}</p>
              ))}
          </div>
        )}
        <p className="mt-3 text-xs text-stone-500">
          Usual pace: {demo ? 'demo timing (6 s per part)' : `${profile.wpm} words/min`} ·{' '}
          {profile.wpmN === 0 ? 'simulated preset' : `adapted from ${profile.wpmN} parts you read`}. Starting weights are hand-set,
          not trained on real students. Nothing here leaves the phone.
          {book && ' Book mode: timing is rougher, because the textbook’s paragraphs are not the same length as the app’s, and reading speed is not learned from it.'}
        </p>
      </div>

      <Button className="mt-4 w-full" variant="ghost" onClick={onClose}>
        {t('close', lang)}
      </Button>
    </Sheet>
  );
}
