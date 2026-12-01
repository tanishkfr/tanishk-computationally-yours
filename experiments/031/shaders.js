// 031: Controlled Complexity — WebGL2 GLSL ES 3.00 shaders
// Balances 029's intricate procedural mark-making with 030's compositional hierarchy:
// - Rich polarized-mineral & 020-marbling material character even in quiet areas (NO flat vector blocks!)
// - Incomplete, irregular, varying-thickness crystal fractures (NO stained-glass Voronoi outlines!)
// - Multiscale organic nested fluid cells (NO simplified vector ovals!)
// - C1-smooth funnel projection for a razor-clean horizon silhouette at 3x / A2!
// - ZERO metallic shading, ZERO specular highlights, ZERO glossy cloth.

const COMMON_GLSL = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

const float W = 420.0;
const float H = 594.0;
const float TAU = 6.28318530718;
const float PI = 3.14159265359;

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

vec4 voronoi(vec2 p, int s) {
  vec2 g = floor(p);
  int gx = int(g.x);
  int gy = int(g.y);
  float d1 = 10.0;
  float d2 = 10.0;
  float r1 = 0.0;
  float r2 = 0.0;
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
        r1 = hash2i(xx, yy, s + 29);
        r2 = hash2i(xx, yy, s + 47);
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  float n1 = sqrt(d1);
  float n2 = sqrt(d2);
  return vec4(n1, n2 - n1, r1, r2);
}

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
  return a + time * (0.50 + 112.0 / (r + 118.0) + 1.02 * outer
    + distortion * (0.085 * sin(3.0 * a + seedF * 0.23) + 0.09 * sin(2.0 * a + r * 0.012 + seedF))
    + eddy);
}

float unprojectRadius(float viewR, float horizon, float depth) {
  float d = max(0.0, viewR - horizon);
  float k = 0.48 * clamp(depth, 0.0, 1.5);
  float flatD = d / max(0.20, 1.0 - k);
  for (int i = 0; i < 4; i++) {
    float e = exp(-flatD / 76.0);
    float f = flatD * (1.0 - k * e) - d;
    float df = 1.0 - k * e * (1.0 - flatD / 76.0);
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

// C1-smooth asymmetric funnel surface (continuous right through r = uHorizon -> razor-clean circular O!)
float funnelDepthSmooth(float r, float horizon, float angle, float depth, float seedF) {
  float asym = 1.0 + 0.28 * sin(angle + seedF * 0.65) + 0.14 * cos(2.0 * angle - seedF * 0.4);
  float dEff = max(0.0, r - horizon * 0.72);
  float throat = -195.0 * exp(-dEff / (58.0 * asym));
  float bowl = -52.0 * exp(-dEff / 225.0);
  return (throat + bowl) * depth;
}

vec3 hslToRgb(float h, float s, float l) {
  float hh = mod(mod(h, 360.0) + 360.0, 360.0) / 30.0;
  float a = s * min(l, 1.0 - l);
  vec3 k = mod(vec3(0.0, 8.0, 4.0) + hh, 12.0);
  return l - a * clamp(min(k - 3.0, 9.0 - k), -1.0, 1.0);
}
`;

export const FUNNEL_VERT =
  COMMON_GLSL +
  /* glsl */ `
layout(location = 0) in vec2 aGridPos;

uniform vec2 uSink;
uniform float uHorizon;
uniform float uSeedF;
uniform float uDepth;
uniform int uPassMode;
uniform vec4 uTileRect;

out vec2 vScreenPos;
out float vDepthNorm;

void main() {
  vScreenPos = aGridPos;

  float r = length(aGridPos - uSink);
  float ang = atan(aGridPos.y - uSink.y, aGridPos.x - uSink.x);
  // Smooth continuous elevation across horizon eliminates jagged polygon silhouettes at 3x / A2!
  float z = funnelDepthSmooth(r, uHorizon, ang, uDepth, uSeedF);

  vDepthNorm = clamp(-z / max(40.0, 240.0 * max(0.3, uDepth)), 0.0, 1.0);

  vec3 worldPos = vec3(aGridPos.x - W * 0.5, -(aGridPos.y - H * 0.5), z);
  float camDist = uPassMode >= 2 ? 535.0 : 565.0;
  float tiltRad = (uPassMode >= 2 ? 0.29 : 0.24) * 0.55 * clamp(uDepth, 0.0, 1.4);
  vec3 camPos = vec3(0.0, -sin(tiltRad) * camDist * 0.62, cos(tiltRad) * camDist);

  vec3 target = vec3((uSink.x - W * 0.5) * 0.22, -(uSink.y - H * 0.5) * 0.22, -26.0 * uDepth);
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
  float ndcZ = clamp((vz - 100.0) / 1500.0, 0.0, 1.0) * 2.0 - 1.0;

  gl_Position = vec4(ndcX, ndcY, ndcZ, 1.0);
}
`;

export const FUNNEL_FRAG =
  COMMON_GLSL +
  /* glsl */ `
in vec2 vScreenPos;
in float vDepthNorm;
out vec4 fragColor;

uniform int uSeed;
uniform float uSeedF;
uniform vec2 uSink;
uniform float uHorizon;
uniform float uTime;
uniform int uColonyCount;
uniform vec4 uColonyPos[28];
uniform vec4 uColonyMeta[28];
uniform int uColonyMat[28];

uniform float uAttraction;
uniform float uDistortion;
uniform float uTurbulence;
uniform float uDensity;        // Controlled Complexity: 0.35 calm-rich .. 0.70 balanced .. 1.15 intricate
uniform float uMarkScale;
uniform float uRichness;
uniform float uDepth;
uniform float uMemory;
uniform float uMemoryWeight;
uniform int uPassMode;         // 0=Pass A (Intermediate Texture), 1=Pass B (+Optical Colour & Interacting Materials), 2=Pass C (+Depth & Hyperspeed)
uniform int uMaterialStudy;    // -1=mixed, 0..5=isolate material
uniform int uMonochrome;
uniform float uPixelScale;
uniform sampler2D uTexMemory;

// Polarized-mineral & 020-marbling internal character: ensures NO broad region ever looks like flat vector!
vec3 organicPigmentBase(vec2 p, vec2 wp, float baseHue, float satBoost, float detailAmt, int s) {
  float m1 = field2(wp * 0.65, s + 83);
  float m2 = field2(wp * 1.55 + vec2(31.0, -47.0), s + 97);
  // Subtle internal optical colour variation within the same colour territory
  float hueDrift = m1 * 34.0 + m2 * 18.0 * detailAmt;
  float lightDrift = m1 * 0.10 + m2 * 0.06 * detailAmt;
  // Localized 020-like organic grain (NOT uniform noise everywhere!)
  float grainMask = smoothstep(0.15, 0.65, noise2(wp * 0.016, s + 107));
  float fineTooth = noise2(p * 0.42, s + 109) * 0.055 * grainMask * detailAmt;
  return hslToRgb(mod(baseHue + hueDrift + 360.0, 360.0),
                  clamp((0.80 + 0.12 * m2) * satBoost, 0.32, 0.94),
                  clamp(0.45 + lightDrift + fineTooth, 0.18, 0.74));
}

// Evaluates ONE of the 6 refined Controlled-Complexity materials:
// detailAmt (0..1): 0.25 = rich quiet mineral area; 1.0 = intricate microscopic/printmaking zone!
vec4 evalMaterial(int matId, vec2 p, vec2 wp, float baseHue, float strain, float mScale, float detailAmt, int s) {
  float satBoost = clamp(0.68 + 0.32 * uRichness, 0.35, 1.04);
  vec3 inkDark = vec3(0.055, 0.048, 0.072);
  vec3 paperCream = vec3(0.955, 0.925, 0.855);

  if (matId == 0) {
    // 0 · CRYSTALLINE MINERAL (NO stained-glass thick black Voronoi outlines!)
    // Irregular, incomplete, branching fractures of varying thickness + internal polarized mineral
    // cleavage transitions & smaller contrasting crystal inclusions!
    float sc = (0.013 + 0.008 * strain) * mScale;
    vec2 rockWarp = vec2(field2(p * 0.75, s + 101), field2(p * 0.75 + vec2(43.0, -29.0), s + 113)) * 0.32;
    vec4 f1 = voronoi(p * sc + rockWarp, s + 127);
    vec4 f2 = voronoi(p * sc * 2.55 + rockWarp * 1.2, s + 139);
    vec4 f3 = voronoi(p * sc * 5.2 + rockWarp * 0.8, s + 151);

    // Incomplete, varying-thickness fractures (broken naturally where gate < 0!)
    float fracGate1 = smoothstep(-0.12, 0.38, noise2(p * 0.022, s + 163));
    float fracGate2 = smoothstep(-0.05, 0.45, noise2(p * 0.048, s + 173)) * detailAmt;
    float w1 = mix(0.006, 0.026, 0.5 + 0.5 * noise2(p * 0.035, s + 181));
    float crack1 = (1.0 - smoothstep(w1 * 0.35, w1 * 1.25, f1.y)) * fracGate1;
    float crack2 = (1.0 - smoothstep(0.006, 0.024, f2.y)) * fracGate2 * 0.78;
    float microVein = (1.0 - smoothstep(0.005, 0.018, f3.y)) * detailAmt * smoothstep(0.18, 0.0, f1.y) * 0.48;

    // Internal polarized mineral colour transitions & smaller optical inclusions
    float opticalShift = (f1.z - 0.5) * 48.0 + (f2.z - 0.5) * 26.0 * detailAmt + field2(wp * 1.1, s + 191) * 22.0;
    float internalCleavage = sin(dot(p, vec2(cos(f1.z * TAU), sin(f1.z * TAU))) * 0.16 + field2(p * 0.8, s + 197) * 2.0) * 0.05 * detailAmt;
    float l = clamp(0.36 + 0.24 * f1.z + 0.10 * (f2.w - 0.5) * detailAmt + internalCleavage, 0.16, 0.76);
    vec3 col = hslToRgb(mod(baseHue + opticalShift + 360.0, 360.0), clamp(0.85 * satBoost, 0.34, 0.95), l);

    // Delicate pale mineral fracture glint (subtle ivory/pale tint, NOT heavy black borders!)
    float brightFracture = (1.0 - smoothstep(0.008, 0.030, abs(f1.y - 0.022))) * step(0.55, f1.w) * fracGate1;
    col = mix(col, mix(paperCream, hslToRgb(mod(baseHue + 42.0, 360.0), 0.70, 0.80), 0.45), brightFracture * 0.58);
    // Dark mineral ink only along incomplete deep fissures
    vec3 deepMineral = hslToRgb(mod(baseHue + 18.0, 360.0), 0.72, 0.10);
    col = mix(col, deepMineral, clamp(crack1 * 0.78 + crack2 * 0.62 + microVein * 0.55, 0.0, 0.88));
    float mono = clamp(0.30 + 0.46 * f1.z + 0.14 * (f2.w - 0.5) * detailAmt + brightFracture * 0.22 - crack1 * 0.52 - crack2 * 0.32, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 1) {
    // 1 · FLOWING ENGRAVED CONTOURS: Long uninterrupted paths with varying line spacing
    // & polarized marbled pigment bands underneath!
    float smoothFlow = noise2(wp * 0.0055, s + 201) * 5.0 + field2(wp * 0.55, s + 219) * 1.65;
    float spacing = mix(2.4, 5.8, clamp(strain * 0.65 + detailAmt * 0.55, 0.0, 1.0)) * mScale;
    float phase = smoothFlow * spacing + (wp.x * 0.015 - wp.y * 0.011) * spacing;

    float w1 = sin(phase);
    float w2 = sin(phase * 0.5 + field2(wp * 0.7, s + 233) * 1.8);
    float inkLine = 1.0 - smoothstep(0.04, 0.16, abs(w1));
    float fineLightLine = (1.0 - smoothstep(0.03, 0.11, abs(w2))) * (0.35 + 0.65 * detailAmt);
    float ribbon = 0.5 + 0.5 * sin(phase * 0.28);

    vec3 baseCol = organicPigmentBase(p, wp, baseHue + (ribbon - 0.5) * 34.0, satBoost, detailAmt, s + 241);
    vec3 deepInk = hslToRgb(mod(baseHue + 14.0, 360.0), 0.78, 0.11);
    vec3 col = mix(baseCol, deepInk, inkLine * (0.42 + 0.48 * detailAmt));
    col = mix(col, mix(paperCream, hslToRgb(mod(baseHue - 26.0 + 360.0, 360.0), 0.78, 0.80), 0.45), fineLightLine * 0.72);
    float mono = clamp(0.28 + 0.42 * ribbon - inkLine * 0.46 + fineLightLine * 0.36, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 2) {
    // 2 · DIRECTIONAL GRANULAR STIPPLING & HYPERSPEED STREAKS
    // Preserves 029's beloved elongated golden/amber marks + 030's gravitational direction,
    // with rich variation in dot length, clustering, and marbled pigment base!
    float densityZone = clamp(0.45 + 0.55 * noise2(wp * 0.008, s + 331) + strain * 0.52 + (detailAmt - 0.5) * 0.45, 0.08, 1.0);
    float sc = (0.052 + 0.052 * densityZone) * mScale;
    vec4 g1 = voronoi(p * sc, s + 307);
    vec4 g2 = voronoi(p * sc * 2.3 + vec2(17.3, -9.1), s + 319);

    float r1 = mix(0.11, 0.40, densityZone * (0.35 + 0.65 * g1.z));
    float dot1 = 1.0 - smoothstep(r1 - 0.05, r1 + 0.04, g1.x);
    float r2 = mix(0.09, 0.32, densityZone * g2.z);
    float dot2 = (1.0 - smoothstep(r2 - 0.05, r2 + 0.04, g2.x)) * smoothstep(0.20, 0.72, densityZone);

    vec3 groundCol = organicPigmentBase(p, wp, baseHue - 18.0, satBoost, detailAmt * 0.7, s + 347);
    vec3 brightDot = hslToRgb(mod(baseHue + 12.0 + g1.w * 16.0, 360.0), clamp(0.95 * satBoost, 0.45, 0.98), 0.60 + 0.16 * g1.z);
    vec3 deepDot = hslToRgb(mod(baseHue - 30.0 + 360.0, 360.0), 0.88, 0.20);

    vec3 col = mix(groundCol, brightDot, dot1 * (0.48 + 0.48 * densityZone));
    col = mix(col, mix(paperCream, brightDot, 0.35), dot2 * step(0.42, g2.w) * 0.86);
    col = mix(col, deepDot, dot2 * step(g2.w, 0.24) * 0.78);
    float mono = clamp(0.24 + 0.54 * dot1 * (0.48 + 0.52 * densityZone) + 0.28 * dot2 * step(0.42, g2.w) - 0.16 * dot2 * step(g2.w, 0.24), 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 3) {
    // 3 · MULTISCALE ORGANIC FLUID CELLS (NO simplified vector ovals!)
    // 3-scale domain-warped organic cells with smaller cells nested inside larger ones,
    // irregular varying-thickness membranes, and subtle internal colour transitions!
    vec2 cellWarp = vec2(field2(p + vec2(37.0, -51.0), s + 401), field2(p + vec2(-61.0, 29.0), s + 419)) * 1.25;
    float sc = 0.0155 * mScale;
    vec4 c1 = voronoi(p * sc + cellWarp, s + 431);
    vec4 c2 = voronoi(p * sc * 2.55 + cellWarp * 1.45, s + 449);
    vec4 c3 = voronoi(p * sc * 5.4 + cellWarp * 1.9, s + 463);

    float memVar = 0.6 + 0.5 * noise2(p * 0.032, s + 471);
    float outerMem = 1.0 - smoothstep(0.012 * memVar, 0.048 * memVar, c1.y);
    float nestedMem = (1.0 - smoothstep(0.012, 0.044, c2.y)) * (0.35 + 0.65 * detailAmt) * smoothstep(0.05, 0.18, c1.y);
    float microMem = (1.0 - smoothstep(0.010, 0.036, c3.y)) * detailAmt * 0.45 * smoothstep(0.06, 0.18, c2.y);

    // Organic irregular internal cavity (warped by micro-field so it's NEVER a vector oval!)
    float cavityWarp = field2(p * 1.8, s + 479) * 0.12;
    float hasCavity = step(0.42, c1.w);
    float poreR = 0.20 + 0.12 * c1.z;
    float cavity = (1.0 - smoothstep(poreR - 0.05, poreR + 0.04, c1.x + cavityWarp)) * hasCavity;
    float poreRing = (1.0 - smoothstep(0.014, 0.048, abs(c1.x + cavityWarp - poreR))) * hasCavity;

    // Rich internal marbled colour variation inside each cell!
    float internalHue = baseHue + (c1.z - 0.5) * 48.0 + (c2.z - 0.5) * 28.0 * detailAmt + field2(wp * 1.1, s + 487) * 18.0;
    vec3 cellBody = organicPigmentBase(p, wp, internalHue, satBoost, detailAmt, s + 491);
    vec3 rimCol = hslToRgb(mod(baseHue - 34.0 + 360.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.66);
    vec3 deepInterior = hslToRgb(mod(baseHue + 22.0, 360.0), 0.76, 0.085);

    vec3 col = mix(cellBody, deepInterior, cavity * 0.90);
    col = mix(col, rimCol, clamp(outerMem * 0.82 + poreRing * 0.85, 0.0, 0.92));
    col = mix(col, inkDark, clamp(nestedMem * 0.58 + microMem * 0.42, 0.0, 0.78));
    float mono = clamp(0.36 + 0.28 * c1.z - cavity * 0.54 + max(outerMem, poreRing) * 0.44 - nestedMem * 0.24 - microMem * 0.12, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 4) {
    // 4 · 020-INSPIRED ORGANIC MARBLED PIGMENT & LOCALIZED BROKEN MARKS (NO flat vector fills!)
    float marble1 = field2(wp * 0.72, s + 557);
    float marble2 = field2(wp * 1.85 + vec2(41.0, -33.0), s + 569);
    float marbleVein = 1.0 - smoothstep(0.015, 0.052, abs(marble1 + marble2 * 0.35));
    float fineCrack = (1.0 - smoothstep(0.010, 0.030, abs(marble2))) * detailAmt * 0.55;

    float ang = field2(wp * 0.45, s + 503) * PI;
    float ca = cos(ang), sa = sin(ang);
    vec2 rotP = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
    float sc = 0.048 * mScale;
    float stroke = smoothstep(0.18, 0.42, noise2(vec2(rotP.x * sc * 0.22, rotP.y * sc * 1.75), s + 521));
    float localMarks = stroke * (0.28 + 0.72 * detailAmt);

    vec3 col = organicPigmentBase(p, wp, baseHue + marble1 * 38.0, satBoost, detailAmt, s + 577);
    vec3 markCol = hslToRgb(mod(baseHue + 26.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.64);
    vec3 veinInk = hslToRgb(mod(baseHue - 18.0 + 360.0, 360.0), 0.80, 0.12);

    col = mix(col, markCol, localMarks * 0.76);
    col = mix(col, veinInk, clamp(marbleVein * 0.68 + fineCrack * 0.50, 0.0, 0.85));
    float mono = clamp(0.32 + 0.34 * (0.5 + 0.5 * marble1) + 0.32 * localMarks - marbleVein * 0.38 - fineCrack * 0.20, 0.04, 0.96);
    return vec4(col, mono);
  }

  // 5 · ORGANIC BRANCHING DENDRITIC NETWORKS (heavily domain-warped -> organic vascular, NOT polygonal!)
  vec2 nWarp = vec2(field2(p * 0.95, s + 601), field2(p * 0.95 + vec2(-49.0, 37.0), s + 613)) * 1.65;
  float sc = 0.0165 * mScale;
  vec4 n1 = voronoi(p * sc + nWarp, s + 631);
  vec4 n2 = voronoi(p * sc * 2.55 + nWarp * 1.45, s + 647);
  vec4 n3 = voronoi(p * sc * 5.2 + nWarp * 1.9, s + 653);

  float weightVar = 0.60 + 0.55 * noise2(p * 0.022, s + 659);
  float trunkW = mix(0.046, 0.022, strain) * weightVar;
  float trunk = (1.0 - smoothstep(trunkW * 0.28, trunkW * 1.12, n1.y)) * (0.45 + 0.55 * detailAmt);
  float cap = (1.0 - smoothstep(0.010, 0.036, n2.y)) * detailAmt * smoothstep(0.36, 0.0, n1.y);
  float tendril = (1.0 - smoothstep(0.008, 0.028, n3.y)) * detailAmt * 0.45 * smoothstep(0.25, 0.0, n2.y);

  vec3 groundCol = organicPigmentBase(p, wp, baseHue + 10.0, satBoost, detailAmt * 0.8, s + 673);
  groundCol *= 0.64; // deeper matte ground so intricate luminous veins sing!
  vec3 veinCol = hslToRgb(mod(baseHue - 16.0 + 360.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.66);
  vec3 col = mix(groundCol, veinCol, clamp(trunk * 0.92 + cap * 0.68 + tendril * 0.45, 0.0, 0.96));
  col = mix(col, paperCream, clamp(trunk * cap * 1.35, 0.0, 0.85));
  float mono = clamp(0.16 + 0.12 * n1.z + 0.64 * trunk + 0.30 * cap + 0.16 * tendril, 0.04, 0.96);
  return vec4(col, mono);
}

void main() {
  float radius = length(vScreenPos - uSink);
  float aa = max(0.32, 0.95 / max(1.0, uPixelScale));
  vec3 voidCol = vec3(0.007, 0.007, 0.013);
  vec3 spaceBg = vec3(0.016, 0.015, 0.022);
  float outsideVoid = smoothstep(uHorizon - aa, uHorizon + aa, radius);
  vec3 bg = mix(voidCol, spaceBg, outsideVoid);

  vec4 inv = inverseFlow(vScreenPos, uSink, uHorizon, uTime, uSeed, uSeedF,
                         uAttraction, uDistortion, uTurbulence, uDepth);
  vec3 rgb = bg;

  if (inv.z >= 0.0) {
    vec2 srcPos = inv.xy;
    float distH = inv.z;

    vec2 wp = srcPos + vec2(field2(srcPos + vec2(117.0, -83.0), uSeed), field2(srcPos + vec2(-204.0, 67.0), uSeed + 39)) * 62.0;
    float edgeWarp = field2(srcPos, uSeed + 17) * 0.28;

    float best1 = -10.0, best2 = -10.0;
    int mId1 = 0, mId2 = 1;
    float hue1 = 0.0, hue2 = 180.0;
    float birth1 = 0.1;

    for (int i = 0; i < 28; i++) {
      if (i >= uColonyCount) break;
      vec4 cp = uColonyPos[i];
      vec4 cm = uColonyMeta[i];
      vec2 dv = wp - cp.xy;
      float u = (cm.x * dv.x + cm.y * dv.y) / cp.z;
      float v = (-cm.y * dv.x + cm.x * dv.y) / cp.w;
      float d = 1.0 - length(vec2(u, v)) + edgeWarp;
      if (d > best1) {
        best2 = best1; mId2 = mId1; hue2 = hue1;
        best1 = d; mId1 = uColonyMat[i]; hue1 = cm.z; birth1 = cm.w;
      } else if (d > best2) {
        best2 = d; mId2 = uColonyMat[i]; hue2 = cm.z;
      }
    }

    if (best1 >= -0.27) {
      // Multi-scale irregular hyperspeed stream birth matching universe.js!
      float srcAng = atan(srcPos.y - uSink.y, srcPos.x - uSink.x);
      float srcR = length(srcPos - uSink);
      float aWarp = srcAng + noise2(srcPos * 0.0036, uSeed + 709) * 0.52 + noise2(srcPos * 0.011, uSeed + 719) * 0.14;
      float clusterGate = 0.45 + 0.55 * sin(aWarp * 2.5 + uSeedF * 0.9);
      float majorStream = abs(sin(aWarp * 5.0 + uSeedF * 0.7 + srcR * 0.0032));
      float fineTraj = abs(sin(aWarp * 19.0 - uSeedF * 1.3 + srcR * 0.0068));
      float edgeFrag = abs(field2(srcPos * 1.4, uSeed + 733)) * 0.22;
      float streamLead = clamp((majorStream * 0.58 + fineTraj * 0.42) * (0.55 + 0.75 * clusterGate) + edgeFrag, 0.0, 1.0);
      float birth = 0.03 + birth1 * 0.24 + 0.12 * clamp(1.0 - best1, 0.0, 1.0) + 0.21 * streamLead;

      if (uTime >= birth) {
        float emerge = smoothstep(0.0, 0.11, uTime - birth);
        float strain = clamp(exp(-distH / 84.0) * (0.45 + 0.32 * uDistortion + 0.25 * uTurbulence), 0.0, 1.0);

        // CONTROLLED COMPLEXITY: structural texture density modulates between rich quiet mineral planes (0.28)
        // and intricate microscopic printmaking complexity (1.0), NEVER collapsing to flat vector blocks!
        float complexityWave = 0.5 + 0.5 * (noise2(wp * 0.0048, uSeed + 701) * 0.65 + noise2(wp * 0.012, uSeed + 713) * 0.35);
        float detailAmt = clamp(mix(0.24, 1.0, complexityWave) * (0.45 + 0.85 * uDensity) + strain * 0.28, 0.22, 1.15);

        float mScale = uMarkScale * mix(0.86, 1.45, strain * uDepth);

        int idA = uMaterialStudy >= 0 ? uMaterialStudy : mId1;
        int idB = uMaterialStudy >= 0 ? uMaterialStudy : mId2;
        float effHue1 = hue1;

        // Pass B+: Rich internal colour variation & nested secondary materials within territories
        if (uMaterialStudy < 0 && uPassMode >= 1) {
          float nestField = noise2(wp * 0.0072, uSeed + 739);
          if (nestField > 0.34) {
            idA = (mId1 + 1 + int(floor(hash2i(mId1, uSeed, 743) * 3.0))) % 6;
          }
          // Organic contrasting inclusions & neighbouring colour transitions inside broad regions
          float incField = field2(wp * 0.95, uSeed + 757);
          if (incField > 0.42) {
            effHue1 = mod(hue1 + mix(52.0, 148.0, smoothstep(0.42, 0.68, incField)), 360.0);
          }
        }

        vec4 mA = evalMaterial(idA, srcPos, wp, effHue1, strain, mScale, detailAmt, uSeed);

        // Organic boundary interleaving (shared irregular marbled boundaries, NO isolated blocks!)
        float gap = best1 - best2;
        float interleaveNoise = field2(srcPos * 1.05, uSeed + 773) * 0.24;
        float blendW = (uMaterialStudy >= 0 || best2 < -0.35) ? 0.0 : smoothstep(0.32, -0.04, gap + interleaveNoise) * 0.54;

        vec4 combined = mA;
        if (blendW > 0.01) {
          vec4 mB = evalMaterial(idB, srcPos, wp, hue2, strain, mScale, detailAmt, uSeed + 37);
          float overprint = smoothstep(0.26, 0.74, blendW + (mB.w - mA.w) * 0.28);
          combined = mix(mA, mB, overprint);
        }

        vec3 matRgb = uMonochrome == 1 ? vec3(combined.w) : combined.rgb;

        // Fine contrasting ivory & gold mineral deposits / hairline veins (020 lineage)
        float vein = field2(wp * 2.1 + vec2(90.0, 0.0), uSeed + 76);
        float seamProx = exp(-max(0.0, gap) * 12.0);
        float ivoryHairline = (1.0 - smoothstep(0.008, 0.028, abs(vein))) * (0.22 + 0.78 * seamProx);
        float ivoryDeposit = smoothstep(0.60, 0.74, field2(wp * 0.90, uSeed + 853)) * seamProx;
        float accentAmt = clamp(ivoryHairline * 0.65 + ivoryDeposit * 0.55, 0.0, 0.80);
        vec3 ivoryGold = mix(vec3(0.96, 0.93, 0.85), vec3(0.96, 0.79, 0.36), step(0.50, noise2(wp * 0.02, uSeed + 863)));
        if (uMonochrome == 1) ivoryGold = vec3(0.96);
        matRgb = mix(matRgb, ivoryGold, accentAmt);

        // Pass C: Subtle converging depth-strata & crisp lip depth (NO muddy broad radial smudge!)
        if (uPassMode >= 2 && uDepth > 0.05) {
          float ang = atan(vScreenPos.y - uSink.y, vScreenPos.x - uSink.x);
          float asymR = distH * (1.0 + 0.22 * sin(ang + uSeedF * 0.65));
          float depthRings = sin(log(asymR + 12.0) * 14.0 + noise2(wp * 0.012, uSeed + 911) * 2.4);
          float strataLip = (1.0 - smoothstep(0.06, 0.22, abs(depthRings))) * exp(-distH / 92.0) * 0.22 * uDepth;
          matRgb *= (1.0 - strataLip);
          float lip = mix(0.56, 1.0, smoothstep(0.0, 22.0, distH));
          float perspStep = mix(1.0, 0.82, vDepthNorm * 0.45);
          matRgb *= mix(1.0, lip * perspStep, clamp(uDepth * 0.80, 0.0, 1.0));
        }

        // Hyperspeed incoming-stream emergence (delicate luminous leading edge on early streams)
        if (emerge < 0.999) {
          float streamBoost = (1.0 - smoothstep(0.18, 0.36, uTime)) * sin(emerge * PI) * 0.26;
          matRgb = mix(bg, matRgb * (1.0 + streamBoost), smoothstep(0.0, 0.55, emerge));
        }

        rgb = mix(voidCol, matRgb, outsideVoid);
      }
    }
  }

  // Delicate, palette-accurate Spectral Memory Halo around O
  if (radius > uHorizon - aa && uMemoryWeight > 0.0 && uMemory > 0.0) {
    float angle = atan(vScreenPos.y - uSink.y, vScreenPos.x - uSink.x);
    float microWave = noise2(vec2(angle * 7.5, uSeedF * 0.2), uSeed + 811);
    float thick = (2.6 + 1.0 * microWave) * (uTime > 0.94 ? 1.45 : 1.0);
    float distRim = max(0.0, radius - uHorizon);
    if (distRim < thick) {
      float u = fract((angle + PI) / TAU);
      vec3 memCol = texture(uTexMemory, vec2(u, 0.5)).rgb;
      if (uMonochrome == 1) memCol = vec3(dot(memCol, vec3(0.299, 0.587, 0.114)));
      float falloff = pow(1.0 - distRim / thick, 1.65) * outsideVoid;
      float trace = clamp(uMemory * (uTime > 0.94 ? 0.84 : 0.28) * falloff, 0.0, 0.88);
      rgb = mix(rgb, memCol * 1.15 + vec3(0.05), trace);
    }
  }

  if (uTime < 0.09) {
    float rimD = abs(radius - uHorizon);
    float rimGlow = exp(-rimD * 1.5) * (1.0 - uTime / 0.09);
    rgb += vec3(0.09, 0.085, 0.12) * rimGlow;
  }

  fragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}
`;
