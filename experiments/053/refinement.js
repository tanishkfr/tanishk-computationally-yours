// A seed changes the balance between a broad sweep and neighboring curves.
export const fieldRefinement = /* glsl */ `
vec2 bendMiddle(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float middle = smoothstep(14.0, 86.0, rim) * (1.0 - smoothstep(130.0, 270.0, rim));
  float sweep = (0.28 + 0.17 * uGesture.w) * sin(bearing - 0.5);
  float branches = (0.19 - 0.12 * uGesture.w) * sin(2.0 * bearing + 0.8 * uGesture.z);
  float stride = (15.0 + 7.0 * uGesture.w) * cos(bearing + 0.4)
    + 8.0 * sin(2.0 * bearing - uGesture.w);
  return middle * vec2(sweep + branches, stride);
}
`;

export function refineMaterial(source) {
  return source.replace('  detail *= 1.0 - 0.55 * smoothstep(0.38, 2.9, resolution);', /* glsl */ `
  detail *= 1.0 - 0.55 * smoothstep(0.38, 2.9, resolution);
  // Let the finest flecks merge with the pigment as their spacing compresses.
  float recedingMark = (1.0 - smoothstep(7.0, 84.0, d)) * smoothstep(0.24, 1.35, resolution);
  detail *= 1.0 - 0.27 * recedingMark;
`);
}
