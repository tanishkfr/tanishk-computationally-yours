import { W, H, TAU, clamp } from '../experiments/041/universe.js';

export const FIXED_OPENING_FRAME = 'collection-a-v1';
// The projected centre of the original Collection A opening at Everything,
// in 420 × 594 canvas coordinates. Keep this fixed for saved v1 frames.
export const COLLECTION_A_OPENING = Object.freeze([183.81266913939476, 354.6300239316452]);

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = vector => {
  const length = Math.hypot(...vector);
  return vector.map(component => component / length);
};
const smoothstep = (low, high, value) => {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};

// Project the opening's rim with the same funnel and camera as FUNNEL_VERT.
// Its projected area centre is steadier than projecting the bottom of the throat.
export function projectedOpening(sink, radius, { seed, time, depth }) {
  const active = smoothstep(0, .08, time) * (1 - smoothstep(.95, 1, time));
  const effectiveDepth = depth * (.18 + .82 * active);
  const cameraDistance = 520;
  const tilt = .44 * clamp(effectiveDepth, 0, 1);
  const azimuth = .34 * Math.sin(seed * 1.13);
  const camera = [
    Math.sin(azimuth) * Math.sin(tilt) * cameraDistance * .62,
    -Math.cos(azimuth) * Math.sin(tilt) * cameraDistance * .88,
    Math.cos(tilt) * cameraDistance,
  ];
  const target = [(sink[0] - W / 2) * .28, -(sink[1] - H / 2) * .28, -44 * effectiveDepth];
  const forward = normalize(target.map((coordinate, axis) => coordinate - camera[axis]));
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const distanceFromThroat = radius * .32;
  const samples = 96;
  const rim = [];
  for (let index = 0; index < samples; index++) {
    const angle = index * TAU / samples - Math.PI;
    const asymmetry = 1 + .32 * Math.sin(angle + seed * .65) + .16 * Math.cos(2 * angle - seed * .4);
    const throat = -268 * Math.exp(-distanceFromThroat / (66 * asymmetry));
    const bowl = -88 * Math.exp(-distanceFromThroat / 235);
    const ridge = -12 * Math.sin(2 * angle + radius * .015 + seed * .5) * Math.exp(-distanceFromThroat / 170);
    const point = [
      sink[0] + radius * Math.cos(angle) - W / 2 - camera[0],
      -(sink[1] + radius * Math.sin(angle) - H / 2) - camera[1],
      (throat + bowl + ridge) * effectiveDepth - camera[2],
    ];
    const perspective = cameraDistance * 1.08 / Math.max(40, dot(point, forward));
    rim.push([W / 2 + dot(point, right) * perspective, H / 2 - dot(point, up) * perspective]);
  }

  let doubleArea = 0, centreX = 0, centreY = 0;
  for (let index = 0; index < samples; index++) {
    const [x, y] = rim[index];
    const [nextX, nextY] = rim[(index + 1) % samples];
    const areaTerm = x * nextY - nextX * y;
    doubleArea += areaTerm;
    centreX += (x + nextX) * areaTerm;
    centreY += (y + nextY) * areaTerm;
  }
  return [centreX / (3 * doubleArea), centreY / (3 * doubleArea)];
}
