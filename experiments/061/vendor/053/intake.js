// Ring samples let the capture find a real boundary in the deposited pigment.
export const GUIDE_SAMPLES = 720;
export const GUIDE_STEP = 2;
export const GUIDE_ROWS = 28;
const FIT_ROWS = 25;
const turn = Math.PI * 2;
const sampleAngle = turn / GUIDE_SAMPLES;
const wrap = delta => Math.atan2(Math.sin(delta), Math.cos(delta));

function ringBoundaries(pixels, row, flank = 7) {
  const pixel = index => {
    const offset = 4 * (row * GUIDE_SAMPLES + (index + GUIDE_SAMPLES) % GUIDE_SAMPLES);
    const [r, g, b] = pixels.subarray(offset, offset + 3);
    return { pigment: r % 8 + 8 * (g % 8), colour: [r >> 3, g >> 3, b >> 3] };
  };

  const boundaries = [];
  let left = pixel(-1);
  for (let i = 0; i < GUIDE_SAMPLES; i++) {
    const right = pixel(i);
    if (left.pigment !== right.pigment) {
      const before = pixel(i - flank);
      const after = pixel(i + flank - 1);
      if (before.pigment === left.pigment && after.pigment === right.pigment) {
        const contrast = Math.hypot(...before.colour.map((value, channel) => value - after.colour[channel]));
        boundaries.push({ angle: i * sampleAngle - Math.PI, pair: [left.pigment, right.pigment], contrast });
      }
    }
    left = right;
  }
  return boundaries;
}

function trace(rings, anchorRow, anchor) {
  const track = Array(rings.length).fill(null);
  track[anchorRow] = anchor.angle;
  let contrast = anchor.contrast;
  let count = 1;
  for (const direction of [-1, 1]) {
    for (let row = anchorRow + direction; row >= 0 && row < rings.length; row += direction) {
      const previous = track[row - direction];
      const candidates = rings[row]
        .filter(edge => edge.pair.every((pigment, i) => pigment === anchor.pair[i]))
        .map(edge => ({ ...edge, delta: wrap(edge.angle - previous) }))
        .sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta));
      const edge = candidates[0];
      if (!edge || Math.abs(edge.delta) > 0.72) break;
      track[row] = previous + edge.delta;
      contrast += edge.contrast;
      count++;
    }
  }
  const first = track.findIndex(angle => angle !== null);
  const last = track.findLastIndex(angle => angle !== null);
  return { track, first, last, pair: anchor.pair,
    score: 1.65 * contrast / count + 0.85 * count - 1.35 * first };
}

export function findIntake(pixels, refined = false) {
  const rings = Array.from({ length: GUIDE_ROWS }, (_, row) => ringBoundaries(pixels, row));
  const anchorRows = [10, 14, 18];
  const candidates = anchorRows.flatMap(row => rings[row].map(edge => trace(rings, row, edge)))
    .filter(path => path.first <= 11 && path.last >= 13 && path.last - path.first >= 7)
    .map(path => ({ ...path, score: path.score - (refined ? 0.9 * path.first : 0) }))
    .sort((a, b) => b.score - a.score);
  const seam = candidates[0];
  if (!seam) return null;

  // Ignore single-sample jaggedness while keeping the pigment join's route.
  const { track, first, last, pair } = seam;
  const at = row => track[Math.max(first, Math.min(last, row))];
  const angles = Array.from({ length: FIT_ROWS }, (_, row) =>
    row <= first ? at(first) : (at(row - 1) + 2 * at(row) + at(row + 1)) / 4);
  const innerRim = 1 + first * GUIDE_STEP;
  const turnDirection = Math.sign(at(first + 6) - at(first + 1));
  const entrySlope = 0.019 * turnDirection;
  return { angles, innerRim, entrySlope, pair, tracedRadii: [innerRim, 1 + last * GUIDE_STEP] };
}

export function measureIntake(pixels, seam) {
  return [1, 7].map(rim => {
    const row = (rim - 1) / GUIDE_STEP;
    const start = 4 * row * GUIDE_SAMPLES;
    const ring = pixels.subarray(start, start + 4 * GUIDE_SAMPLES);
    const marker = ring.findIndex((byte, index) => index % 4 === 2 && (byte & 4) !== 0);
    if (marker < 0) return { rim, boundaryAngle: null };
    const target = (Math.floor(marker / 4) + 0.5) * sampleAngle - Math.PI;
    const edge = ringBoundaries(pixels, row, 4)
      .filter(point => point.pair.every((pigment, i) => pigment === seam.pair[i]))
      .map(point => ({ ...point, offset: wrap(point.angle - target) }))
      .sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset))[0];
    return { rim, boundaryAngle: edge && Math.abs(edge.offset) < 0.42 ? target + edge.offset : null };
  });
}
