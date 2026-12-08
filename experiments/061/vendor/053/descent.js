export const descentTransport = /* glsl */ `
uniform vec2 u053GuideRaster; // angular samples and radial spacing
uniform vec2 u053Seam; // innermost traced distance and final angular slope
uniform float u053Angles[25]; // one bearing every 2 mm, from 1 to 49 mm

vec2 unboundTransport(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float far = farSide(bearing);
  float reach = 78.0 + 85.0 * far + 13.0 * sin(2.0 * bearing + uGesture.w);
  float spread = reach * rim / (rim + 21.0 + 8.0 * (1.0 - far));

  // A longer stretch of the same pigment fits on the far face of the turn.
  float shoulder = (17.0 + 53.0 * far * far) * rim / (rim + 15.0)
    * (1.0 - smoothstep(36.0, 177.0, rim));
  float distance = 32.0 + 0.96 * rim + spread + 13.0 * far * smoothstep(2.0, 37.0, rim) + shoulder;

  // Keep Infinite Field's long angular travel, with a wider turn on the far face.
  float perspective = 1.0 + (0.34 * far - 0.08) * smoothstep(14.0, 68.0, rim)
    * (1.0 - smoothstep(94.0, 215.0, rim));
  float travel = rim * perspective;
  float journey = log(1.0 + travel / 14.0) / log(1.0 + 290.0 / 14.0);
  float curl = (4.6 + 1.66 * uGesture.w) * uGesture.z * (1.0 - journey);
  float recession = log(1.0 + 65.0 / (travel + 9.0));
  float extraTurn = (1.22 + 0.30 * uGesture.w) * uGesture.z * recession;
  float bankLean = (0.37 * sin(bearing - 1.4 * journey) + 0.19 * sin(2.0 * bearing + 0.9))
    * smoothstep(0.0, 39.0, rim);
  vec2 flow = vec2(angle + uGesture.y * (curl + extraTurn) + bankLean, distance);
#ifdef ROUND3
  flow += bendMiddle(angle, rim) * vec2(0.85, 0.85);
#endif
  return flow;
}

float seamAngle(float rim) {
  float row = clamp((rim - 1.0) * 0.5, 0.0, 23.9999);
  int lower = int(row);
  float a = u053Angles[max(lower - 1, 0)];
  float b = u053Angles[lower];
  float c = u053Angles[lower + 1];
  float d = u053Angles[min(lower + 2, 24)];
  float t = fract(row);
  return b + 0.5 * t * (c - a + t * (2.0 * a - 5.0 * b + 4.0 * c - d
    + t * (3.0 * (b - c) + d - a)));
}

float intakeReach() {
  return max(34.0, 2.15 * u053Seam.x + 5.0);
}

vec3 intakePath(float rim) {
  float reach = intakeReach();
  float extension = u053Seam.x * (1.0 - smoothstep(0.0, reach, rim));
  float traced = seamAngle(rim + extension);
  float ideal = seamAngle(max(10.0, u053Seam.x) + 1.0) + (rim - 10.0) * u053Seam.y;
  float shift = clamp(wrapPhase(traced - ideal), -1.36, 1.36) * (1.0 - smoothstep(3.0, reach, rim));
  return vec3(traced - shift, shift, extension);
}

vec2 transport(float angle, float rim) {
  if (u053GuideRaster.x > 0.0 || u053Seam.x == 0.0 || rim >= intakeReach()) {
    return unboundTransport(angle, rim);
  }
  vec3 path = intakePath(rim);
#ifdef ROUND3
  // Narrow both flanks of the same join without moving its centerline.
  float offset = wrapPhase(angle - path.x);
  float taper = 0.49 * (1.0 - smoothstep(1.0, 21.0, rim));
  angle += taper * sin(offset) * exp(-0.8 * offset * offset);
#endif
  float channel = pow(0.5 + 0.5 * cos(angle - path.x), 2.35);
  // Carry the real join, along with its edges and grain, into the black boundary.
  return unboundTransport(angle + path.y * channel, rim + path.z * channel);
}
`;

export function guideFragment(source) {
  return source.replace('  vec2 delta = page - uSink;', /* glsl */ `
  if (u053GuideRaster.x != 0.0) {
    float heading = gl_FragCoord.x * 2.0 * PI / abs(u053GuideRaster.x) - PI;
    float guideRim = 1.0 + floor(gl_FragCoord.y) * u053GuideRaster.y;
    vec2 forward = direction(heading);
    float ellipseScale = length(forward * vec2(1.0 / uOpening.y, uOpening.y));
    page = uSink + (uOpening.x + guideRim) * forward / ellipseScale;
  }
  vec2 delta = page - uSink;`).replace('  float deposition =', /* glsl */ `
  if (u053GuideRaster.x != 0.0) {
    // Retain 5 bits per colour channel and encode the strongest pigment ID.
    vec3 marker = floor(clamp(colour, 0.0, 1.0) * 31.0) * 8.0;
    marker += vec3(float(lead % 8), float(lead / 8), 0.0);
    if (u053GuideRaster.x < 0.0) {
      float offset = abs(wrapPhase(angle - intakePath(d).x));
      marker.b += offset <= PI / abs(u053GuideRaster.x) ? 4.0 : 0.0;
    }
    fragColor = vec4(marker / 255.0, 1.0);
    return;
  }
  float deposition =`).replace('  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);', /* glsl */ `
  if (u053Seam.x > 0.0 && d < 8.0) {
    float join = pow(0.5 + 0.5 * cos(angle - intakePath(d).x), 25.0);
    float exposed = join * (1.0 - smoothstep(0.0, 8.0, d));
    deposit = mix(deposit, 0.97, 0.9 * exposed);
  }
  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);`);
}
