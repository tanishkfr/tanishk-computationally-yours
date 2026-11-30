// 030: The Art of Everything — WebGL2 GLSL ES 3.00 shaders
// Matte flat-colour procedural mark-making with:
// - 40/35/20/5 visual hierarchy (broad calm colour planes vs medium/micro detail)
// - Decoupled colour-material relationships & nested inclusions
// - Refined smudge-free oblique gravitational depth & hyperspeed incoming streams
// - ZERO metallic shading, ZERO specular highlights, ZERO glossy cloth folds.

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

// Smooth asymmetric funnel geometry purely for oblique 3D perspective compression (ZERO cloth bumps!)
float funnelDepth(float distFromHorizon, float angle, float depth, float seedF, int passMode) {
  float d = max(0.0, distFromHorizon);
  float asym = 1.0 + 0.28 * sin(angle + seedF * 0.65) + 0.14 * cos(2.0 * angle - seedF * 0.4);
  float amp = passMode >= 2 ? 195.0 : 160.0;
  float throat = -amp * exp(-d / (56.0 * asym));
  float bowl = -52.0 * exp(-d / 220.0);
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
  float distH = max(0.0, r - uHorizon);
  float ang = atan(aGridPos.y - uSink.y, aGridPos.x - uSink.x);
  float z = r <= uHorizon ? (-220.0 * max(0.3, uDepth) - (uHorizon - r) * 0.5) : funnelDepth(distH, ang, uDepth, uSeedF, uPassMode);

  vDepthNorm = clamp(-z / max(40.0, 240.0 * max(0.3, uDepth)), 0.0, 1.0);

  vec3 worldPos = vec3(aGridPos.x - W * 0.5, -(aGridPos.y - H * 0.5), z);
  float camDist = uPassMode >= 2 ? 530.0 : 565.0;
  float tiltRad = (uPassMode >= 2 ? 0.30 : 0.25) * 0.55 * clamp(uDepth, 0.0, 1.4);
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
uniform float uHierarchy;      // balances broad calm colour planes (~40%) vs intricate detail
uniform float uMarkScale;      // macro/medium mark scale
uniform float uRichness;
uniform float uDepth;
uniform float uMemory;
uniform float uMemoryWeight;
uniform int uPassMode;         // 0=Pass A (Hierarchy), 1=Pass B (+Materials/Decoupling), 2=Pass C (+Depth/Streams)
uniform int uThroatMode;       // 0=disabled, 1=reduced, 2=refined (default)
uniform int uMaterialStudy;    // -1=mixed, 0..5=isolate material
uniform int uMonochrome;
uniform float uPixelScale;
uniform sampler2D uTexMemory;

// Evaluates ONE of the 6 refined matte mark-making systems with explicit visual hierarchy!
// calmAmt (0..1): 1.0 = broad serene colour plane (visual rest); 0.0 = intricate medium/micro marks!
vec4 evalMaterial(int matId, vec2 p, vec2 wp, float baseHue, float strain, float mScale, float calmAmt, int s) {
  float satBoost = clamp(0.68 + 0.32 * uRichness, 0.35, 1.04);
  vec3 inkDark = vec3(0.055, 0.050, 0.070);
  vec3 paperCream = vec3(0.96, 0.93, 0.86);

  // Broad serene matte pigment plane (shared visual rest tone for this colour territory)
  float gentleWash = noise2(wp * 0.0055, s + 89) * 0.06;
  vec3 calmPlane = hslToRgb(mod(baseHue + gentleWash * 90.0 + 360.0, 360.0), clamp(0.80 * satBoost, 0.32, 0.92), clamp(0.46 + gentleWash, 0.24, 0.66));

  if (matId == 0) {
    // 0 · FRACTURED PIGMENT: Wide fragment size distribution — large clean flat colour planes
    // broken by localized sharp fracture clusters (NO noisy grain filling every flake!)
    float sc = (0.011 + 0.007 * strain) * mScale;
    vec2 slightJit = vec2(noise2(p * 0.012, s + 101), noise2(p * 0.012, s + 113)) * 0.22;
    vec4 f1 = voronoi(p * sc + slightJit, s + 127);
    vec4 f2 = voronoi(p * sc * 2.8 + slightJit * 0.8, s + 139);

    // Localized fracture clusters (stronger in active zones & near edges, calm broad slabs elsewhere!)
    float clusterActive = clamp((1.0 - calmAmt * 0.85) + smoothstep(0.16, 0.0, f1.y) * 0.55, 0.0, 1.0);
    float crack1 = 1.0 - smoothstep(0.016, 0.048, f1.y);
    float crack2 = (1.0 - smoothstep(0.014, 0.044, f2.y)) * clusterActive * 0.72;

    float slabTone = f1.z;
    float h = mod(baseHue + (slabTone - 0.5) * 32.0 + (f2.z - 0.5) * 16.0 * clusterActive + 360.0, 360.0);
    float l = clamp(0.36 + 0.24 * slabTone + 0.08 * (f2.z - 0.5) * clusterActive, 0.18, 0.72);
    vec3 col = hslToRgb(h, clamp(0.84 * satBoost, 0.32, 0.94), l);

    // Crisp occasional mineral ivory highlight edge on select fractured planes
    float edgeHighlight = smoothstep(0.06, 0.025, f1.y) * step(0.74, f1.w);
    col = mix(col, paperCream * 0.94, edgeHighlight * 0.58);
    col = mix(col, inkDark, clamp(crack1 * 0.92 + crack2 * 0.75, 0.0, 0.95));
    float mono = clamp(0.32 + 0.46 * slabTone + edgeHighlight * 0.20 - crack1 * 0.72 - crack2 * 0.42, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 1) {
    // 1 · FLOWING ENGRAVED CONTOURS: Long, uninterrupted, graceful engraved lines with
    // varying line spacing (NOT granular noise!) curving directly into O!
    float smoothFlow = noise2(wp * 0.0052, s + 201) * 5.2 + noise2(wp * 0.011, s + 219) * 1.4;
    // Varying line spacing: wider calm ribbons in outer/calm areas, tighter compressed contours near O!
    float spacing = mix(2.2, 5.4, clamp(strain * 0.75 + (1.0 - calmAmt) * 0.55, 0.0, 1.0)) * mScale;
    float phase = smoothFlow * spacing + (wp.x * 0.014 - wp.y * 0.011) * spacing;

    float w1 = sin(phase);
    float w2 = sin(phase * 0.5 + noise2(wp * 0.007, s + 233) * 1.6);
    // Razor-sharp uninterrupted engraved linework (zero noisy grain!)
    float inkLine = 1.0 - smoothstep(0.05, 0.17, abs(w1));
    float fineLightLine = (1.0 - smoothstep(0.03, 0.11, abs(w2))) * (1.0 - calmAmt * 0.65);
    float ribbon = 0.5 + 0.5 * sin(phase * 0.25);

    float h = mod(baseHue + (ribbon - 0.5) * 32.0 - fineLightLine * 18.0 + 360.0, 360.0);
    vec3 col = hslToRgb(h, clamp(0.84 * satBoost, 0.34, 0.94), mix(0.32, 0.58, ribbon));
    vec3 deepInk = hslToRgb(mod(baseHue + 12.0, 360.0), 0.78, 0.11);
    col = mix(col, deepInk, inkLine * (0.45 + 0.45 * (1.0 - calmAmt * 0.5)));
    col = mix(col, mix(paperCream, hslToRgb(mod(baseHue - 24.0 + 360.0, 360.0), 0.75, 0.80), 0.45), fineLightLine * 0.78);
    float mono = clamp(0.28 + 0.44 * ribbon - inkLine * 0.46 + fineLightLine * 0.36, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 2) {
    // 2 · GRANULAR STIPPLING & HYPERSPEED TRAJECTORIES
    // Preserves 029's beloved elongated amber/gold marks with wider variation in dot size,
    // clustering, and smooth transition from calm pigment -> individual dots -> dense hyperspeed streaks!
    float densityZone = clamp(0.5 + 0.5 * noise2(wp * 0.0085, s + 331) + strain * 0.55 - calmAmt * 0.55, 0.0, 1.0);
    float sc = (0.048 + 0.042 * densityZone) * mScale;
    vec4 g1 = voronoi(p * sc, s + 307);
    vec4 g2 = voronoi(p * sc * 2.25 + vec2(17.3, -9.1), s + 319);

    float r1 = mix(0.10, 0.40, densityZone * (0.35 + 0.65 * g1.z));
    float dot1 = 1.0 - smoothstep(r1 - 0.05, r1 + 0.04, g1.x);
    float r2 = mix(0.08, 0.30, densityZone * g2.z);
    float dot2 = (1.0 - smoothstep(r2 - 0.05, r2 + 0.04, g2.x)) * smoothstep(0.25, 0.75, densityZone);

    // Rich warm pigment base (NEVER muddy brown!) + radiant bright stipple clusters
    vec3 groundCol = hslToRgb(mod(baseHue - 18.0 + 360.0, 360.0), clamp(0.88 * satBoost, 0.40, 0.95), 0.38 + 0.14 * (1.0 - densityZone));
    vec3 brightDot = hslToRgb(mod(baseHue + 12.0 + g1.w * 14.0, 360.0), clamp(0.95 * satBoost, 0.45, 0.98), 0.60 + 0.16 * g1.z);
    vec3 deepDot = hslToRgb(mod(baseHue - 30.0 + 360.0, 360.0), 0.88, 0.22);

    vec3 col = mix(groundCol, brightDot, dot1 * (0.45 + 0.52 * densityZone));
    col = mix(col, mix(paperCream, brightDot, 0.35), dot2 * step(0.45, g2.w) * 0.85);
    col = mix(col, deepDot, dot2 * step(g2.w, 0.22) * 0.75);
    float mono = clamp(0.28 + 0.52 * dot1 * (0.45 + 0.55 * densityZone) + 0.26 * dot2 * step(0.45, g2.w) - 0.16 * dot2 * step(g2.w, 0.22), 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 3) {
    // 3 · NESTED ORGANIC CELLS: Large cells containing smaller internal cells,
    // colour variation inside each cell, crisp irregular boundaries & localized cavities!
    vec2 cellWarp = vec2(noise2(p * 0.009, s + 401), noise2(p * 0.009, s + 419)) * 0.95;
    float sc = 0.0135 * mScale;
    vec4 c1 = voronoi(p * sc + cellWarp, s + 431);
    vec4 c2 = voronoi(p * sc * 2.65 + cellWarp * 1.45, s + 449);

    // Large cell boundary + nested internal cells inside larger cells!
    float outerWall = 1.0 - smoothstep(0.015, 0.055, c1.y);
    float innerWall = (1.0 - smoothstep(0.015, 0.055, c2.y)) * (1.0 - calmAmt * 0.72) * smoothstep(0.08, 0.22, c1.y);
    // Localized dark cavities only inside select cells (NOT scattered holes everywhere!)
    float hasCavity = step(0.56, c1.w);
    float poreR = 0.20 + 0.12 * c1.z;
    float cavity = (1.0 - smoothstep(poreR - 0.04, poreR + 0.04, c1.x)) * hasCavity;
    float poreRing = (1.0 - smoothstep(0.018, 0.058, abs(c1.x - poreR))) * hasCavity;

    // Distinct harmonious colour variation per macro cell & nested sub-cell!
    float h = mod(baseHue + (c1.z - 0.5) * 46.0 + (c2.z - 0.5) * 24.0 * (1.0 - calmAmt * 0.6) + 360.0, 360.0);
    float l = clamp(0.38 + 0.20 * c1.z + 0.08 * (c2.w - 0.5), 0.20, 0.68);
    vec3 cellBody = hslToRgb(h, clamp(0.82 * satBoost, 0.34, 0.94), l);
    vec3 rimCol = hslToRgb(mod(baseHue - 34.0 + 360.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.68);
    vec3 deepInterior = hslToRgb(mod(baseHue + 22.0, 360.0), 0.72, 0.09);

    vec3 col = mix(cellBody, deepInterior, cavity * 0.92);
    col = mix(col, rimCol, clamp(outerWall * 0.85 + poreRing * 0.88, 0.0, 0.94));
    col = mix(col, inkDark, innerWall * 0.62);
    float mono = clamp(0.36 + 0.28 * c1.z - cavity * 0.52 + max(outerWall, poreRing) * 0.45 - innerWall * 0.24, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 4) {
    // 4 · LAYERED PIGMENT WASH & LOCALIZED BROKEN MARKS (Zero excessive grain!)
    // Broad serene pigment planes with crisp irregular marbled boundaries & localized calligraphic strokes.
    float wash1 = 0.5 + 0.5 * noise2(wp * 0.0065, s + 557);
    float wash2 = 0.5 + 0.5 * noise2(wp * 0.016, s + 569);
    // Crisp marbled pigment boundary line between overlapping washes
    float washEdge = 1.0 - smoothstep(0.02, 0.065, abs(wash1 - 0.52));

    float ang = noise2(wp * 0.005, s + 503) * PI;
    float ca = cos(ang), sa = sin(ang);
    vec2 rotP = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
    float sc = 0.042 * mScale;
    float stroke = smoothstep(0.24, 0.44, noise2(vec2(rotP.x * sc * 0.22, rotP.y * sc * 1.65), s + 521));
    float localMarks = stroke * (1.0 - calmAmt * 0.82);

    float h = mod(baseHue + (wash1 - 0.5) * 44.0 + (wash2 - 0.5) * 18.0 + 360.0, 360.0);
    vec3 washCol = hslToRgb(h, clamp(0.80 * satBoost, 0.34, 0.92), 0.34 + 0.24 * wash1);
    vec3 markCol = hslToRgb(mod(baseHue + 22.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.64);
    vec3 edgeInk = hslToRgb(mod(baseHue - 18.0 + 360.0, 360.0), 0.78, 0.14);

    vec3 col = mix(washCol, markCol, localMarks * 0.82);
    col = mix(col, edgeInk, washEdge * 0.65);
    float mono = clamp(0.26 + 0.42 * wash1 + 0.34 * localMarks - 0.28 * washEdge, 0.04, 0.96);
    return vec4(col, mono);
  }

  // 5 · BRANCHING DENDRITIC NETWORKS: Larger sweeping branches tapering into fine capillaries,
  // varying line weights, disappearing beneath calm neighbouring pigment planes!
  vec2 nWarp = vec2(noise2(p * 0.011, s + 601), noise2(p * 0.011, s + 613)) * 1.05;
  float sc = 0.0145 * mScale;
  vec4 n1 = voronoi(p * sc + nWarp, s + 631);
  vec4 n2 = voronoi(p * sc * 2.5 + nWarp * 1.35, s + 647);

  // Varying line weight along branches + partial burial beneath calm planes
  float weightVar = 0.65 + 0.55 * noise2(p * 0.018, s + 659);
  float burial = 1.0 - calmAmt * 0.75;
  float trunkW = mix(0.052, 0.026, strain) * weightVar;
  float trunk = (1.0 - smoothstep(trunkW * 0.3, trunkW * 1.15, n1.y)) * (0.35 + 0.65 * burial);
  float cap = (1.0 - smoothstep(0.010, 0.036, n2.y)) * burial * smoothstep(0.32, 0.0, n1.y);

  vec3 groundCol = hslToRgb(mod(baseHue + 10.0, 360.0), clamp(0.76 * satBoost, 0.32, 0.90), 0.24 + 0.14 * n1.z);
  vec3 veinCol = hslToRgb(mod(baseHue - 14.0 + 360.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.66);
  vec3 col = mix(groundCol, veinCol, clamp(trunk * 0.92 + cap * 0.65, 0.0, 0.96));
  col = mix(col, paperCream, clamp(trunk * cap * 1.3, 0.0, 0.85));
  float mono = clamp(0.18 + 0.14 * n1.z + 0.62 * trunk + 0.28 * cap, 0.04, 0.96);
  return vec4(col, mono);
}

void main() {
  float radius = length(vScreenPos - uSink);
  float aa = max(0.35, 1.0 / max(1.0, uPixelScale));
  vec3 voidCol = vec3(0.008, 0.008, 0.014);
  vec3 spaceBg = vec3(0.018, 0.017, 0.024);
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

    // Top-2 overlapping macro colour/material territories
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
      // Asymmetric organic hyperspeed incoming-stream birth matching universe.js!
      float srcAng = atan(srcPos.y - uSink.y, srcPos.x - uSink.x);
      float srcR = length(srcPos - uSink);
      float aWarp = srcAng + noise2(srcPos * 0.0038, uSeed + 709) * 0.42;
      float clusterGate = 0.5 + 0.5 * sin(aWarp * 3.0 + uSeedF * 0.9);
      float streamWave = abs(sin(aWarp * 7.0 + uSeedF * 0.7 + srcR * 0.0035)) * 0.55
                       + abs(sin(aWarp * 15.0 - uSeedF * 1.1 + srcR * 0.006)) * 0.45;
      float streamLead = clamp(streamWave * (0.65 + 0.65 * clusterGate), 0.0, 1.0);
      float birth = 0.03 + birth1 * 0.25 + 0.12 * clamp(1.0 - best1, 0.0, 1.0) + 0.20 * streamLead;

      if (uTime >= birth) {
        float emerge = smoothstep(0.0, 0.12, uTime - birth);
        float strain = clamp(exp(-distH / 84.0) * (0.45 + 0.32 * uDistortion + 0.25 * uTurbulence), 0.0, 1.0);

        // VISUAL HIERARCHY (Pass A/B/C): ~40% broad calm colour planes, 35% medium patterns, 20% micro detail!
        float calmNoise = noise2(wp * 0.0042, uSeed + 701) * 0.68 + noise2(wp * 0.0105, uSeed + 713) * 0.32;
        float calmAmt = clamp(smoothstep(-0.12, 0.38, calmNoise) * uHierarchy * (1.0 - strain * 0.55), 0.0, 1.0);

        // Spatial variation in mark size: larger loose marks outside, finer denser marks plunging into O!
        float mScale = uMarkScale * mix(0.84, 1.42, strain * uDepth);

        // DECOUPLED COLOUR-MATERIAL RELATIONSHIPS (Pass B/C):
        // Within a single coherent colour territory, material can nest or transition under strain!
        int idA = uMaterialStudy >= 0 ? uMaterialStudy : mId1;
        int idB = uMaterialStudy >= 0 ? uMaterialStudy : mId2;
        float effHue1 = hue1;

        if (uMaterialStudy < 0 && uPassMode >= 1) {
          float nestField = noise2(wp * 0.0068, uSeed + 739);
          // Nested secondary material inside same colour territory (breaks 1:1 colour-swatch look!)
          if (nestField > 0.36) {
            idA = (mId1 + 1 + int(floor(hash2i(mId1, uSeed, 743) * 3.0))) % 6;
          }
          // Small contrasting colour inclusion nestled organically inside broad regions
          float inc = noise2(wp * 0.014, uSeed + 757);
          if (inc > 0.64 && calmAmt < 0.5) {
            effHue1 = mod(hue1 + 145.0, 360.0);
          }
        }

        vec4 mA = evalMaterial(idA, srcPos, wp, effHue1, strain, mScale, calmAmt, uSeed);

        // Organic boundary interleaving (NO hard sticker seams!)
        float gap = best1 - best2;
        float interleaveNoise = field2(srcPos * 0.95, uSeed + 773) * 0.20;
        float blendW = (uMaterialStudy >= 0 || best2 < -0.35) ? 0.0 : smoothstep(0.28, -0.02, gap + interleaveNoise) * 0.52;

        vec4 combined = mA;
        if (blendW > 0.01) {
          vec4 mB = evalMaterial(idB, srcPos, wp, hue2, strain, mScale, calmAmt, uSeed + 37);
          float overprint = smoothstep(0.30, 0.70, blendW + (mB.w - mA.w) * 0.28);
          combined = mix(mA, mB, overprint);
        }

        // Blend calm areas gently toward broad serene flat colour planes (40% visual rest!)
        vec3 calmBase = hslToRgb(mod(effHue1 + noise2(wp * 0.005, uSeed + 787) * 24.0 + 360.0, 360.0),
                                 clamp(0.80 * (0.68 + 0.32 * uRichness), 0.34, 0.92),
                                 0.46 + 0.08 * noise2(wp * 0.008, uSeed + 797));
        vec3 matRgb = uMonochrome == 1 ? vec3(combined.w) : combined.rgb;
        if (uMonochrome == 0 && uMaterialStudy < 0) {
          matRgb = mix(matRgb, calmBase, calmAmt * 0.52);
        }

        // 5% Fine contrasting ivory & gold accents along territory seams (020 mineral elegance)
        float vein = field2(wp * 2.2 + vec2(90.0, 0.0), uSeed + 76);
        float seamProx = exp(-max(0.0, gap) * 14.0);
        float ivoryHairline = (1.0 - smoothstep(0.010, 0.032, abs(vein))) * seamProx;
        float goldAccent = smoothstep(0.64, 0.76, field2(wp * 0.85, uSeed + 853)) * seamProx;
        float accentAmt = clamp(ivoryHairline * 0.72 + goldAccent * 0.55, 0.0, 0.82);
        vec3 ivoryGold = mix(vec3(0.96, 0.93, 0.85), vec3(0.96, 0.78, 0.34), step(0.52, noise2(wp * 0.02, uSeed + 863)));
        if (uMonochrome == 1) ivoryGold = vec3(0.96);
        matRgb = mix(matRgb, ivoryGold, accentAmt);

        // Pass C: Overlapping matte depth-strata contour bands descending asymmetrically into O
        // Creates genuine spatial depth WITHOUT a muddy black radial smudge!
        if (uPassMode >= 2 && uDepth > 0.05) {
          float ang = atan(vScreenPos.y - uSink.y, vScreenPos.x - uSink.x);
          float asymR = distH * (1.0 + 0.22 * sin(ang + uSeedF * 0.65));
          float depthRings = sin(log(asymR + 12.0) * 14.0 + noise2(wp * 0.012, uSeed + 911) * 2.4);
          float strataLip = (1.0 - smoothstep(0.06, 0.22, abs(depthRings))) * exp(-distH / 95.0) * 0.26 * uDepth;
          matRgb *= (1.0 - strataLip);
        }

        // Controlled Throat Shading comparison:
        // 0 = disabled, 1 = reduced (crisp lip only), 2 = refined (subtle depth step, NO muddy smudge!)
        if (uThroatMode == 1) {
          float lip = mix(0.68, 1.0, smoothstep(0.0, 18.0, distH));
          matRgb *= mix(1.0, lip, clamp(uDepth, 0.0, 1.0));
        } else if (uThroatMode == 2) {
          float lip = mix(0.52, 1.0, smoothstep(0.0, 26.0, distH));
          float perspStep = mix(1.0, 0.78, vDepthNorm * 0.55);
          matRgb *= mix(1.0, lip * perspStep, clamp(uDepth * 0.85, 0.0, 1.0));
        }

        // Hyperspeed incoming-stream glow during early emergence (t < 0.32)
        if (emerge < 0.999) {
          float streamBoost = (1.0 - smoothstep(0.18, 0.36, uTime)) * sin(emerge * PI) * 0.28;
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
