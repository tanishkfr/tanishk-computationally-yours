// 028: The Final Universe — WebGL2 GLSL ES 3.00 shaders
// Supports controlled Pass A (material/colour), Pass B (+depth/lighting), Pass C (+smooth emergence/micro-detail)
// and Approach C (3D displaced mesh) + Approach B (2.5D relief print alternative).

const COMMON_GLSL = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

const float W = 420.0;
const float H = 594.0;
const float TAU = 6.28318530718;
const float PI = 3.14159265359;
const float SRC_MIN_X = -600.0;
const float SRC_MIN_Y = -600.0;
const float SRC_SPAN_X = 1620.0;
const float SRC_SPAN_Y = 1794.0;

float hash2i(int ix, int iy, int s) {
  int n = ix * 374761393 + iy * 668265263 + s * 1442695041;
  n = (n ^ int(uint(n) >> 13u)) * 1274126177;
  uint u = uint(n ^ int(uint(n) >> 16u));
  return float(u) * (1.0 / 4294967296.0);
}

float noise2(vec2 p, int s) {
  vec2 fl = floor(p);
  vec2 f = p - fl;
  vec2 u = f * f * (3.0 - 2.0 * f);
  int ix = int(fl.x);
  int iy = int(fl.y);
  float a = hash2i(ix, iy, s);
  float b = hash2i(ix + 1, iy, s);
  float c = hash2i(ix, iy + 1, s);
  float d = hash2i(ix + 1, iy + 1, s);
  return 2.0 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y) - 1.0;
}

float field2(vec2 p, int s) {
  return 0.56 * noise2(p * 0.021, s)
       + 0.27 * noise2(p * 0.056, s + 9)
       + 0.12 * noise2(p * 0.14, s + 18)
       + 0.05 * noise2(p * 0.36, s + 27);
}

// Matched identically to universe.js refined absorption pacing!
float radiusScale(float a, float time, float seedF, float attraction) {
  float t = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 0.65, 0.0, 1.0);
  float pull = 1.0 - 0.44 * t - 0.36 * t * t - 0.17 * pow(t, 5.0);
  float variation = 0.08 * sin(3.0 * a + seedF * 0.3) + 0.04 * cos(2.0 * a - seedF * 0.7);
  return pull * (1.0 + t * variation);
}

float mappedRadius(float r, float a, float time, float seedF, float attraction) {
  float pull = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 0.65, 0.0, 1.0);
  return max(0.0, r * radiusScale(a, time, seedF, attraction) - 220.0 * pow(max(0.0, pull), 1.48) / (1.0 + r / 540.0));
}

float angleMap(float a, float r, vec2 sp, float time, int seedI, float seedF, float distortion, float turbulence) {
  float eddy = turbulence * 180.0 / (r + 180.0) * (0.2 * noise2(sp * 0.009, seedI + 203) + 0.05 * noise2(sp * 0.024, seedI + 217));
  float u = clamp((r - 120.0) / 440.0, 0.0, 1.0);
  float outer = u * u * (3.0 - 2.0 * u);
  return a + time * (0.54 + 118.0 / (r + 118.0) + 1.08 * outer
    + distortion * (0.085 * sin(3.0 * a + seedF * 0.23) + 0.09 * sin(2.0 * a + r * 0.012 + seedF))
    + eddy);
}

float unprojectRadius(float viewR, float horizon, float depth) {
  float d = max(0.0, viewR - horizon);
  float k = 0.48 * clamp(depth, 0.0, 1.6);
  float flatD = d / max(0.20, 1.0 - k);
  for (int i = 0; i < 4; i++) {
    float e = exp(-flatD / 72.0);
    float f = flatD * (1.0 - k * e) - d;
    float df = 1.0 - k * e * (1.0 - flatD / 72.0);
    flatD = max(0.0, flatD - f / max(0.1, df));
  }
  return horizon + flatD;
}

vec4 inverseFlow(vec2 pos, vec2 sink, float horizon, float time, int seedI, float seedF,
                 float attraction, float distortion, float turbulence, float depth) {
  vec2 dv = pos - sink;
  float viewR = length(dv);
  if (viewR <= horizon || time <= 0.0 || time >= 1.0) return vec4(0.0, 0.0, -1.0, 0.0);
  float rr = unprojectRadius(viewR, horizon, depth);
  float viewA = atan(dv.y, dv.x);
  float pull = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 0.65, 0.0, 1.0);
  float base = max(0.03, 1.0 - 0.44 * pull - 0.36 * pull * pull - 0.17 * pow(pull, 5.0));
  float shift = 220.0 * pow(max(0.0, pull), 1.48);
  float a = viewA - time * 0.5;
  float r = (rr + shift) / base;

  for (int j = 0; j < 4; j++) {
    vec2 sp = sink + vec2(cos(a), sin(a)) * r;
    float mA = angleMap(a, r, sp, time, seedI, seedF, distortion, turbulence);
    float delta = atan(sin(viewA - mA), cos(viewA - mA));
    a += clamp(delta, -0.45, 0.45) * 0.8;
    float scaled = mappedRadius(r, a, time, seedF, attraction);
    float slope = base + shift / 540.0 / pow(1.0 + r / 540.0, 2.0);
    r = max(0.0, r + clamp((rr - scaled) / slope, -100.0, 100.0));
  }

  for (int j = 0; j < 2; j++) {
    vec2 sp = sink + vec2(cos(a), sin(a)) * r;
    float d0 = mappedRadius(r, a, time, seedF, attraction) - rr;
    float dA0 = angleMap(a, r, sp, time, seedI, seedF, distortion, turbulence) - viewA;
    float f1 = atan(sin(dA0), cos(dA0));
    if (abs(d0) < 0.005 && abs(f1) * r < 0.005) break;

    vec2 spr = sink + vec2(cos(a), sin(a)) * (r + 1.0);
    float fr0 = mappedRadius(r + 1.0, a, time, seedF, attraction) - rr;
    float frA = angleMap(a, r + 1.0, spr, time, seedI, seedF, distortion, turbulence) - viewA;
    float fr1 = atan(sin(frA), cos(frA));

    vec2 spa = sink + vec2(cos(a + 0.002), sin(a + 0.002)) * r;
    float fa0 = mappedRadius(r, a + 0.002, time, seedF, attraction) - rr;
    float faA = angleMap(a + 0.002, r, spa, time, seedI, seedF, distortion, turbulence) - viewA;
    float fa1 = atan(sin(faA), cos(faA));

    float m11 = fr0 - d0;
    float m12 = (fa0 - d0) / 0.002;
    float m21 = fr1 - f1;
    float m22 = (fa1 - f1) / 0.002;
    float det = m11 * m22 - m12 * m21;
    if (abs(det) < 0.0001) break;
    r = max(0.0, r - clamp((d0 * m22 - f1 * m12) / det, -90.0, 90.0));
    a -= clamp((m11 * f1 - m21 * d0) / det, -0.3, 0.3);
  }

  vec2 src = sink + vec2(cos(a), sin(a)) * r;
  return vec4(src, viewR - horizon, viewA);
}

// Deeper asymmetric gravitational throat & curved sculptural currents (Pass B/C)
float funnelElevation(float distFromHorizon, float angle, float depth, float seedF, int passMode) {
  float d = max(0.0, distFromHorizon);
  float asym = 1.0 + 0.34 * sin(angle + seedF * 0.7) + 0.20 * cos(2.0 * angle - seedF * 0.45);
  if (passMode == 0) {
    // Pass A retains 027's funnel depth for controlled before/after comparison
    float throat = -155.0 * exp(-d / (46.0 * asym));
    float bowl = -46.0 * exp(-d / 190.0);
    return (throat + bowl) * depth;
  }
  // Pass B & C: deeper immense central throat + broad sweeping terraced bowl + asymmetric ribs
  float throat = -205.0 * exp(-d / (48.0 * asym));
  float bowl = -64.0 * exp(-d / 225.0);
  float currents = 7.2 * sin(5.0 * angle + log(d + 16.0) * 3.1 + seedF) * exp(-d / 175.0) * smoothstep(0.0, 14.0, d);
  float outerUndulation = 6.0 * cos(2.0 * angle + d * 0.012 - seedF * 0.5) * smoothstep(30.0, 180.0, d);
  return (throat + bowl + currents + outerUndulation) * depth;
}

vec2 srcToUv(vec2 src) {
  return vec2((src.x - SRC_MIN_X) / SRC_SPAN_X, (src.y - SRC_MIN_Y) / SRC_SPAN_Y);
}

vec3 hslToRgb(float h, float s, float l) {
  float hh = mod(mod(h, 360.0) + 360.0, 360.0) / 30.0;
  float a = s * min(l, 1.0 - l);
  vec3 k = mod(vec3(0.0, 8.0, 4.0) + hh, 12.0);
  return l - a * clamp(min(k - 3.0, 9.0 - k), -1.0, 1.0);
}

// Sophisticated jewel-toned colour synthesizer (eliminates fluorescent plastic CGI look
// AND muddy brown shadows, preserving precious rich colour, optical shifts & ivory-gold highlights!)
vec3 jewelSpectralColor(float hue, float sat, float light, float shadowFactor, float iridescence,
                        float ndotv, float thickness, float timePhase, float localFluor) {
  // Optical thin-film interference shift driven by viewing angle + material thickness + subtle time drift
  float filmPhase = (1.0 - clamp(ndotv, 0.0, 1.0)) * 2.3 + thickness * 1.55 + timePhase * 0.22;
  float filmHue = iridescence * 58.0 * sin(filmPhase * PI);
  float h = mod(hue + filmHue + 720.0, 360.0);

  // Chromatic shadow shift: push dark warm tones into deep ruby/crimson/violet & dark greens into emerald-teal
  float darkAmt = clamp((0.55 - light) * 2.3, 0.0, 1.0) * (1.0 - shadowFactor * 0.25);
  float brownZone = smoothstep(10.0, 28.0, h) * (1.0 - smoothstep(66.0, 100.0, h));
  float toCrimson = 1.0 - smoothstep(42.0, 58.0, h);
  h -= brownZone * toCrimson * darkAmt * 46.0;
  h += brownZone * (1.0 - toCrimson) * darkAmt * 56.0;

  // Sophisticated saturation hierarchy:
  // Deep jewel saturation in midtones & shadows, localized fluorescent lift only where localFluor > 0,
  // and natural warm ivory-gold desaturation on the brightest specular reflections!
  float highlightRoll = smoothstep(0.68, 0.96, light);
  float s = sat * (0.84 + 0.22 * darkAmt + 0.16 * localFluor) * (1.0 - highlightRoll * 0.56);
  s = clamp(s, 0.14, 0.96);

  vec3 rgb = hslToRgb(h, s, clamp(light, 0.014, 0.97));

  // Subtle filmic jewel tone curve: removes harsh digital clipping while keeping luminous depth
  float peak = max(rgb.r, max(rgb.g, rgb.b));
  float lift = smoothstep(0.75, 1.0, peak);
  // Warm ivory-gold reflection tint on bright crests
  vec3 ivoryGold = vec3(1.0, 0.965, 0.89);
  rgb = mix(rgb, mix(rgb, ivoryGold, 0.38), lift * (1.0 - localFluor * 0.6));
  // Richer deep velvet shadow contrast
  rgb = pow(max(rgb, vec3(0.0)), vec3(1.04));
  return clamp(rgb, 0.0, 1.0);
}
`;

export const QUAD_VERT = /* glsl */ `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

// Pass 1: Source-Space Material Baker (2048x2048 interactive / 4096x4096 A2 print)
export const BAKER_FRAG =
  COMMON_GLSL +
  /* glsl */ `
in vec2 vUv;

uniform int uSeed;
uniform float uSeedF;
uniform int uColonyCount;
uniform vec4 uColonyPos[28];
uniform vec4 uColonyMeta[28];
uniform float uComplexity;
uniform float uDiversity;
uniform float uRichness;
uniform int uPalette;
uniform int uMaterialStudy; // -1=mixed, 0..3=isolated
uniform int uMaterialBias;  // -1=balanced, 0..3=preset dominance

layout(location = 0) out vec4 outGeo; // height, thickness, birth, bestMask
layout(location = 1) out vec4 outCol; // cos(h)*s, sin(h)*s, albedoLight, emissiveOrCavity
layout(location = 2) out vec4 outMat; // roughness, specular, iridescence, localFluor

vec4 voronoi(vec2 p, int s, out float cellRand) {
  vec2 g = floor(p);
  int gx = int(g.x);
  int gy = int(g.y);
  float d1 = 10.0;
  float d2 = 10.0;
  vec2 bestVec = vec2(0.0);
  cellRand = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      int xx = gx + i;
      int yy = gy + j;
      vec2 pt = vec2(float(xx), float(yy)) + vec2(0.10 + 0.80 * hash2i(xx, yy, s), 0.10 + 0.80 * hash2i(xx, yy, s + 13));
      vec2 dv = pt - p;
      float d = dot(dv, dv);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        bestVec = dv;
        cellRand = hash2i(xx, yy, s + 29);
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  float r1 = sqrt(d1);
  float r2 = sqrt(d2);
  return vec4(r1, r2 - r1, bestVec.x, bestVec.y);
}

float mapPaletteHue(float rawHue, int pal) {
  float h = mod(mod(rawHue, 360.0) + 360.0, 360.0);
  if (pal == 1) return mod(168.0 + 92.0 * sin(radians(h)) + 360.0, 360.0);
  if (pal == 2) return mod(14.0 + 50.0 * sin(radians(h) + 0.55) + 360.0, 360.0);
  if (pal == 3) return mod(236.0 + 72.0 * sin(radians(h) - 0.45) + 360.0, 360.0);
  return h;
}

struct MatSample {
  float height;
  float thickness;
  float hueShift;
  float sat;
  float light;
  float emissiveOrCavity;
  float rough;
  float spec;
  float iridescence;
  float localFluor;
};

MatSample evalMaterial(int kind, vec2 rawP, vec2 wp, float strata, float vein, int s) {
  MatSample r;
  r.localFluor = 0.0;

  if (kind == 0) {
    // MATERIAL 0: LIQUID MEMBRANES (3-scale nested bubbles, uneven film thickness,
    // internal pigment circulation, fine organic fissures, iridescent variation across membranes)
    vec2 w1 = vec2(noise2(rawP * 0.008, s + 220), noise2(rawP * 0.008, s + 228)) * 0.88
            + vec2(noise2(rawP * 0.023, s + 231), noise2(rawP * 0.023, s + 235)) * 0.24;
    float c1R, c2R, c3R;
    vec4 c1 = voronoi(rawP * 0.0092 + w1, s + 211, c1R);
    vec4 c2 = voronoi(rawP * 0.026 + w1 * 1.45, s + 239, c2R);
    vec4 c3 = voronoi(rawP * 0.064 + w1 * 2.0, s + 263, c3R);

    // Uneven film thickness modulates wall sharpness & iridescence across the same membrane
    float uneven = 0.55 + 0.45 * noise2(rawP * 0.019 + w1 * 0.5, s + 271);
    float wall1 = exp(-c1.y * mix(22.0, 38.0, uneven));
    float wall2 = exp(-c2.y * 34.0) * (0.40 + 0.60 * c1R);
    float microBubble = exp(-abs(c3.x - 0.26) * 28.0) * smoothstep(0.35, 0.75, c2R) * 0.55;

    float poreR = 0.24 + 0.14 * c1R;
    float innerMeniscus = exp(-abs(c1.x - poreR) * 30.0);
    float cavity = smoothstep(poreR + 0.06, poreR - 0.11, c1.x);

    // Subtle internal pigment circulation inside translucent interiors
    float swirl = 0.5 + 0.5 * sin(c1.x * 13.0 + noise2(rawP * 0.032, s + 281) * 4.0);
    float fissure = exp(-abs(field2(rawP * 1.9 + w1 * 18.0, s + 293)) * 42.0) * 0.24;

    r.height = 0.68 * wall1 + 0.38 * innerMeniscus + 0.24 * wall2 + 0.14 * microBubble
             - 0.54 * cavity - 0.18 * fissure + 0.08 * swirl * (1.0 - cavity);
    r.thickness = clamp(0.14 + 0.62 * wall1 * uneven + 0.38 * innerMeniscus + 0.22 * c2R, 0.05, 1.0);
    // Iridescent variation across the same membrane
    r.hueShift = (c1R - 0.5) * 48.0 + wall1 * 34.0 * uneven + innerMeniscus * 42.0 + (c2R - 0.5) * 26.0 + swirl * 16.0;
    r.sat = 0.82;
    r.light = 0.28 + 0.42 * wall1 + 0.30 * innerMeniscus + 0.16 * wall2 + 0.12 * microBubble
            + 0.08 * swirl * cavity - 0.24 * cavity - 0.14 * fissure;
    r.emissiveOrCavity = (wall1 * 0.72 + innerMeniscus * 0.48 + microBubble * 0.32) - cavity * 0.78;
    r.rough = 0.14;
    r.spec = 0.80;
    r.iridescence = 0.92;
    r.localFluor = clamp(wall1 * 0.85 + innerMeniscus * 0.65, 0.0, 1.0);
    return r;
  }

  if (kind == 1) {
    // MATERIAL 1: NATURAL CRYSTALLINE MINERAL (Irregular sizes, asymmetric cleavage angles,
    // secondary fracture networks, localized inclusions, ZERO repetitive parallel striping!)
    // Anisotropic domain shear per cluster breaks regular Voronoi panel look!
    float clusterAng = noise2(rawP * 0.0038, s + 301) * PI;
    float ca = cos(clusterAng), sa = sin(clusterAng);
    vec2 rotP = vec2(ca * rawP.x - sa * rawP.y, sa * rawP.x + ca * rawP.y);
    // Asymmetric aspect stretch + organic rock jitter
    vec2 crystP = vec2(rotP.x * 1.28, rotP.y * 0.78) + vec2(noise2(rawP * 0.007, s + 307), noise2(rawP * 0.007, s + 313)) * 18.0;

    float f1R, f2R, f3R;
    vec4 f1 = voronoi(crystP * 0.0085, s + 311, f1R);
    vec4 f2 = voronoi(crystP * 0.023 + vec2(4.1, -2.7), s + 347, f2R);
    vec4 f3 = voronoi(crystP * 0.058 + vec2(-1.9, 5.4), s + 383, f3R);

    // Irregular crystal size mix: large bold mineral slabs broken by localized fine crystal inclusions!
    float inclusionZone = smoothstep(0.22, 0.02, f1.y) * 0.7 + smoothstep(0.62, 0.85, f1R) * 0.45;
    float tiltA1 = f1R * TAU + clusterAng;
    float tiltA2 = f2R * TAU - clusterAng * 0.6;
    vec2 dir1 = vec2(cos(tiltA1), sin(tiltA1));
    vec2 dir2 = vec2(cos(tiltA2), sin(tiltA2));

    float plane1 = dot(f1.zw, dir1) * 1.05;
    float plane2 = dot(f2.zw, dir2) * 0.78;
    float plane3 = dot(f3.zw, vec2(cos(f3R * TAU), sin(f3R * TAU))) * 0.45;
    float terrace = (floor(f1R * 5.0) - 2.0) * 0.25 + (floor(f2R * 4.0) - 1.5) * 0.14 * clamp(inclusionZone, 0.25, 1.0);

    // Conchoidal natural mineral fracture imperfection (no mechanical stripes!)
    float conchoidal = noise2(rawP * 0.045, s + 397) * 0.06;
    float cleavage1 = exp(-f1.y * 68.0);
    float cleavage2 = exp(-f2.y * 80.0) * (0.35 + 0.55 * clamp(inclusionZone, 0.0, 1.0));
    float microFrac = exp(-f3.y * 92.0) * 0.30 * clamp(inclusionZone, 0.0, 1.0);
    float bevel = exp(-abs(f1.y - 0.028) * 52.0);

    r.height = 0.28 + terrace + mix(plane1, plane2, 0.30 + 0.45 * clamp(inclusionZone, 0.0, 1.0))
             + plane3 * 0.28 * clamp(inclusionZone, 0.0, 1.0) + conchoidal + 0.18 * bevel
             - 0.54 * cleavage1 - 0.26 * cleavage2 - 0.14 * microFrac;
    r.thickness = clamp(0.14 + 0.82 * fract(f1R * 2.63 + f2R * 0.57 + f3R * 0.23), 0.08, 1.0);
    // Abrupt, optically coherent mineral spectral transitions across facets
    r.hueShift = (f1R - 0.5) * 108.0 + (f2R - 0.5) * 44.0 * clamp(inclusionZone, 0.3, 1.0) + bevel * 20.0;
    r.sat = 0.86;
    r.light = 0.44 + 0.17 * plane1 + 0.11 * plane2 + 0.16 * bevel - 0.42 * cleavage1 - 0.20 * cleavage2;
    r.emissiveOrCavity = bevel * 0.26 - cleavage1 * 0.42;
    r.rough = 0.09;
    r.spec = 0.92;
    r.iridescence = 0.96;
    r.localFluor = clamp(bevel * 0.75 + microFrac * 0.3, 0.0, 0.85);
    return r;
  }

  if (kind == 2) {
    // MATERIAL 2: SCULPTURAL PIGMENT (Impasto ridges + 020 organic imperfections & micro-deposits)
    float macroFlow = noise2(rawP * 0.0048, s + 401) * 2.3 + noise2(rawP * 0.012, s + 412) * 0.82;
    float ridgePhase = (rawP.x * 0.013 + rawP.y * 0.009) + macroFlow * 1.45;
    float f = fract(ridgePhase * 0.66);
    float ridge = smoothstep(0.0, 0.72, f) * (1.0 - smoothstep(0.72, 1.0, f));
    float heapedLip = smoothstep(0.58, 0.73, f) * (1.0 - smoothstep(0.73, 0.86, f));
    float mound = noise2(wp * 0.0085, s + 425) * 0.38;

    // 020-inspired organic pigment imperfections: localized irregular deposits, bristle micro-ridges & mineral tooth
    float depositMask = smoothstep(0.15, 0.65, noise2(rawP * 0.018, s + 439));
    float bristle1 = noise2(vec2(ridgePhase * 6.8, rawP.y * 0.025 - rawP.x * 0.018), s + 449) * 0.16;
    float bristle2 = noise2(vec2(ridgePhase * 16.0, rawP.x * 0.065 + rawP.y * 0.045), s + 461) * 0.10 * (0.5 + 0.5 * depositMask);
    float fineDeposit = field2(rawP * 2.4, s + 477) * 0.11 * depositMask;
    float unevenDensity = 0.82 + 0.26 * noise2(rawP * 0.022, s + 487);

    r.height = -0.24 + 0.90 * ridge + 0.32 * heapedLip + 0.26 * mound + bristle1 + bristle2 + fineDeposit;
    r.thickness = clamp(0.68 + 0.28 * ridge * unevenDensity, 0.45, 1.0);
    r.hueShift = mound * 38.0 + ridge * 20.0 + bristle1 * 42.0 + fineDeposit * 34.0;
    r.sat = 0.78 * unevenDensity; // Rich oil pigment, NOT neon plastic!
    r.light = (0.40 + 0.18 * ridge + 0.12 * heapedLip + 0.06 * mound + 0.07 * bristle1 + 0.05 * fineDeposit) * unevenDensity;
    r.emissiveOrCavity = heapedLip * 0.06;
    r.rough = 0.68; // Tactile satin-matte oil impasto
    r.spec = 0.20;
    r.iridescence = 0.12;
    r.localFluor = 0.0;
    return r;
  }

  // MATERIAL 3: ORGANIC NETWORKS (Thick structural veins tapering to fine capillaries,
  // embedded inside the sculptural substrate rather than pasted on top!)
  vec2 netWarp = vec2(noise2(rawP * 0.010, s + 509), noise2(rawP * 0.010, s + 523)) * 1.15
               + vec2(noise2(rawP * 0.028, s + 531), noise2(rawP * 0.028, s + 539)) * 0.35;
  float n1R, n2R, n3R;
  vec4 n1 = voronoi(rawP * 0.0115 + netWarp, s + 541, n1R);
  vec4 n2 = voronoi(rawP * 0.029 + netWarp * 1.4, s + 563, n2R);
  vec4 n3 = voronoi(rawP * 0.068 + netWarp * 1.8, s + 587, n3R);

  // Thick structural trunks -> medium branches -> fine embedded capillaries
  float trunk = exp(-n1.y * 19.0);
  float branch = exp(-n2.y * 28.0) * (0.45 + 0.55 * smoothstep(0.42, 0.0, n1.y));
  float capillary = exp(-n3.y * 38.0) * (0.35 + 0.65 * smoothstep(0.35, 0.0, n2.y));
  float junction = clamp(trunk * branch * 2.2, 0.0, 1.0);

  // Substrate burial mask: veins dip beneath overlapping dark/sculpted pockets and re-emerge!
  float burial = smoothstep(-0.35, 0.35, noise2(rawP * 0.014, s + 599));
  float visTrunk = trunk * (0.45 + 0.55 * burial);
  float visBranch = branch * (0.35 + 0.65 * burial);
  float visCap = capillary * (0.25 + 0.75 * burial);
  float web = max(visTrunk, max(visBranch * 0.75, visCap * 0.55));

  float bedHeight = -0.34 + 0.24 * (1.0 - burial) + noise2(rawP * 0.02, s + 607) * 0.10;
  r.height = max(bedHeight, -0.36 + 0.78 * visTrunk + 0.44 * visBranch + 0.22 * visCap + 0.26 * junction * burial);
  r.thickness = clamp(0.18 + 0.68 * web, 0.1, 1.0);
  r.hueShift = 38.0 * visTrunk - 24.0 * visBranch + 46.0 * junction + (n1R - 0.5) * 24.0;
  r.sat = 0.84;
  r.light = 0.16 + 0.50 * visTrunk + 0.28 * visBranch + 0.16 * visCap + 0.20 * junction * burial;
  r.emissiveOrCavity = 0.54 * visTrunk + 0.24 * visBranch + 0.30 * junction * burial - (1.0 - web) * 0.34;
  r.rough = 0.26;
  r.spec = 0.58;
  r.iridescence = 0.46;
  r.localFluor = clamp(visTrunk * 0.75 + junction * 0.85, 0.0, 1.0);
  return r;
}

void main() {
  vec2 p = vec2(SRC_MIN_X + vUv.x * SRC_SPAN_X, SRC_MIN_Y + vUv.y * SRC_SPAN_Y);

  vec2 wp = p + vec2(field2(p + vec2(117.0, -83.0), uSeed), field2(p + vec2(-204.0, 67.0), uSeed + 39)) * 68.0;
  float edge = field2(p, uSeed + 17) * 0.29;

  float best = -10.0;
  float ownerBirth = 0.1;
  vec2 hueVec = vec2(0.0);

  for (int i = 0; i < 28; i++) {
    if (i >= uColonyCount) break;
    vec4 cp = uColonyPos[i];
    vec4 cm = uColonyMeta[i];
    vec2 dv = wp - cp.xy;
    float u = (cm.x * dv.x + cm.y * dv.y) / cp.z;
    float v = (-cm.y * dv.x + cm.x * dv.y) / cp.w;
    float d = 1.0 - length(vec2(u, v)) + edge;
    if (d > best) {
      best = d;
      ownerBirth = cm.w;
    }
    if (d > -0.55) {
      float cw = exp(clamp((d + 0.55) * 6.2, -12.0, 12.0));
      float rad = radians(cm.z);
      hueVec += vec2(cos(rad), sin(rad)) * cw;
    }
  }

  if (best < -0.27) {
    outGeo = vec4(0.0, 0.0, 2.0, -1.0);
    outCol = vec4(0.0);
    outMat = vec4(0.5, 0.0, 0.0, 0.0);
    return;
  }

  float ownerTone = mod(degrees(atan(hueVec.y, hueVec.x)) + 360.0, 360.0);

  float calm = clamp((noise2(wp * 0.005, uSeed + 501) + 0.2) * 0.85, 0.0, 1.0);
  float strata = field2(wp * (0.55 + 0.3 * uComplexity), uSeed + 51) * 2.65 * (1.0 - calm * 0.45)
               + noise2(wp * 0.009, uSeed + 63) * 0.85;
  float vein = field2(wp * 2.5 + vec2(90.0, 0.0), uSeed + 76);

  // Coherent macro material territories with organic imperfect boundaries
  float d0 = noise2(wp * 0.0036, uSeed + 701) + 0.32 * noise2(wp * 0.009, uSeed + 711) + 0.12 * noise2(wp * 0.024, uSeed + 719);
  float band = clamp(1.95 + d0 * 2.40, 0.0, 3.999);
  int kindA = uMaterialStudy >= 0 ? uMaterialStudy : (uDiversity < 0.35 ? 2 : int(floor(band)));
  float blend = (uMaterialStudy >= 0 || uDiversity < 0.55) ? 0.0 : smoothstep(0.58, 1.0, fract(band)) * 0.55;
  int kindB = (kindA + 1) % 4;

  // Curated preset material bias (still allows natural coexistence!)
  if (uMaterialStudy < 0 && uMaterialBias >= 0) {
    if (noise2(wp * 0.0045, uSeed + 757) > -0.35) {
      kindA = uMaterialBias;
      blend *= 0.45;
    }
  }

  MatSample mA = evalMaterial(kindA, p, wp, strata, vein, uSeed);
  MatSample mB = mA;
  if (blend > 0.001) {
    mB = evalMaterial(kindB, p, wp, strata, vein, uSeed);
  }

  float height = mix(mA.height, mB.height, blend);
  float thickness = mix(mA.thickness, mB.thickness, blend);
  float hueShift = mix(mA.hueShift, mB.hueShift, blend);
  float sat = mix(mA.sat, mB.sat, blend);
  float light = mix(mA.light, mB.light, blend);
  float emissiveOrCavity = mix(mA.emissiveOrCavity, mB.emissiveOrCavity, blend);
  float rough = mix(mA.rough, mB.rough, blend);
  float spec = mix(mA.spec, mB.spec, blend);
  float iridescence = mix(mA.iridescence, mB.iridescence, blend);
  float localFluor = mix(mA.localFluor, mB.localFluor, blend);

  // Subtle uneven pigment density & regional luminance variation (prevents flat uniform brightness!)
  float slow = noise2(wp * 0.003, uSeed + 609);
  float densityVar = 0.84 + 0.24 * noise2(wp * 0.0075, uSeed + 617);
  float domainHue = noise2(wp * 0.004, uSeed + 733) * 24.0;
  float rawHue = ownerTone + hueShift * (0.45 + 0.55 * uDiversity) + strata * (3.2 + 5.0 * uRichness) + domainHue;
  float mappedHue = mapPaletteHue(rawHue, uPalette);

  float finalSat = clamp(sat * (0.58 + 0.42 * uRichness) * (0.88 + 0.16 * slow), 0.20, 0.95);
  float finalLight = clamp(light * densityVar * (0.86 + 0.22 * slow) + best * 0.04, 0.035, 0.92);
  if (uPalette == 3) finalLight *= 0.80;

  // Graduated birth matching universe.js exactly
  float veinLead = clamp(abs(vein) * 3.8, 0.0, 1.0);
  float birth = 0.03 + ownerBirth * 0.32 + 0.14 * clamp(1.0 - best, 0.0, 1.0) + 0.16 * veinLead;

  float radH = radians(mappedHue);
  outGeo = vec4(height, thickness, birth, best + 1.0);
  outCol = vec4(cos(radH) * finalSat, sin(radH) * finalSat, finalLight, emissiveOrCavity);
  outMat = vec4(rough, spec, iridescence, localFluor);
}
`;

// Shared shading helper for Approach C (3D) & Approach B (2.5D)
const SHADING_GLSL = /* glsl */ `
uniform sampler2D uTexGeo;
uniform sampler2D uTexCol;
uniform sampler2D uTexMat;
uniform sampler2D uTexMemory;

uniform vec2 uSink;
uniform float uHorizon;
uniform float uTime;
uniform int uSeed;
uniform float uSeedF;
uniform float uAttraction;
uniform float uDistortion;
uniform float uTurbulence;
uniform float uComplexity;
uniform float uDepth;
uniform float uMemory;
uniform float uMemoryWeight;
uniform float uLightAngle;
uniform int uApproach;     // 1=B (2.5D), 2=C (3D)
uniform int uPassMode;     // 0=Pass A, 1=Pass B, 2=Pass C (final)
uniform int uMonochrome;
uniform float uPixelScale; // output pixels per drawing unit (for crisp AA & print micro-detail)
uniform vec4 uTileRect;

float sampleWorldHeight(vec2 screenPos, out vec4 geo, out vec4 col, out vec4 mat, out vec2 srcPos, out float distH, out float viewA, out float emerge) {
  vec4 inv = inverseFlow(screenPos, uSink, uHorizon, uTime, uSeed, uSeedF,
                         uAttraction, uDistortion, uTurbulence, uDepth);
  if (inv.z < 0.0) {
    geo = vec4(0.0, 0.0, 2.0, -1.0);
    col = vec4(0.0);
    mat = vec4(0.5, 0.0, 0.0, 0.0);
    srcPos = vec2(0.0);
    distH = -1.0;
    viewA = 0.0;
    emerge = 0.0;
    return -240.0;
  }
  srcPos = inv.xy;
  distH = inv.z;
  viewA = inv.w;
  vec2 uv = srcToUv(srcPos);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    geo = vec4(0.0, 0.0, 2.0, -1.0);
    col = vec4(0.0);
    mat = vec4(0.5, 0.0, 0.0, 0.0);
    emerge = 0.0;
    return -240.0;
  }
  geo = texture(uTexGeo, uv);
  col = texture(uTexCol, uv);
  mat = texture(uTexMat, uv);
  if (geo.w <= 0.0 || uTime < geo.z) {
    emerge = 0.0;
    return -240.0;
  }
  emerge = uPassMode >= 2 ? smoothstep(0.0, 0.11, uTime - geo.z) : 1.0;
  float funnelZ = funnelElevation(distH, viewA, uDepth, uSeedF, uPassMode);
  float reliefAtten = smoothstep(0.0, 24.0, distH);
  float reliefAmp = (uApproach == 2 ? 28.0 : 23.0) * uDepth;
  float matZ = geo.x * reliefAmp * (0.40 + 0.60 * reliefAtten) * emerge;
  return funnelZ + matZ;
}

float quickHeight(vec2 screenPos) {
  vec4 inv = inverseFlow(screenPos, uSink, uHorizon, uTime, uSeed, uSeedF,
                         uAttraction, uDistortion, uTurbulence, uDepth);
  if (inv.z < 0.0) return -240.0;
  vec2 uv = srcToUv(inv.xy);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -240.0;
  vec4 geo = texture(uTexGeo, uv);
  if (geo.w <= 0.0 || uTime < geo.z) return -240.0;
  float emerge = uPassMode >= 2 ? smoothstep(0.0, 0.11, uTime - geo.z) : 1.0;
  float funnelZ = funnelElevation(inv.z, inv.w, uDepth, uSeedF, uPassMode);
  float reliefAtten = smoothstep(0.0, 24.0, inv.z);
  float reliefAmp = (uApproach == 2 ? 28.0 : 23.0) * uDepth;
  return funnelZ + geo.x * reliefAmp * (0.40 + 0.60 * reliefAtten) * emerge;
}

vec3 shadeSurface(vec2 screenPos, vec3 viewDir) {
  float radius = length(screenPos - uSink);
  // Anti-aliased void edge (prevents jagged horizon stair-stepping at A2 300 PPI!)
  float aa = max(0.35, 1.0 / max(1.0, uPixelScale));
  vec3 voidCol = vec3(0.005, 0.005, 0.014);
  vec3 spaceBg = vec3(0.014, 0.014, 0.026);
  float outsideVoid = smoothstep(uHorizon - aa, uHorizon + aa, radius);
  vec3 bg = mix(voidCol, spaceBg, outsideVoid);

  vec4 geo, col, mat;
  vec2 srcPos;
  float distH, viewA, emerge;
  float hC = sampleWorldHeight(screenPos, geo, col, mat, srcPos, distH, viewA, emerge);

  vec3 rgb = bg;
  if (distH >= 0.0 && geo.w > 0.0 && uTime >= geo.z) {
    // Resolution-independent analytical fine micro-detail (sharp at 4961x7016 A2!)
    float microTooth = 0.0;
    float fineFissure = 1.0;
    if (uPassMode >= 2) {
      microTooth = (noise2(srcPos * 0.28, uSeed + 901) * 0.55 + noise2(srcPos * 0.62, uSeed + 919) * 0.45) * 0.045 * uComplexity;
      // Subtle strain micro-fissures right near O
      float strain = clamp(exp(-distH / 38.0) * (0.40 + 0.30 * uDistortion + 0.25 * uTurbulence), 0.0, 1.0);
      if (strain > 0.36) {
        float frac = abs(field2(srcPos * 1.65 + vec2(70.0, -15.0), uSeed + 341));
        float er = clamp((strain - 0.36) * 0.24, 0.0, 0.20);
        fineFissure = mix(0.30, 1.0, smoothstep(er * 0.2, er * 1.25, frac));
      }
    }

    float hue = mod(degrees(atan(col.y, col.x)) + 360.0, 360.0);
    float sat = clamp(length(col.xy), 0.16, 0.96);
    float baseL = col.z + microTooth;
    float emCav = col.w;
    float rough = mat.x;
    float specStr = mat.y;
    float irid = mat.z;
    float localFluor = mat.w;
    float thickness = geo.y;

    float la = radians(uLightAngle);
    vec3 lightDir = normalize(vec3(cos(la) * 0.72, sin(la) * 0.72, 0.68));

    // Finite-difference normals directly from unified funnel + material height field
    float eps = 1.15;
    float hR = quickHeight(screenPos + vec2(eps, 0.0));
    float hL = quickHeight(screenPos - vec2(eps, 0.0));
    float hD = quickHeight(screenPos + vec2(0.0, eps));
    float hU = quickHeight(screenPos - vec2(0.0, eps));

    if (hR < -200.0) hR = hC - 9.0 * uDepth;
    if (hL < -200.0) hL = hC - 9.0 * uDepth;
    if (hD < -200.0) hD = hC - 9.0 * uDepth;
    if (hU < -200.0) hU = hC - 9.0 * uDepth;

    float dHx = clamp((hR - hL) / (2.0 * eps), -5.2, 5.2);
    float dHy = clamp((hD - hU) / (2.0 * eps), -5.2, 5.2);
    // Add subtle analytical micro-normal tooth for tactile print sharpness
    if (uPassMode >= 2) {
      float mGx = noise2((srcPos + vec2(0.8, 0.0)) * 0.32, uSeed + 901) - noise2((srcPos - vec2(0.8, 0.0)) * 0.32, uSeed + 901);
      float mGy = noise2((srcPos + vec2(0.0, 0.8)) * 0.32, uSeed + 901) - noise2((srcPos - vec2(0.0, 0.8)) * 0.32, uSeed + 901);
      dHx += mGx * 0.28 * rough * uComplexity;
      dHy += mGy * 0.28 * rough * uComplexity;
    }
    vec3 N = normalize(vec3(-dHx, -dHy, 1.0));

    // 12-step ray-marched height-field self-shadowing
    float shadow = 1.0;
    if (uDepth > 0.05) {
      vec2 stepDir = normalize(lightDir.xy);
      float raySlope = lightDir.z / max(0.25, length(lightDir.xy));
      float maxOcc = 0.0;
      for (int k = 1; k <= 12; k++) {
        float dist = float(k) * 2.6;
        float hSample = quickHeight(screenPos + stepDir * dist);
        if (hSample > -200.0) {
          float expected = hC + dist * raySlope * 0.65;
          float occ = (hSample - expected) / (dist * 0.40 + 4.0);
          maxOcc = max(maxOcc, occ);
        }
      }
      shadow = clamp(1.0 - maxOcc * 1.28 * clamp(uDepth, 0.0, 1.35), 0.14, 1.0);
    }

    // 6-tap height-field Ambient Occlusion
    float aoSum = 0.0;
    const float AO_R = 4.8;
    for (int k = 0; k < 6; k++) {
      float ang = float(k) * (TAU / 6.0) + 0.3;
      float hs = quickHeight(screenPos + vec2(cos(ang), sin(ang)) * AO_R);
      if (hs > -200.0) {
        aoSum += clamp((hs - hC) * 0.085, 0.0, 0.60);
      }
    }
    float ao = clamp(1.0 - aoSum * 0.52 * uDepth, 0.26, 1.0);

    float ndl = clamp(dot(N, lightDir), 0.0, 1.0);
    vec3 fillDir = normalize(vec3(-lightDir.x * 0.65, -lightDir.y * 0.65, 0.55));
    float fill = clamp(dot(N, fillDir), 0.0, 1.0) * 0.20;
    float ndv = clamp(dot(N, viewDir), 0.05, 1.0);
    float fresnel = pow(1.0 - ndv, 3.0);

    vec3 Hvec = normalize(lightDir + viewDir);
    float ndh = clamp(dot(N, Hvec), 0.0, 1.0);
    float shininess = mix(128.0, 14.0, rough);
    float spec = pow(ndh, shininess) * specStr * shadow * (0.45 + 0.55 * uDepth);

    // Deeper sculptural throat light/shadow play
    float throatSpan = uPassMode >= 1 ? 74.0 : 58.0;
    float throatBase = mix(0.06, 1.0, smoothstep(0.0, throatSpan, distH));
    float throatLitBoost = mix(1.0 + 0.85 * ndl * shadow, 1.0, smoothstep(0.0, throatSpan + 12.0, distH));
    float throatDepth = clamp(throatBase * throatLitBoost, 0.03, 1.0);

    float direct = ndl * shadow;
    float lit = (0.24 * ao + 0.76 * direct + fill * ao) * throatDepth;
    float lum = baseL * (0.38 + 1.14 * lit) * fineFissure;

    // Localized luminous membranes & embedded veins
    float glow = max(0.0, emCav) * (0.28 + 0.20 * fresnel) * throatDepth * fineFissure;
    lum += glow + spec * 0.48 + fresnel * irid * 0.17 * ao * throatDepth;

    // Deep translucent liquid cavities with subtle internal jewel sheen
    if (emCav < -0.15) {
      float cavAmt = clamp((-emCav - 0.15) / 0.70, 0.0, 1.0);
      lum = mix(lum, 0.032 + 0.052 * fresnel, cavAmt * 0.88);
    }

    vec3 matRgb;
    if (uMonochrome == 1) {
      matRgb = vec3(clamp(lum, 0.012, 0.97));
    } else {
      float timePhase = uPassMode >= 2 ? uTime * 1.4 : 0.0;
      matRgb = jewelSpectralColor(hue, sat, clamp(lum, 0.012, 0.97), shadow * ndl, irid, ndv, thickness, timePhase, localFluor);
      if (spec > 0.15) {
        vec3 glintCol = mix(vec3(1.0, 0.975, 0.90), jewelSpectralColor(hue + 34.0, 0.45, 0.90, 1.0, irid, ndv, thickness, timePhase, 0.0), 0.35);
        matRgb = mix(matRgb, glintCol, clamp((spec - 0.15) * 0.72, 0.0, 0.65));
      }
    }

    // Intentional Pass C emergence transition:
    // Fine incoming spectral light streams -> organic filaments -> full sculptural universe
    if (uPassMode >= 2 && emerge < 0.999) {
      float streamCore = smoothstep(0.0, 0.55, emerge);
      // Delicate luminous leading edge on newly arriving filaments
      float leadingGlow = sin(emerge * PI) * 0.42;
      matRgb = mix(bg, matRgb * (1.0 + leadingGlow), streamCore);
    }

    // Smooth anti-aliased blend at O's horizon
    rgb = mix(voidCol, matRgb, outsideVoid);
  }

  // Delicate, palette-accurate Spectral Memory Halo around O (refined from 026/027:
  // visible, precious, and fine — NOT a thick neon ring!)
  if (radius > uHorizon - aa && uMemoryWeight > 0.0 && uMemory > 0.0) {
    float angle = atan(screenPos.y - uSink.y, screenPos.x - uSink.x);
    float microWave = noise2(vec2(angle * 7.5, uSeedF * 0.2), uSeed + 811);
    float thick = (2.8 + 1.1 * microWave) * (uTime > 0.94 ? 1.45 : 1.0);
    float distRim = max(0.0, radius - uHorizon);
    if (distRim < thick) {
      float u = fract((angle + PI) / TAU);
      vec3 memCol = texture(uTexMemory, vec2(u, 0.5)).rgb;
      if (uMonochrome == 1) {
        memCol = vec3(dot(memCol, vec3(0.299, 0.587, 0.114)));
      }
      float falloff = pow(1.0 - distRim / thick, 1.65) * outsideVoid;
      float trace = clamp(uMemory * (uTime > 0.94 ? 0.84 : 0.30) * falloff, 0.0, 0.90);
      rgb = mix(rgb, memCol * 1.18 + vec3(0.06), trace);
    }
  }

  // Stage I (Existence): subtle intentional opening rim so t=0 reads as a deliberate void, not an empty canvas
  if (uTime < 0.09) {
    float rimD = abs(radius - uHorizon);
    float rimGlow = exp(-rimD * 1.45) * (1.0 - uTime / 0.09);
    float innerHalo = exp(-max(0.0, radius - uHorizon) * 0.14) * outsideVoid * 0.025 * (1.0 - uTime / 0.09);
    rgb += vec3(0.095, 0.088, 0.135) * rimGlow + vec3(0.05, 0.048, 0.08) * innerHalo;
  }

  return clamp(rgb, 0.0, 1.0);
}
`;

export const RENDER_2D_FRAG =
  COMMON_GLSL +
  SHADING_GLSL +
  /* glsl */ `
in vec2 vUv;
out vec4 fragColor;

void main() {
  vec2 screenPos = vec2(
    uTileRect.x + vUv.x * uTileRect.z,
    uTileRect.y + (1.0 - vUv.y) * uTileRect.w
  );
  vec3 color = shadeSurface(screenPos, vec3(0.0, 0.0, 1.0));
  fragColor = vec4(color, 1.0);
}
`;

// Pass 2C: Procedural 3D Displaced Mesh Vertex Shader (Approach C)
// Smooth emergence ramp fixes 027's early vertex cliff spikes while keeping hyperspeed energy!
export const MESH_3D_VERT =
  COMMON_GLSL +
  /* glsl */ `
layout(location = 0) in vec2 aGridPos;

uniform sampler2D uTexGeo;
uniform vec2 uSink;
uniform float uHorizon;
uniform float uTime;
uniform int uSeed;
uniform float uSeedF;
uniform float uAttraction;
uniform float uDistortion;
uniform float uTurbulence;
uniform float uDepth;
uniform float uTilt;
uniform int uPassMode;
uniform float uBakeSize;
uniform vec4 uTileRect;

out vec2 vScreenPos;
out vec3 vWorldPos;
out vec3 vCamPos;

float sampleSmoothGeoH(vec2 uv) {
  vec2 d = vec2(2.4 / max(512.0, uBakeSize));
  float h0 = texture(uTexGeo, uv).x;
  float h1 = texture(uTexGeo, uv + vec2(d.x, 0.0)).x;
  float h2 = texture(uTexGeo, uv - vec2(d.x, 0.0)).x;
  float h3 = texture(uTexGeo, uv + vec2(0.0, d.y)).x;
  float h4 = texture(uTexGeo, uv - vec2(0.0, d.y)).x;
  return (h0 * 2.0 + h1 + h2 + h3 + h4) / 6.0;
}

void main() {
  vScreenPos = aGridPos;

  vec4 inv = inverseFlow(aGridPos, uSink, uHorizon, uTime, uSeed, uSeedF,
                         uAttraction, uDistortion, uTurbulence, uDepth);

  // Baseline continuous funnel surface so unborn/born transitions NEVER cause jagged 3D cliff spikes!
  float r = length(aGridPos - uSink);
  float baseDist = max(0.0, r - uHorizon);
  float baseAngle = atan(aGridPos.y - uSink.y, aGridPos.x - uSink.x);
  float baseFunnelZ = funnelElevation(baseDist, baseAngle, uDepth, uSeedF, uPassMode);

  float z = baseFunnelZ;
  if (inv.z >= 0.0) {
    vec2 uv = srcToUv(inv.xy);
    if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
      vec4 geo = texture(uTexGeo, uv);
      if (geo.w > 0.0 && uTime >= geo.z) {
        float emerge = uPassMode >= 2 ? smoothstep(0.0, 0.14, uTime - geo.z) : 1.0;
        float reliefAtten = smoothstep(0.0, 24.0, inv.z);
        float smoothH = sampleSmoothGeoH(uv);
        float matZ = smoothH * (28.0 * uDepth) * (0.40 + 0.60 * reliefAtten) * emerge;
        z = baseFunnelZ + matZ;
      }
    }
  } else {
    z = baseFunnelZ - (uHorizon - r) * 0.55;
  }

  vec3 worldPos = vec3(aGridPos.x - W * 0.5, -(aGridPos.y - H * 0.5), z);
  vWorldPos = worldPos;

  float camDist = uPassMode >= 1 ? 560.0 : 600.0;
  float tiltRad = uTilt * (uPassMode >= 1 ? 0.52 : 0.48);
  vec3 camPos = vec3(0.0, -sin(tiltRad) * camDist * 0.60, cos(tiltRad) * camDist);
  vCamPos = camPos;

  vec3 target = vec3((uSink.x - W * 0.5) * 0.24, -(uSink.y - H * 0.5) * 0.24, -28.0 * uDepth);
  vec3 fwd = normalize(target - camPos);
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);

  vec3 rel = worldPos - camPos;
  float vx = dot(rel, right);
  float vy = dot(rel, up);
  float vz = dot(rel, fwd);

  float focal = camDist * 1.04;
  float px = (vx * focal / max(40.0, vz)) + W * 0.5;
  float py = -(vy * focal / max(40.0, vz)) + H * 0.5;

  // Exact perspective sub-frustum remapping for seamless tiled high-res export!
  float ndcX = ((px - uTileRect.x) / uTileRect.z) * 2.0 - 1.0;
  float ndcY = 1.0 - ((py - uTileRect.y) / uTileRect.w) * 2.0;
  float ndcZ = clamp((vz - 100.0) / 1500.0, 0.0, 1.0) * 2.0 - 1.0;

  gl_Position = vec4(ndcX, ndcY, ndcZ, 1.0);
}
`;

export const MESH_3D_FRAG =
  COMMON_GLSL +
  SHADING_GLSL +
  /* glsl */ `
in vec2 vScreenPos;
in vec3 vWorldPos;
in vec3 vCamPos;

out vec4 fragColor;

void main() {
  vec3 viewDir = normalize(vCamPos - vWorldPos);
  vec3 color = shadeSurface(vScreenPos, viewDir);
  fragColor = vec4(color, 1.0);
}
`;
