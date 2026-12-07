// Experiment 061: Non-linear pacing and easing for the t = 0 -> 1 descent.
// Lingers around Everything (0.45..0.60) and in the final turns before Nothing (0.85..1.00).

export const DEFAULT_TIME = 0.52;
export const PLAYBACK_DURATION_MS = 36000; // Full 0 -> 1 descent in 36 s (~20.5 s from 0.52 -> 1.0)
export const STAGE_MOMENTS = [0, 0.14, 0.22, 0.52, 0.81, 1];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Raw unnormalized speed profile dt/ds as a function of t in [0, 1].
// Lower speed = lingers longer.
// - Existence (0.00..0.12): calm start (~0.72)
// - Desire / Attraction (0.15..0.40): gathers momentum (~1.18)
// - Everything (0.45..0.60): lingers (~0.42 at 0.52)
// - Mid Consumption (0.65..0.82): steady pull (~0.98)
// - Final turns into Nothing (0.85..1.00): eases down gently (~0.30 at 1.00)
function rawSpeed(t) {
  const x = clamp(t, 0, 1);
  const startCalm = 1.0 - 0.35 * Math.exp(-Math.pow(x / 0.11, 2));
  const everythingLinger = 1.0 - 0.64 * Math.exp(-Math.pow((x - 0.52) / 0.088, 2));
  const nothingLinger = 1.0 - 0.72 * Math.pow(clamp((x - 0.80) / 0.20, 0, 1), 1.65);
  return Math.max(0.22, 1.18 * startCalm * everythingLinger * nothingLinger);
}

// Compute normalization factor so integrating dt = normalizedSpeed(t) * ds from s=0..1 reaches t=1.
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

// Advance t by elapsedMs using midpoint integration for frame-rate independence.
export function advanceTime(t, elapsedMs, durationMs = PLAYBACK_DURATION_MS) {
  const ds = Math.max(0, elapsedMs) / durationMs;
  if (ds <= 0) return clamp(t, 0, 1);
  const k1 = speedAt(t);
  const mid = clamp(t + 0.5 * k1 * ds, 0, 1);
  const k2 = speedAt(mid);
  return clamp(t + k2 * ds, 0, 1);
}

// Precompute normalized playback progress u in [0, 1] -> t in [0, 1] for deterministic clip rendering.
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

// For prefers-reduced-motion: step to the next stage moment after t (wrapping to 0 if at 1).
export function nextStageMoment(t, moments = STAGE_MOMENTS) {
  for (const m of moments) {
    if (m > t + 0.002) return m;
  }
  return moments[0];
}
