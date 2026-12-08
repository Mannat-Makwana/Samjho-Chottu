// The struggle detector: a tiny logistic-regression model that runs on the phone and learns per child.
// Pure functions, no imports, so it can be unit-tested with plain `node --test`.

export const FEATURES = ['bias', 'slow', 'rereads', 'skim', 'recentWrong', 'recentHints'] as const;
export type Weights = number[]; // same order as FEATURES

/** Hand-set starting weights (a sensible prior, not trained on real data). ~3× usual time ⇒ p ≈ 0.6. */
export const PRIOR: Weights = [-3.5, 3.4, 0.8, 3.1, 0.9, 0.6];
export const THRESHOLD = 0.6;
const LR = 0.5;
const PULL_TO_PRIOR = 0.05; // L2 toward the prior, so a few taps can't make the model extreme
const W_MIN = -8;
const W_MAX = 8;

export type VisitFeatures = {
  dwellRatio: number; // active time ÷ expected time
  rereads: number; // times the child came back to this paragraph
  skim: boolean; // left very fast (dwellRatio < 0.3)
  recentWrong: number; // wrong quick-check answers over the last 3 paragraphs
  recentHints: number; // help taps over the last 3 paragraphs
};

export function toVector(f: VisitFeatures): number[] {
  return [
    1,
    Math.max(0, Math.log(Math.max(f.dwellRatio, 1e-3))), // only slowness counts here; skim is separate
    Math.min(f.rereads, 3),
    f.skim ? 1 : 0,
    Math.min(f.recentWrong, 3),
    Math.min(f.recentHints, 3),
  ];
}

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export function score(w: Weights, x: number[]): number {
  let z = 0;
  for (let i = 0; i < x.length; i++) z += w[i] * x[i];
  return sigmoid(z);
}

/** One SGD step on log-loss. y ∈ [0, 1]: 1 = "really was stuck", 0 = "wasn't". */
export function update(w: Weights, x: number[], y: number): Weights {
  const p = score(w, x);
  return w.map((wi, i) => {
    const grad = (y - p) * x[i] - PULL_TO_PRIOR * (wi - PRIOR[i]);
    return Math.min(W_MAX, Math.max(W_MIN, wi + LR * grad));
  });
}

/** Per-feature contribution to the score (excluding bias), biggest first. Used for "Why did the app pause?". */
export function explain(w: Weights, x: number[]): { feature: (typeof FEATURES)[number]; contribution: number }[] {
  return FEATURES.map((feature, i) => ({ feature, contribution: w[i] * x[i] }))
    .filter((c) => c.feature !== 'bias' && c.contribution > 0.05)
    .sort((a, b) => b.contribution - a.contribution);
}

/** How many times slower than usual before the model would pause, with no other signals. */
export function slowThreshold(w: Weights): number {
  // σ(w0 + w1·ln r) = THRESHOLD  ⇒  ln r = (logit(THRESHOLD) − w0) / w1
  if (w[1] <= 0.01) return Infinity;
  const logit = Math.log(THRESHOLD / (1 - THRESHOLD));
  return Math.exp((logit - w[0]) / w[1]);
}
