import { GUIDE_ROWS, GUIDE_SAMPLES } from '../061/vendor/053/intake.js';

export const PIGMENT_COLUMNS = 120;
export const PIGMENT_ROWS = 168;
export const PIGMENT_ATLAS_ROWS = PIGMENT_ROWS / (GUIDE_SAMPLES / PIGMENT_COLUMNS);

// Mark bounded pigment territories whose perimeter is shared almost
// entirely by two other pigments. Frame edges and the opening are protected.
export function findPigmentIslands(pixels) {
  const size = PIGMENT_COLUMNS * PIGMENT_ROWS;
  const territory = new Uint8Array(size);
  const seen = new Uint8Array(size);
  const queue = new Uint16Array(size);
  const total = new Uint16Array(29);
  const enclosed = new Uint16Array(29);
  for (let y = 0; y < PIGMENT_ROWS; y++) {
    const row = GUIDE_ROWS + y % PIGMENT_ATLAS_ROWS;
    const tile = Math.floor(y / PIGMENT_ATLAS_ROWS);
    for (let x = 0; x < PIGMENT_COLUMNS; x++) {
      const pigment = pixels[4 * (row * GUIDE_SAMPLES + tile * PIGMENT_COLUMNS + x)];
      territory[y * PIGMENT_COLUMNS + x] = pigment;
      total[pigment]++;
    }
  }

  for (let start = 0; start < size; start++) {
    const pigment = territory[start];
    if (seen[start] || !pigment) continue;
    let count = 1;
    seen[start] = 1;
    queue[0] = start;
    const neighbors = new Uint16Array(29);
    let protectedArea = false;
    for (let head = 0; head < count; head++) {
      const index = queue[head];
      const x = index % PIGMENT_COLUMNS;
      const y = Math.floor(index / PIGMENT_COLUMNS);
      const touchesEdge = x === 0 || x === PIGMENT_COLUMNS - 1 || y === 0 || y === PIGMENT_ROWS - 1;
      protectedArea ||= touchesEdge || Math.hypot(x - 59.5, y - 93.58) < 13;
      for (const next of [
        x > 0 ? index - 1 : index,
        x < PIGMENT_COLUMNS - 1 ? index + 1 : index,
        y > 0 ? index - PIGMENT_COLUMNS : index,
        y < PIGMENT_ROWS - 1 ? index + PIGMENT_COLUMNS : index,
      ]) {
        const adjacent = territory[next];
        if (adjacent !== pigment) {
          neighbors[adjacent]++;
        } else if (!seen[next]) {
          seen[next] = 1;
          queue[count++] = next;
        }
      }
    }

    const boundary = neighbors.reduce((sum, edge) => sum + edge, 0);
    const [first, second] = neighbors.sort().reverse();
    if (!protectedArea && count >= 6 && count <= size * 0.08 && boundary > 0
        && second >= boundary * 0.15 && first + second >= boundary * 0.87) {
      enclosed[pigment] += count;
    }
  }

  let mask = 0;
  for (let pigment = 1; pigment < total.length; pigment++) {
    if (enclosed[pigment] && enclosed[pigment] >= total[pigment] * 0.97) {
      mask |= 1 << (pigment - 1);
    }
  }
  return mask;
}
