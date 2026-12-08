// Experiment 062: Non-linear pacing and easing for the t = 0 -> 1 descent.
// Preserves 061's 36 s full duration and Everything (0.45..0.60) linger,
// and allocates a steady, watchable Consumption phase (0.60..0.92) followed by
// a slow final passage (0.90..0.995) as the last threads enter O without dead black.

export const DEFAULT_TIME = 0.52;
export const PLAYBACK_DURATION_MS = 36000;
export const STAGE_MOMENTS = [0, 0.14, 0.22, 0.52, 0.81, 1];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Instantaneous speed dt/ds as a function of t in [0, 1].
// - Existence (0.00..0.12): calm start (~0.75)
// - Desire / Attraction (0.15..0.40): gathers momentum (~1.16)
// - Everything (0.45..0.60): lingers (~0.43 at 0.52)
// - Active Consumption (0.62..0.88): unhurried, watchable spiral pull (~0.84)
// - Final threads into Nothing (0.88..1.00): gentle slow passage (~0.40 at 0.98)
function rawSpeed(t) {
  const x = clamp(t, 0, 1);
  const startCalm = 1.0 - 0.34 * Math.exp(-Math.pow(x / 0.11, 2));
  const everythingLinger = 1.0 - 0.63 * Math.exp(-Math.pow((x - 0.52) / 0.088, 2));
  const consumptionPace = 1.0 - 0.26 * Math.exp(-Math.pow((x - 0.78) / 0.14, 2));
  const finalThreadsLinger = 1.0 - 0.58 * Math.pow(clamp((x - 0.86) / 0.14, 0, 1), 1.5);
  return Math.max(0.32, 1.18 * startCalm * everythingLinger * consumptionPace * finalThreadsLinger);
}

const NORMALIZATION = (() => {
  const steps = 2000;
  let integral = 0;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    integral += (1 / rawSpeed(t)) / steps;
  }
  return integral;
})();

export function speedAt(t) {
  return rawSpeed(t) * NORMALIZATION;
}

export function advanceTime(t, elapsedMs, durationMs = PLAYBACK_DURATION_MS) {
  const ds = Math.max(0, elapsedMs) / durationMs;
  if (ds <= 0) return clamp(t, 0, 1);
  const k1 = speedAt(t);
  const mid = clamp(t + 0.5 * k1 * ds, 0, 1);
  const k2 = speedAt(mid);
  return clamp(t + k2 * ds, 0, 1);
}

export function timeForProgress(u) {
  const target = clamp(u, 0, 1);
  if (target <= 0) return 0;
  if (target >= 1) return 1;
  const substeps = Math.max(4, Math.ceil(target * 400));
  const ds = target / substeps;
  let t = 0;
  for (let i = 0; i < substeps; i++) {
    const k1 = speedAt(t);
    const mid = clamp(t + 0.5 * k1 * ds, 0, 1);
    const k2 = speedAt(mid);
    t = clamp(t + k2 * ds, 0, 1);
  }
  return t;
}

export function nextStageMoment(t, moments = STAGE_MOMENTS) {
  for (const m of moments) {
    if (m > t + 0.002) return m;
  }
  return moments[0];
}
