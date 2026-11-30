// 027 (Pass 3): Refined sculptural materials, soft organic colony marbling,
// painterly impasto tooth, irregular mineral crystals, silky 3D mesh displacement.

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

float radiusScale(float a, float time, float seedF, float attraction) {
  float t = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 0.7, 0.0, 1.0);
  float pull = 1.0 - 0.30 * t - 0.42 * t * t - 0.25 * pow(t, 6.0);
  float variation = 0.075 * sin(3.0 * a + seedF * 0.3) + 0.035 * cos(2.0 * a - seedF * 0.7);
  return pull * (1.0 + t * variation);
}

float mappedRadius(float r, float a, float time, float seedF, float attraction) {
  float pull = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 0.7, 0.0, 1.0);
  return max(0.0, r * radiusScale(a, time, seedF, attraction) - 150.0 * pull * pull / (1.0 + r / 500.0));
}

float angleMap(float a, float r, vec2 sp, float time, int seedI, float seedF, float distortion, float turbulence) {
  float eddy = turbulence * 180.0 / (r + 180.0) * (0.2 * noise2(sp * 0.009, seedI + 203) + 0.05 * noise2(sp * 0.024, seedI + 217));
  float u = clamp((r - 120.0) / 440.0, 0.0, 1.0);
  float outer = u * u * (3.0 - 2.0 * u);
  return a + time * (0.58 + 125.0 / (r + 115.0) + 1.15 * outer
    + distortion * (0.08 * sin(3.0 * a + seedF * 0.23) + 0.09 * sin(2.0 * a + r * 0.012 + seedF))
    + eddy);
}

float unprojectRadius(float viewR, float horizon, float depth) {
  float d = max(0.0, viewR - horizon);
  float k = 0.48 * clamp(depth, 0.0, 1.6);
  float flatD = d / max(0.20, 1.0 - k);
  for (int i = 0; i < 4; i++) {
    float e = exp(-flatD / 70.0);
    float f = flatD * (1.0 - k * e) - d;
    float df = 1.0 - k * e * (1.0 - flatD / 70.0);
    flatD = max(0.0, flatD - f / max(0.1, df));
  }
  return horizon + flatD;
}

vec4 inverseFlow(vec2 pos, vec2 sink, float horizon, float time, int seedI, float seedF,
                 float attraction, float distortion, float turbulence, float depth, bool useUnproject) {
  vec2 dv = pos - sink;
  float viewR = length(dv);
  if (viewR <= horizon || time <= 0.0 || time >= 1.0) return vec4(0.0, 0.0, -1.0, 0.0);
  float rr = useUnproject ? unprojectRadius(viewR, horizon, depth) : viewR;
  float viewA = atan(dv.y, dv.x);
  float pull = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 0.7, 0.0, 1.0);
  float base = max(0.03, 1.0 - 0.30 * pull - 0.42 * pull * pull - 0.25 * pow(pull, 6.0));
  float a = viewA - time * 0.5;
  float r = (rr + 150.0 * pull * pull) / base;

  for (int j = 0; j < 4; j++) {
    vec2 sp = sink + vec2(cos(a), sin(a)) * r;
    float mA = angleMap(a, r, sp, time, seedI, seedF, distortion, turbulence);
    float delta = atan(sin(viewA - mA), cos(viewA - mA));
    a += clamp(delta, -0.45, 0.45) * 0.8;
    float scaled = mappedRadius(r, a, time, seedF, attraction);
    float slope = base + 150.0 * pull * pull / 500.0 / pow(1.0 + r / 500.0, 2.0);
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

// Asymmetric sculptural gravitational funnel plunging into O
float funnelElevation(float distFromHorizon, float angle, float depth, float seedF) {
  float d = max(0.0, distFromHorizon);
  float asym = 1.0 + 0.28 * sin(angle + seedF * 0.7) + 0.16 * cos(2.0 * angle - seedF * 0.4);
  float throat = -158.0 * exp(-d / (46.0 * asym));
  float bowl = -48.0 * exp(-d / 195.0);
  float ribs = 5.4 * sin(6.0 * angle + log(d + 14.0) * 3.5 + seedF) * exp(-d / 155.0) * smoothstep(0.0, 14.0, d);
  return (throat + bowl + ribs) * depth;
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

// Chromatic shadow & thin-film iridescent colour synthesizer
vec3 spectralColor(float hue, float sat, float light, float shadowFactor, float iridescence, float ndotv, float thickness) {
  float filmPhase = (1.0 - clamp(ndotv, 0.0, 1.0)) * 2.5 + thickness * 1.6;
  float filmHue = iridescence * 68.0 * sin(filmPhase * PI);

  float h = mod(hue + filmHue + 720.0, 360.0);

  // Chromatic shadow shift: eliminate muddy brown/olive in [10..98] when dark
  float darkAmt = clamp((0.58 - light) * 2.5, 0.0, 1.0) * (1.0 - shadowFactor * 0.22);
  float brownZone = smoothstep(8.0, 26.0, h) * (1.0 - smoothstep(68.0, 104.0, h));
  float toCrimson = 1.0 - smoothstep(44.0, 60.0, h);
  h -= brownZone * toCrimson * darkAmt * 50.0;
  h += brownZone * (1.0 - toCrimson) * darkAmt * 58.0;

  float s = clamp(sat * (1.0 + 0.24 * darkAmt) * (1.0 - smoothstep(0.78, 0.99, light) * 0.40), 0.18, 0.99);
  return hslToRgb(h, s, clamp(light, 0.016, 0.98));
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

// Pass 1: Source-Space Material Baker (3 MRT RGBA16F textures)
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
uniform int uMaterialStudy;

layout(location = 0) out vec4 outGeo; // height, thickness, birth, bestMask
layout(location = 1) out vec4 outCol; // hue, sat, albedoLight, emissiveOrCavity
layout(location = 2) out vec4 outMat; // roughness, specular, iridescence, materialId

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
      vec2 pt = vec2(float(xx), float(yy)) + vec2(0.12 + 0.76 * hash2i(xx, yy, s), 0.12 + 0.76 * hash2i(xx, yy, s + 13));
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
  if (pal == 2) return mod(14.0 + 52.0 * sin(radians(h) + 0.55) + 360.0, 360.0);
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
};

MatSample evalMaterial(int kind, vec2 rawP, vec2 wp, float strata, float vein, int s) {
  MatSample r;

  if (kind == 0) {
    // MATERIAL 0: LIQUID MEMBRANES (Reference 1: fluorescent organic cellular marbling)
    vec2 gentleWarp = vec2(noise2(rawP * 0.008, s + 220), noise2(rawP * 0.008, s + 228)) * 0.92
                    + vec2(noise2(rawP * 0.022, s + 231), noise2(rawP * 0.022, s + 235)) * 0.28;
    float c1Rand;
    vec4 c1 = voronoi(rawP * 0.0095 + gentleWarp, s + 211, c1Rand);
    float c2Rand;
    vec4 c2 = voronoi(rawP * 0.029 + gentleWarp * 1.4, s + 239, c2Rand);

    float wall1 = exp(-c1.y * 30.0);
    float wall2 = exp(-c2.y * 36.0) * (0.45 + 0.55 * c1Rand);
    float poreR = 0.25 + 0.14 * c1Rand;
    float innerMeniscus = exp(-abs(c1.x - poreR) * 30.0);
    float cavity = smoothstep(poreR + 0.06, poreR - 0.10, c1.x);
    float outerMembrane = smoothstep(0.0, 0.24, c1.y) * (1.0 - cavity);

    r.height = 0.72 * wall1 + 0.42 * innerMeniscus + 0.24 * wall2 - 0.52 * cavity + 0.12 * outerMembrane;
    r.thickness = clamp(0.16 + 0.68 * wall1 + 0.42 * innerMeniscus + 0.20 * c2Rand, 0.06, 1.0);
    r.hueShift = (c1Rand - 0.5) * 54.0 + wall1 * 38.0 + innerMeniscus * 44.0 + (c2Rand - 0.5) * 24.0;
    r.sat = 0.95;
    r.light = 0.34 + 0.44 * wall1 + 0.32 * innerMeniscus + 0.15 * wall2 - 0.30 * cavity;
    r.emissiveOrCavity = (wall1 * 0.78 + innerMeniscus * 0.50) - cavity * 0.88;
    r.rough = 0.12;
    r.spec = 0.86;
    r.iridescence = 0.92;
    return r;
  }

  if (kind == 1) {
    // MATERIAL 1: CRYSTALLINE MINERAL (Reference 3: iridescent natural crystal)
    // Multi-scale irregular polygonal slabs + jagged secondary splinters (NO uniform candy stripes!)
    vec2 microJit = vec2(noise2(rawP * 0.005, s + 301), noise2(rawP * 0.005, s + 307)) * 0.14;
    float f1Rand;
    vec4 f1 = voronoi(rawP * 0.0095 + microJit, s + 311, f1Rand);
    float f2Rand;
    vec4 f2 = voronoi(rawP * 0.025 + vec2(3.7, -2.1) + microJit * 0.5, s + 347, f2Rand);
    float f3Rand;
    vec4 f3 = voronoi(rawP * 0.056 + vec2(-1.4, 5.2), s + 383, f3Rand);

    // Combine macro crystal slab + secondary splinter fracture plane
    float useSub = smoothstep(0.18, 0.02, f1.y); // splinters cluster near macro cleavage edges!
    float tiltA1 = f1Rand * TAU;
    float tiltA2 = f2Rand * TAU;
    vec2 dir1 = vec2(cos(tiltA1), sin(tiltA1));
    vec2 dir2 = vec2(cos(tiltA2), sin(tiltA2));

    float plane1 = dot(f1.zw, dir1) * 1.05;
    float plane2 = dot(f2.zw, dir2) * 0.72;
    float terrace = (floor(f1Rand * 5.0) - 2.0) * 0.24 + (floor(f2Rand * 3.0) - 1.0) * 0.14 * (0.4 + 0.6 * useSub);
    // Natural stepped crystal growth shelves (irregular, NOT sine stripes)
    float stepShelf = floor(fract(dot(rawP * 0.045, dir1) + f1Rand * 3.0) * 3.0) * 0.045;

    float cleavage = exp(-f1.y * 72.0);
    float subCrack = exp(-f2.y * 84.0) * (0.40 + 0.50 * useSub);
    float fineCrack = exp(-f3.y * 95.0) * 0.25 * useSub;
    float bevel = exp(-abs(f1.y - 0.030) * 52.0);

    r.height = 0.26 + terrace + mix(plane1, plane2, 0.35 + 0.45 * useSub) + stepShelf + 0.18 * bevel
             - 0.54 * cleavage - 0.26 * subCrack - 0.12 * fineCrack;
    r.thickness = clamp(0.16 + 0.80 * fract(f1Rand * 2.71 + f2Rand * 0.53 + f3Rand * 0.2), 0.08, 1.0);
    // Bold optical iridescent facet transitions
    r.hueShift = (f1Rand - 0.5) * 118.0 + (f2Rand - 0.5) * 48.0 * (0.5 + 0.5 * useSub) + bevel * 24.0;
    r.sat = 0.95;
    r.light = 0.46 + 0.17 * plane1 + 0.10 * plane2 + 0.16 * bevel - 0.44 * cleavage - 0.20 * subCrack;
    r.emissiveOrCavity = bevel * 0.32 - cleavage * 0.45;
    r.rough = 0.07;
    r.spec = 0.96;
    r.iridescence = 0.98;
    return r;
  }

  if (kind == 2) {
    // MATERIAL 2: RAISED IMPASTO / SCULPTURAL DEPOSITS (Reference 2: thick tactile impasto oil paint)
    // Broad sweeping palette-knife ridges + tactile multi-scale bristle grooves + dry pigment tooth!
    // Satin-matte oil sheen (NO plastic chrome blobs!).
    float macroFlow = noise2(rawP * 0.0048, s + 401) * 2.3 + noise2(rawP * 0.012, s + 412) * 0.80;
    float ridgePhase = (rawP.x * 0.013 + rawP.y * 0.009) + macroFlow * 1.45;
    float f = fract(ridgePhase * 0.68);
    // Thick asymmetric paint ridge: builds up sharply to a proud palette-knife lip
    float ridge = smoothstep(0.0, 0.72, f) * (1.0 - smoothstep(0.72, 1.0, f));
    float heapedLip = smoothstep(0.60, 0.73, f) * (1.0 - smoothstep(0.73, 0.86, f));
    float mound = noise2(wp * 0.0085, s + 425) * 0.38;

    // Multi-scale painterly bristle striae + canvas/pigment micro-tooth!
    float bristle1 = noise2(vec2(ridgePhase * 6.5, rawP.y * 0.025 - rawP.x * 0.018), s + 449) * 0.15;
    float bristle2 = noise2(vec2(ridgePhase * 15.0, rawP.x * 0.06 + rawP.y * 0.04), s + 461) * 0.09;
    float dryTooth = noise2(rawP * 0.16, s + 477) * 0.045;

    r.height = -0.24 + 0.92 * ridge + 0.32 * heapedLip + 0.26 * mound + bristle1 + bristle2 + dryTooth;
    r.thickness = clamp(0.74 + 0.22 * ridge, 0.5, 1.0);
    // Unmixed pigment marbling along brushstroke ridges
    r.hueShift = mound * 42.0 + ridge * 24.0 + bristle1 * 48.0 + sin(macroFlow * 2.0) * 18.0;
    r.sat = 0.92;
    r.light = 0.44 + 0.18 * ridge + 0.13 * heapedLip + 0.06 * mound + 0.07 * bristle1 + 0.04 * bristle2;
    r.emissiveOrCavity = heapedLip * 0.10;
    r.rough = 0.62; // Satin-matte oil impasto, NOT glossy plastic!
    r.spec = 0.24;
    r.iridescence = 0.14;
    return r;
  }

  // MATERIAL 3: ORGANIC NETWORKS
  vec2 netWarp = vec2(noise2(rawP * 0.011, s + 509), noise2(rawP * 0.011, s + 523)) * 1.15
               + vec2(noise2(rawP * 0.028, s + 531), noise2(rawP * 0.028, s + 539)) * 0.35;
  float n1Rand;
  vec4 n1 = voronoi(rawP * 0.0125 + netWarp, s + 541, n1Rand);
  float n2Rand;
  vec4 n2 = voronoi(rawP * 0.032 + netWarp * 1.4, s + 563, n2Rand);

  float trunk = exp(-n1.y * 23.0);
  float capillary = exp(-n2.y * 30.0) * (0.55 + 0.45 * smoothstep(0.45, 0.0, n1.y));
  float tendril = exp(-abs(vein) * 32.0) * 0.45;
  float junction = clamp(trunk * capillary * 2.4, 0.0, 1.0);
  float web = max(trunk, max(capillary * 0.78, tendril));

  r.height = -0.38 + 0.84 * trunk + 0.48 * capillary + 0.22 * tendril + 0.30 * junction;
  r.thickness = clamp(0.20 + 0.70 * web, 0.1, 1.0);
  r.hueShift = 44.0 * trunk - 28.0 * capillary + 52.0 * junction + (n1Rand - 0.5) * 26.0;
  r.sat = 0.93;
  r.light = 0.16 + 0.56 * trunk + 0.32 * capillary + 0.16 * tendril + 0.24 * junction;
  r.emissiveOrCavity = 0.68 * trunk + 0.30 * capillary + 0.38 * junction - (1.0 - web) * 0.38;
  r.rough = 0.22;
  r.spec = 0.66;
  r.iridescence = 0.54;
  return r;
}

void main() {
  vec2 p = vec2(SRC_MIN_X + vUv.x * SRC_SPAN_X, SRC_MIN_Y + vUv.y * SRC_SPAN_Y);

  vec2 wp = p + vec2(field2(p + vec2(117.0, -83.0), uSeed), field2(p + vec2(-204.0, 67.0), uSeed + 39)) * 68.0;
  float edge = field2(p, uSeed + 17) * 0.29;

  // Softmax colony hue blending: eliminates harsh pixelated colour seams while keeping
  // bold, coherent macro colour territories!
  float best = -10.0;
  float ownerBirth = 0.1;
  float wSum = 0.0;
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
      float cw = exp(clamp((d + 0.55) * 6.5, -12.0, 12.0));
      float rad = radians(cm.z);
      hueVec += vec2(cos(rad), sin(rad)) * cw;
      wSum += cw;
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
  float strata = field2(wp * (0.55 + 0.3 * uComplexity), uSeed + 51) * 2.75 * (1.0 - calm * 0.45)
               + noise2(wp * 0.009, uSeed + 63) * 0.9;
  float vein = field2(wp * 2.5 + vec2(90.0, 0.0), uSeed + 76);

  // Smooth organic material coexistence across coherent macro territories
  float d0 = noise2(wp * 0.0036, uSeed + 701) + 0.32 * noise2(wp * 0.009, uSeed + 711);
  float band = clamp(1.95 + d0 * 2.45, 0.0, 3.999);
  int kindA = uMaterialStudy >= 0 ? uMaterialStudy : (uDiversity < 0.35 ? 2 : int(floor(band)));
  float blend = (uMaterialStudy >= 0 || uDiversity < 0.55) ? 0.0 : smoothstep(0.62, 1.0, fract(band)) * 0.52;
  int kindB = (kindA + 1) % 4;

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

  float slow = noise2(wp * 0.003, uSeed + 609);
  float domainHue = noise2(wp * 0.004, uSeed + 733) * 26.0;
  float rawHue = ownerTone + hueShift * (0.45 + 0.55 * uDiversity) + strata * (3.5 + 5.5 * uRichness) + domainHue;
  float mappedHue = mapPaletteHue(rawHue, uPalette);

  float finalSat = clamp(sat * (0.60 + 0.44 * uRichness) * (0.90 + 0.12 * slow), 0.22, 0.99);
  float finalLight = clamp(light * (0.88 + 0.22 * slow) + best * 0.05, 0.04, 0.95);
  if (uPalette == 3) finalLight *= 0.80;

  float birth = 0.02 + ownerBirth * 0.25 + 0.16 * clamp(1.0 - best, 0.0, 1.0) + 0.14 * clamp(abs(vein) * 4.0, 0.0, 1.0);

  float radH = radians(mappedHue);
  outGeo = vec4(height, thickness, birth, best + 1.0);
  // Store hue+sat as Cartesian vector (cos*sat, sin*sat) so GPU linear filtering
  // NEVER wraps 355°<->5° through 180° cyan/green!
  outCol = vec4(cos(radH) * finalSat, sin(radH) * finalSat, finalLight, emissiveOrCavity);
  outMat = vec4(rough, spec, iridescence, float(kindA));
}
`;

// Shared shading helper for Approaches A, B, and C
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
uniform float uErosion;
uniform float uComplexity;
uniform float uDepth;
uniform float uMemory;
uniform float uMemoryWeight;
uniform float uLightAngle;
uniform int uApproach;
uniform int uMonochrome;
uniform vec4 uTileRect;

float sampleWorldHeight(vec2 screenPos, out vec4 geo, out vec4 col, out vec4 mat, out vec2 srcPos, out float distH, out float viewA) {
  vec4 inv = inverseFlow(screenPos, uSink, uHorizon, uTime, uSeed, uSeedF,
                         uAttraction, uDistortion, uTurbulence, uDepth, uApproach >= 1);
  if (inv.z < 0.0) {
    geo = vec4(0.0, 0.0, 2.0, -1.0);
    col = vec4(0.0);
    mat = vec4(0.5, 0.0, 0.0, 0.0);
    srcPos = vec2(0.0);
    distH = -1.0;
    viewA = 0.0;
    return -185.0;
  }
  srcPos = inv.xy;
  distH = inv.z;
  viewA = inv.w;
  vec2 uv = srcToUv(srcPos);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    geo = vec4(0.0, 0.0, 2.0, -1.0);
    col = vec4(0.0);
    mat = vec4(0.5, 0.0, 0.0, 0.0);
    return -185.0;
  }
  geo = texture(uTexGeo, uv);
  col = texture(uTexCol, uv);
  mat = texture(uTexMat, uv);
  if (geo.w <= 0.0 || uTime < geo.z) {
    return -185.0;
  }
  float funnelZ = funnelElevation(distH, viewA, uDepth, uSeedF);
  float reliefAtten = smoothstep(0.0, 24.0, distH);
  float reliefAmp = (uApproach == 2 ? 26.0 : 22.0) * uDepth;
  float matZ = geo.x * reliefAmp * (0.42 + 0.58 * reliefAtten);
  return funnelZ + matZ;
}

float quickHeight(vec2 screenPos) {
  vec4 inv = inverseFlow(screenPos, uSink, uHorizon, uTime, uSeed, uSeedF,
                         uAttraction, uDistortion, uTurbulence, uDepth, uApproach >= 1);
  if (inv.z < 0.0) return -185.0;
  vec2 uv = srcToUv(inv.xy);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -185.0;
  vec4 geo = texture(uTexGeo, uv);
  if (geo.w <= 0.0 || uTime < geo.z) return -185.0;
  float funnelZ = funnelElevation(inv.z, inv.w, uDepth, uSeedF);
  float reliefAtten = smoothstep(0.0, 24.0, inv.z);
  float reliefAmp = (uApproach == 2 ? 26.0 : 22.0) * uDepth;
  return funnelZ + geo.x * reliefAmp * (0.42 + 0.58 * reliefAtten);
}

vec3 shadeSurface(vec2 screenPos, vec3 viewDir) {
  float radius = length(screenPos - uSink);
  vec3 bg = radius <= uHorizon ? vec3(0.007, 0.007, 0.018) : vec3(0.020, 0.020, 0.036);

  vec4 geo, col, mat;
  vec2 srcPos;
  float distH, viewA;
  float hC = sampleWorldHeight(screenPos, geo, col, mat, srcPos, distH, viewA);

  vec3 rgb = bg;
  if (distH >= 0.0 && geo.w > 0.0 && uTime >= geo.z) {
    // Subtle sculptural strain crevasses right at the lip of O (no distracting black spiderweb!)
    float strainProxy = clamp(exp(-distH / 34.0) * (0.45 + 0.30 * uDistortion + 0.25 * uTurbulence), 0.0, 1.0);
    float fissureShade = 1.0;
    if (strainProxy > 0.34 && uErosion > 0.01) {
      float frac = abs(field2(srcPos * 1.45 + vec2(70.0, -15.0), uSeed + 341));
      float er = clamp((strainProxy - 0.34) * 0.28 * uErosion, 0.0, 0.24);
      fissureShade = mix(0.28, 1.0, smoothstep(er * 0.2, er * 1.2, frac));
    }

    float hue = mod(degrees(atan(col.y, col.x)) + 360.0, 360.0);
    float sat = clamp(length(col.xy), 0.18, 0.99);
    float baseL = col.z;
    float emCav = col.w;
    float rough = mat.x;
    float specStr = mat.y;
    float irid = mat.z;
    float thickness = geo.y;

    float la = radians(uLightAngle);
    vec3 lightDir = normalize(vec3(cos(la) * 0.72, sin(la) * 0.72, 0.68));

    if (uApproach == 0) {
      float eps = 1.6;
      float hR = quickHeight(screenPos + vec2(eps, 0.0));
      float hL = quickHeight(screenPos - vec2(eps, 0.0));
      float hD = quickHeight(screenPos + vec2(0.0, eps));
      float hU = quickHeight(screenPos - vec2(0.0, eps));
      if (hR < -150.0) hR = hC;
      if (hL < -150.0) hL = hC;
      if (hD < -150.0) hD = hC;
      if (hU < -150.0) hU = hC;
      float dx = clamp((hR - hL) / (2.0 * eps), -2.4, 2.4);
      float dy = clamp((hD - hU) / (2.0 * eps), -2.4, 2.4);
      vec3 N = normalize(vec3(-dx * 0.38, -dy * 0.38, 1.0));
      float ndl = clamp(dot(N, lightDir), 0.0, 1.0);

      float funnelDark = clamp(1.0 - 0.78 * uDepth * (1.0 - clamp(distH / 68.0, 0.0, 1.0)), 0.12, 1.0);
      float lum = clamp((baseL * (0.72 + 0.48 * ndl) + max(0.0, emCav) * 0.22) * funnelDark * fissureShade, 0.025, 0.96);
      if (emCav < -0.45) lum *= 0.22;

      if (uMonochrome == 1) {
        rgb = vec3(lum);
      } else {
        rgb = spectralColor(hue + strainProxy * 14.0 * uDepth, sat, lum, ndl, irid * 0.45, N.z, thickness);
      }
    } else {
      // APPROACH B (2.5D Relief) & APPROACH C (3D Displaced Surface)
      float eps = 1.25;
      float hR = quickHeight(screenPos + vec2(eps, 0.0));
      float hL = quickHeight(screenPos - vec2(eps, 0.0));
      float hD = quickHeight(screenPos + vec2(0.0, eps));
      float hU = quickHeight(screenPos - vec2(0.0, eps));

      if (hR < -155.0) hR = hC - 8.0 * uDepth;
      if (hL < -155.0) hL = hC - 8.0 * uDepth;
      if (hD < -155.0) hD = hC - 8.0 * uDepth;
      if (hU < -155.0) hU = hC - 8.0 * uDepth;

      float dHx = clamp((hR - hL) / (2.0 * eps), -4.8, 4.8);
      float dHy = clamp((hD - hU) / (2.0 * eps), -4.8, 4.8);
      vec3 N = normalize(vec3(-dHx, -dHy, 1.0));

      // Real ray-marched height-field self-shadowing (12 steps toward lightDir)
      float shadow = 1.0;
      if (uDepth > 0.05) {
        vec2 stepDir = normalize(lightDir.xy);
        float raySlope = lightDir.z / max(0.25, length(lightDir.xy));
        float maxOcc = 0.0;
        for (int k = 1; k <= 12; k++) {
          float dist = float(k) * 2.5;
          float hSample = quickHeight(screenPos + stepDir * dist);
          if (hSample > -155.0) {
            float expected = hC + dist * raySlope * 0.68;
            float occ = (hSample - expected) / (dist * 0.42 + 4.2);
            maxOcc = max(maxOcc, occ);
          }
        }
        shadow = clamp(1.0 - maxOcc * 1.22 * clamp(uDepth, 0.0, 1.35), 0.16, 1.0);
      }

      // Height-field Ambient Occlusion (6-tap local crevice darkening)
      float aoSum = 0.0;
      const float AO_R = 4.6;
      for (int k = 0; k < 6; k++) {
        float ang = float(k) * (TAU / 6.0) + 0.3;
        float hs = quickHeight(screenPos + vec2(cos(ang), sin(ang)) * AO_R);
        if (hs > -155.0) {
          aoSum += clamp((hs - hC) * 0.09, 0.0, 0.58);
        }
      }
      float ao = clamp(1.0 - aoSum * 0.50 * uDepth, 0.28, 1.0);

      float ndl = clamp(dot(N, lightDir), 0.0, 1.0);
      vec3 fillDir = normalize(vec3(-lightDir.x * 0.65, -lightDir.y * 0.65, 0.55));
      float fill = clamp(dot(N, fillDir), 0.0, 1.0) * 0.22;
      float ndv = clamp(dot(N, viewDir), 0.05, 1.0);
      float fresnel = pow(1.0 - ndv, 3.0);

      vec3 Hvec = normalize(lightDir + viewDir);
      float ndh = clamp(dot(N, Hvec), 0.0, 1.0);
      float shininess = mix(120.0, 14.0, rough);
      float spec = pow(ndh, shininess) * specStr * shadow * (0.45 + 0.55 * uDepth);

      // Sculptural throat attenuation: lit inner funnel wall catches raking sheen,
      // shadow inner wall plunges into deep velvet chromatic abyss!
      float throatBase = mix(0.08, 1.0, smoothstep(0.0, 62.0, distH));
      float throatLitBoost = mix(1.0 + 0.72 * ndl * shadow, 1.0, smoothstep(0.0, 68.0, distH));
      float throatDepth = clamp(throatBase * throatLitBoost, 0.04, 1.0);

      float direct = ndl * shadow;
      float lit = (0.24 * ao + 0.76 * direct + fill * ao) * throatDepth;
      float lum = baseL * (0.34 + 1.00 * lit) * fissureShade;

      float glow = max(0.0, emCav) * (0.28 + 0.20 * fresnel) * throatDepth * fissureShade;
      lum += glow + spec * 0.44 + fresnel * irid * 0.16 * ao * throatDepth;

      if (emCav < -0.15) {
        float cavAmt = clamp((-emCav - 0.15) / 0.70, 0.0, 1.0);
        lum = mix(lum, 0.036 + 0.055 * fresnel, cavAmt * 0.90);
      }

      if (uMonochrome == 1) {
        rgb = vec3(clamp(lum, 0.015, 0.98));
      } else {
        rgb = spectralColor(hue, sat, clamp(lum, 0.015, 0.98), shadow * ndl, irid, ndv, thickness);
        if (spec > 0.14) {
          vec3 glintCol = mix(vec3(1.0, 0.98, 0.91), spectralColor(hue + 38.0, 0.55, 0.92, 1.0, irid, ndv, thickness), 0.44);
          rgb = mix(rgb, glintCol, clamp((spec - 0.14) * 0.74, 0.0, 0.68));
        }
      }
    }
  }

  // Palette-accurate Spectral Memory Halo around O
  if (radius > uHorizon && uMemoryWeight > 0.0 && uMemory > 0.0) {
    float angle = atan(screenPos.y - uSink.y, screenPos.x - uSink.x);
    float thick = (4.2 + 1.8 * noise2(vec2(angle * 8.0, uSeedF * 0.2), uSeed + 811)) * (uTime > 0.94 ? 1.6 : 1.0);
    float edge = uHorizon + thick;
    if (radius < edge) {
      float u = fract((angle + PI) / TAU);
      vec3 memCol = texture(uTexMemory, vec2(u, 0.5)).rgb;
      if (uMonochrome == 1) {
        memCol = vec3(dot(memCol, vec3(0.299, 0.587, 0.114)));
      }
      float falloff = pow(1.0 - (radius - uHorizon) / thick, 1.35);
      float trace = clamp(uMemory * (uTime > 0.94 ? 0.85 : 0.34) * falloff, 0.0, 0.92);
      rgb = mix(rgb, memCol * 1.28, trace);
    }
  }

  if (uTime < 0.11 && abs(radius - uHorizon) < 0.9) {
    rgb = vec3(0.10, 0.095, 0.14);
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
// Smoothed 5-tap vertex height eliminates jagged triangle-edge artifacts while preserving
// true 3D foreground-over-background occlusion, perspective foreshortening, and deep funnel!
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
uniform vec4 uTileRect;

out vec2 vScreenPos;
out vec3 vWorldPos;
out vec3 vCamPos;
out float vInsideVoid;

float sampleSmoothGeoH(vec2 uv) {
  vec2 d = vec2(2.5 / 1536.0);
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
                         uAttraction, uDistortion, uTurbulence, uDepth, true);
  float z = -195.0 * max(0.35, uDepth);
  vInsideVoid = 1.0;

  if (inv.z >= 0.0) {
    vec2 uv = srcToUv(inv.xy);
    if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
      vec4 geo = texture(uTexGeo, uv);
      if (geo.w > 0.0 && uTime >= geo.z) {
        float funnelZ = funnelElevation(inv.z, inv.w, uDepth, uSeedF);
        float reliefAtten = smoothstep(0.0, 24.0, inv.z);
        float smoothH = sampleSmoothGeoH(uv);
        float matZ = smoothH * (24.0 * uDepth) * (0.42 + 0.58 * reliefAtten);
        z = funnelZ + matZ;
        vInsideVoid = 0.0;
      }
    }
  } else {
    float r = length(aGridPos - uSink);
    z = -215.0 * max(0.35, uDepth) - (uHorizon - r) * 0.6;
  }

  vec3 worldPos = vec3(aGridPos.x - W * 0.5, -(aGridPos.y - H * 0.5), z);
  vWorldPos = worldPos;

  float camDist = 600.0;
  float tiltRad = uTilt * 0.48;
  vec3 camPos = vec3(0.0, -sin(tiltRad) * camDist * 0.60, cos(tiltRad) * camDist);
  vCamPos = camPos;

  vec3 target = vec3((uSink.x - W * 0.5) * 0.25, -(uSink.y - H * 0.5) * 0.25, -24.0 * uDepth);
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

  float ndcX = ((px - uTileRect.x) / uTileRect.z) * 2.0 - 1.0;
  float ndcY = 1.0 - ((py - uTileRect.y) / uTileRect.w) * 2.0;
  float ndcZ = clamp((vz - 120.0) / 1400.0, 0.0, 1.0) * 2.0 - 1.0;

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
in float vInsideVoid;

out vec4 fragColor;

void main() {
  vec3 viewDir = normalize(vCamPos - vWorldPos);
  vec3 color = shadeSurface(vScreenPos, viewDir);
  fragColor = vec4(color, 1.0);
}
`;
