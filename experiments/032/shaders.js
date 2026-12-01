// 032: The Final Composition — WebGL2 GLSL ES 3.00 shaders
// Approved 031 matte procedural foundation + Round 15 refinements:
// 1. True oblique gravitational perspective (steeper funnel, off-axis viewing angle, slightly elliptical
//    projected opening, asymmetric foreshortening, foreground-to-distant mark scaling — ZERO metallic glow!)
// 2. Selective polarized-mineral spectral refinements (fine birefringence bands, local complementary
//    transitions, luminous ivory deposits, quiet-vs-intricate print contrast)
// 3. Multi-scale hyperspeed incoming streams (major textured currents + fine curved trajectories + granular light darts)
// 4. Material-specific visible destruction during Consumption (fracturing crystals, elongating contours,
//    concentrating stipples, rupturing cells, flaking pigment islands, skeletal dendritic veins)
// 5. Print-safe opening void & preserved palette-accurate spectral memory halo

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
  float cRamp = clamp((t - 0.56) / 0.44, 0.0, 1.0);
  float cAccel = cRamp * cRamp * (3.0 - 2.0 * cRamp);
  float pull = max(0.015, 1.0 - 0.42 * t - 0.34 * t * t - 0.195 * cAccel);
  float variation = 0.09 * sin(3.0 * a + seedF * 0.3) + 0.05 * cos(2.0 * a - seedF * 0.7);
  return pull * (1.0 + t * variation);
}

float mappedRadius(float r, float a, float time, float seedF, float attraction) {
  float pull = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 0.65, 0.0, 1.0);
  float cRamp = clamp((pull - 0.56) / 0.44, 0.0, 1.0);
  float cBoost = 128.0 * cRamp * cRamp;
  return max(0.0, r * radiusScale(a, time, seedF, attraction) - (205.0 * pow(max(0.0, pull), 1.46) + cBoost) / (1.0 + r / 560.0));
}

float angleMap(float a, float r, vec2 sp, float time, int seedI, float seedF, float distortion, float turbulence) {
  float eddy = turbulence * 180.0 / (r + 180.0) * (0.2 * noise2(sp * 0.009, seedI + 203) + 0.05 * noise2(sp * 0.024, seedI + 217));
  float u = clamp((r - 120.0) / 440.0, 0.0, 1.0);
  float outer = u * u * (3.0 - 2.0 * u);
  return a + time * (0.52 + 122.0 / (r + 114.0) + 1.04 * outer
    + distortion * (0.09 * sin(3.0 * a + seedF * 0.23) + 0.095 * sin(2.0 * a + r * 0.012 + seedF))
    + eddy);
}

float unprojectRadius(float viewR, float horizon, float depth) {
  float d = max(0.0, viewR - horizon);
  // Stronger radial compression near the opening creates genuine gravitational descent without shadows
  float k = 0.58 * clamp(depth, 0.0, 1.5);
  float flatD = d / max(0.16, 1.0 - k);
  for (int i = 0; i < 5; i++) {
    float e = exp(-flatD / 86.0);
    float f = flatD * (1.0 - k * e) - d;
    float df = 1.0 - k * e * (1.0 - flatD / 86.0);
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
  float cRamp = clamp((pull - 0.56) / 0.44, 0.0, 1.0);
  float cAccel = cRamp * cRamp * (3.0 - 2.0 * cRamp);
  float base = max(0.015, 1.0 - 0.42 * pull - 0.34 * pull * pull - 0.195 * cAccel);
  float shift = 205.0 * pow(max(0.0, pull), 1.46) + 128.0 * cRamp * cRamp;
  float a = viewA - time * 0.52;
  float r = (rr + shift) / base;

  for (int j = 0; j < 4; j++) {
    vec2 sp = sink + vec2(cos(a), sin(a)) * r;
    float mA = angleMap(a, r, sp, time, seedI, seedF, distortion, turbulence);
    float delta = atan(sin(viewA - mA), cos(viewA - mA));
    a += clamp(delta, -0.45, 0.45) * 0.8;
    float scaled = mappedRadius(r, a, time, seedF, attraction);
    float slope = base + shift / 560.0 / pow(1.0 + r / 560.0, 2.0);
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

// C1-smooth steep asymmetric gravitational funnel:
// Plunges deeper into the central opening so oblique camera viewing creates
// unmistakable foreshortening, curving strata, and a slightly elliptical projected O.
float funnelDepthSmooth(float r, float horizon, float angle, float depth, float seedF) {
  float asym = 1.0 + 0.32 * sin(angle + seedF * 0.65) + 0.16 * cos(2.0 * angle - seedF * 0.4);
  float dEff = max(0.0, r - horizon * 0.68);
  float throat = -268.0 * exp(-dEff / (66.0 * asym));
  float bowl = -88.0 * exp(-dEff / 235.0);
  // Subtle organic spiral ridge in the descent wall so strata visibly curve downward
  float ridge = -12.0 * sin(angle * 2.0 + r * 0.015 + seedF * 0.5) * exp(-dEff / 170.0);
  return (throat + bowl + ridge) * depth;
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
uniform float uTime;
uniform vec4 uTileRect;

out vec2 vScreenPos;
out float vDepthNorm;
out float vPerspScale;

void main() {
  vScreenPos = aGridPos;

  float r = length(aGridPos - uSink);
  float ang = atan(aGridPos.y - uSink.y, aGridPos.x - uSink.x);
  // Keep Existence (t=0) and Nothing (t=1) clean geometric circles while full-matter stages plunge obliquely
  float activeFunnel = smoothstep(0.0, 0.08, uTime) * (1.0 - smoothstep(0.95, 1.0, uTime));
  float effDepth = uDepth * mix(0.18, 1.0, activeFunnel);
  float z = funnelDepthSmooth(r, uHorizon, ang, effDepth, uSeedF);

  vDepthNorm = clamp(-z / max(40.0, 320.0 * max(0.3, uDepth)), 0.0, 1.0);

  vec3 worldPos = vec3(aGridPos.x - W * 0.5, -(aGridPos.y - H * 0.5), z);
  float camDist = 520.0;
  // Genuine oblique viewing angle (scaled by uDepth): creates asymmetric foreshortening,
  // foreground-larger / distant-finer mark scale, and slightly elliptical projected O!
  float tiltRad = 0.44 * clamp(effDepth, 0.0, 1.55);
  float obAz = 0.34 * sin(uSeedF * 1.13);
  vec3 camPos = vec3(
    sin(obAz) * sin(tiltRad) * camDist * 0.62,
    -cos(obAz) * sin(tiltRad) * camDist * 0.88,
    cos(tiltRad) * camDist
  );

  vec3 target = vec3((uSink.x - W * 0.5) * 0.28, -(uSink.y - H * 0.5) * 0.28, -44.0 * effDepth);
  vec3 fwd = normalize(target - camPos);
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);

  vec3 rel = worldPos - camPos;
  float vx = dot(rel, right);
  float vy = dot(rel, up);
  float vz = dot(rel, fwd);

  float focal = camDist * 1.08;
  vPerspScale = clamp(focal / max(60.0, vz), 0.55, 1.65);

  float px = (vx * focal / max(40.0, vz)) + W * 0.5;
  float py = -(vy * focal / max(40.0, vz)) + H * 0.5;

  float ndcX = ((px - uTileRect.x) / uTileRect.z) * 2.0 - 1.0;
  float ndcY = 1.0 - ((py - uTileRect.y) / uTileRect.w) * 2.0;
  float ndcZ = clamp((vz - 80.0) / 1600.0, 0.0, 1.0) * 2.0 - 1.0;

  gl_Position = vec4(ndcX, ndcY, ndcZ, 1.0);
}
`;

export const FUNNEL_FRAG =
  COMMON_GLSL +
  /* glsl */ `
in vec2 vScreenPos;
in float vDepthNorm;
in float vPerspScale;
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
uniform float uDensity;        // Controlled Complexity: 0.45..1.15 (default 0.72)
uniform float uMarkScale;
uniform float uRichness;
uniform float uDepth;          // Oblique Gravitational Perspective: 0..1.5 (default 1.05)
uniform float uMemory;
uniform float uMemoryWeight;
uniform float uDestruction;    // Expressive Consumption breakup strength (default 1.0)
uniform int uMaterialStudy;    // -1=mixed, 0..5=isolate material
uniform int uMonochrome;
uniform float uPixelScale;
uniform sampler2D uTexMemory;

// Polarized-mineral & 020-marbling internal character: broad chromatic planes with subtle internal structure
vec3 organicPigmentBase(vec2 p, vec2 wp, float baseHue, float satBoost, float detailAmt, int s) {
  float m1 = field2(wp * 0.65, s + 83);
  float m2 = field2(wp * 1.55 + vec2(31.0, -47.0), s + 97);
  // Subtle polarized optical colour drift + delicate spectral micro-band
  float hueDrift = m1 * 36.0 + m2 * 20.0 * detailAmt;
  float lightDrift = m1 * 0.10 + m2 * 0.06 * detailAmt;
  float grainMask = smoothstep(0.15, 0.65, noise2(wp * 0.016, s + 107));
  float fineTooth = noise2(p * 0.42, s + 109) * 0.055 * grainMask * detailAmt;
  return hslToRgb(mod(baseHue + hueDrift + 360.0, 360.0),
                  clamp((0.81 + 0.12 * m2) * satBoost, 0.32, 0.95),
                  clamp(0.45 + lightDrift + fineTooth, 0.18, 0.74));
}

// Evaluates ONE of the 6 refined materials, returning:
// rgb = matte pigment colour, a = material survival mask (1.0 at peak abundance, breaks down specifically per material during Consumption!)
vec4 evalMaterial(int matId, vec2 p, vec2 wp, float baseHue, float strain, float mScale, float detailAmt, float destroy, int s, out float monoOut) {
  float satBoost = clamp(0.68 + 0.32 * uRichness, 0.35, 1.04);
  vec3 inkDark = vec3(0.052, 0.045, 0.068);
  vec3 paperCream = vec3(0.96, 0.93, 0.86);
  float survive = 1.0;

  if (matId == 0) {
    // 0 · CRYSTALLINE MINERAL: irregular incomplete cleavage fractures + polarized spectral bands + contrasting inclusions
    float sc = (0.013 + 0.008 * strain + 0.007 * destroy) * mScale;
    vec2 rockWarp = vec2(field2(p * 0.75, s + 101), field2(p * 0.75 + vec2(43.0, -29.0), s + 113)) * 0.32;
    vec4 f1 = voronoi(p * sc + rockWarp, s + 127);
    vec4 f2 = voronoi(p * sc * 2.55 + rockWarp * 1.2, s + 139);
    vec4 f3 = voronoi(p * sc * 5.2 + rockWarp * 0.8, s + 151);

    float fracGate1 = smoothstep(-0.12 - destroy * 0.35, 0.38 - destroy * 0.20, noise2(p * 0.022, s + 163));
    float fracGate2 = smoothstep(-0.05 - destroy * 0.30, 0.45 - destroy * 0.18, noise2(p * 0.048, s + 173)) * max(detailAmt, destroy);
    float w1 = mix(0.006, 0.026, 0.5 + 0.5 * noise2(p * 0.035, s + 181)) * (1.0 + destroy * 2.6);
    float crack1 = (1.0 - smoothstep(w1 * 0.35, w1 * 1.25, f1.y)) * fracGate1;
    float crack2 = (1.0 - smoothstep(0.006, 0.024 * (1.0 + destroy * 1.8), f2.y)) * fracGate2 * 0.78;
    float microVein = (1.0 - smoothstep(0.005, 0.018, f3.y)) * detailAmt * smoothstep(0.18, 0.0, f1.y) * 0.48;

    // Fine polarized birefringence spectral bands across crystal cleavage planes!
    float cleaveCoord = dot(p, vec2(cos(f1.z * TAU), sin(f1.z * TAU))) * 0.15 + field2(p * 0.85, s + 197) * 2.2;
    float spectralBand = sin(cleaveCoord * 1.35) * smoothstep(0.24, 0.82, detailAmt);
    float opticalShift = (f1.z - 0.5) * 52.0 + (f2.z - 0.5) * 30.0 * detailAmt + spectralBand * 28.0 + field2(wp * 1.1, s + 191) * 20.0;
    // Irregular angular mineral inclusions along cleavage corners (NOT uniform oval dots!)
    float incShape = f2.y + field2(p * 1.6, s + 193) * 0.08;
    float incMask = step(0.76, f2.w) * (1.0 - smoothstep(0.04, 0.16, incShape)) * smoothstep(0.25, 0.85, detailAmt);
    float hueFinal = mix(baseHue + opticalShift, baseHue + 42.0 + f2.z * 48.0, incMask * 0.72);
    float l = clamp(0.36 + 0.24 * f1.z + 0.10 * (f2.w - 0.5) * detailAmt + sin(cleaveCoord) * 0.055 * detailAmt + incMask * 0.09, 0.16, 0.78);
    vec3 col = hslToRgb(mod(hueFinal + 360.0, 360.0), clamp(0.86 * satBoost, 0.34, 0.96), l);

    // Delicate luminous ivory mineral fracture glint
    float brightFracture = (1.0 - smoothstep(0.008, 0.030, abs(f1.y - 0.022))) * step(0.52, f1.w) * fracGate1;
    col = mix(col, mix(paperCream, hslToRgb(mod(baseHue + 46.0, 360.0), 0.72, 0.82), 0.40), brightFracture * 0.62);
    vec3 deepMineral = hslToRgb(mod(baseHue + 18.0, 360.0), 0.72, 0.10);
    col = mix(col, deepMineral, clamp(crack1 * 0.78 + crack2 * 0.62 + microVein * 0.55, 0.0, 0.88));

    // Destruction: crystals shatter into detaching angular shards separated by dark voids
    if (destroy > 0.01) {
      float gapVoid = smoothstep(0.015 + destroy * 0.12, 0.005 + destroy * 0.05, f1.y);
      float shardDrop = smoothstep(destroy * 0.68 - 0.12, destroy * 0.68 + 0.10, f1.z + 0.18 * f2.z);
      survive = clamp((1.0 - gapVoid * destroy * 0.92) * mix(1.0, shardDrop, smoothstep(0.22, 0.85, destroy)), 0.0, 1.0);
    }
    monoOut = clamp(0.30 + 0.46 * f1.z + 0.14 * (f2.w - 0.5) * detailAmt + brightFracture * 0.22 - crack1 * 0.52 - crack2 * 0.32, 0.04, 0.96);
    return vec4(col, survive);
  }

  if (matId == 1) {
    // 1 · FLOWING ENGRAVED CONTOURS: long uninterrupted paths + local complementary highlight ribbons
    float smoothFlow = noise2(wp * 0.0055, s + 201) * 5.0 + field2(wp * 0.55, s + 219) * 1.65;
    float spacing = mix(2.4, 5.9, clamp(strain * 0.65 + detailAmt * 0.55 + destroy * 0.35, 0.0, 1.0)) * mScale;
    float phase = smoothFlow * spacing + (wp.x * 0.015 - wp.y * 0.011) * spacing;

    float w1 = sin(phase);
    float w2 = sin(phase * 0.5 + field2(wp * 0.7, s + 233) * 1.8);
    float inkLine = 1.0 - smoothstep(0.04, 0.16, abs(w1));
    float fineLightLine = (1.0 - smoothstep(0.03, 0.11, abs(w2))) * (0.35 + 0.65 * detailAmt);
    float ribbon = 0.5 + 0.5 * sin(phase * 0.28);

    vec3 baseCol = organicPigmentBase(p, wp, baseHue + (ribbon - 0.5) * 38.0, satBoost, detailAmt, s + 241);
    vec3 deepInk = hslToRgb(mod(baseHue + 14.0, 360.0), 0.78, 0.11);
    vec3 col = mix(baseCol, deepInk, inkLine * (0.42 + 0.48 * detailAmt));
    // Subtle complementary tint along fine light engraved trajectories
    vec3 compLine = hslToRgb(mod(baseHue + 152.0, 360.0), 0.80, 0.76);
    col = mix(col, mix(paperCream, compLine, 0.42), fineLightLine * 0.74);

    // Destruction: calm pigment between contours erodes first, leaving taut elongated trajectories!
    if (destroy > 0.01) {
      float filament = clamp(inkLine * 0.85 + fineLightLine * 1.15 + (1.0 - smoothstep(0.06, 0.28, abs(w1))) * 0.55, 0.0, 1.0);
      survive = mix(1.0, filament, smoothstep(0.12, 0.88, destroy));
    }
    monoOut = clamp(0.28 + 0.42 * ribbon - inkLine * 0.46 + fineLightLine * 0.36, 0.04, 0.96);
    return vec4(col, survive);
  }

  if (matId == 2) {
    // 2 · DIRECTIONAL GRANULAR STIPPLING & HYPERSPEED STREAKS
    float densityZone = clamp(0.45 + 0.55 * noise2(wp * 0.008, s + 331) + strain * 0.52 + (detailAmt - 0.5) * 0.45 + destroy * 0.35, 0.08, 1.0);
    float sc = (0.052 + 0.052 * densityZone) * mScale;
    vec4 g1 = voronoi(p * sc, s + 307);
    vec4 g2 = voronoi(p * sc * 2.3 + vec2(17.3, -9.1), s + 319);

    float r1 = mix(0.11, 0.40, densityZone * (0.35 + 0.65 * g1.z));
    float dot1 = 1.0 - smoothstep(r1 - 0.05, r1 + 0.04, g1.x);
    float r2 = mix(0.09, 0.32, densityZone * g2.z);
    float dot2 = (1.0 - smoothstep(r2 - 0.05, r2 + 0.04, g2.x)) * smoothstep(0.20, 0.72, densityZone);

    vec3 groundCol = organicPigmentBase(p, wp, baseHue - 18.0, satBoost, detailAmt * 0.7, s + 347);
    vec3 brightDot = hslToRgb(mod(baseHue + 14.0 + g1.w * 20.0, 360.0), clamp(0.95 * satBoost, 0.45, 0.98), 0.61 + 0.16 * g1.z);
    vec3 deepDot = hslToRgb(mod(baseHue - 30.0 + 360.0, 360.0), 0.88, 0.20);

    vec3 col = mix(groundCol, brightDot, dot1 * (0.48 + 0.48 * densityZone));
    col = mix(col, mix(paperCream, brightDot, 0.35), dot2 * step(0.42, g2.w) * 0.88);
    col = mix(col, deepDot, dot2 * step(g2.w, 0.24) * 0.78);

    // Destruction: ground evaporates, leaving concentrated accelerating bright & dark granular streams!
    if (destroy > 0.01) {
      float grains = clamp(dot1 * 1.1 + dot2 * 0.95, 0.0, 1.0);
      survive = mix(1.0, grains, smoothstep(0.10, 0.85, destroy));
    }
    monoOut = clamp(0.24 + 0.54 * dot1 * (0.48 + 0.52 * densityZone) + 0.28 * dot2 * step(0.42, g2.w) - 0.16 * dot2 * step(g2.w, 0.24), 0.04, 0.96);
    return vec4(col, survive);
  }

  if (matId == 3) {
    // 3 · MULTISCALE ORGANIC FLUID CELLS: nested organic cells + local complementary rim transitions
    vec2 cellWarp = vec2(field2(p + vec2(37.0, -51.0), s + 401), field2(p + vec2(-61.0, 29.0), s + 419)) * (1.25 + destroy * 0.55);
    float sc = 0.0155 * mScale;
    vec4 c1 = voronoi(p * sc + cellWarp, s + 431);
    vec4 c2 = voronoi(p * sc * 2.55 + cellWarp * 1.45, s + 449);
    vec4 c3 = voronoi(p * sc * 5.4 + cellWarp * 1.9, s + 463);

    float memVar = 0.6 + 0.5 * noise2(p * 0.032, s + 471);
    float outerMem = 1.0 - smoothstep(0.012 * memVar, 0.048 * memVar, c1.y);
    float nestedMem = (1.0 - smoothstep(0.012, 0.044, c2.y)) * (0.35 + 0.65 * detailAmt) * smoothstep(0.05, 0.18, c1.y);
    float microMem = (1.0 - smoothstep(0.010, 0.036, c3.y)) * detailAmt * 0.45 * smoothstep(0.06, 0.18, c2.y);

    float cavityWarp = field2(p * 1.8, s + 479) * 0.12;
    float hasCavity = step(0.42 - destroy * 0.35, c1.w);
    float poreR = 0.20 + 0.12 * c1.z + destroy * 0.32;
    float cavity = (1.0 - smoothstep(poreR - 0.05, poreR + 0.04, c1.x + cavityWarp)) * hasCavity;
    float poreRing = (1.0 - smoothstep(0.014, 0.048, abs(c1.x + cavityWarp - poreR))) * hasCavity;

    float internalHue = baseHue + (c1.z - 0.5) * 52.0 + (c2.z - 0.5) * 30.0 * detailAmt + field2(wp * 1.1, s + 487) * 18.0;
    vec3 cellBody = organicPigmentBase(p, wp, internalHue, satBoost, detailAmt, s + 491);
    vec3 rimCol = hslToRgb(mod(baseHue + mix(-34.0, 145.0, step(0.66, c1.w)) + 360.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.67);
    vec3 deepInterior = hslToRgb(mod(baseHue + 22.0, 360.0), 0.76, 0.085);

    vec3 col = mix(cellBody, deepInterior, cavity * 0.90);
    col = mix(col, rimCol, clamp(outerMem * 0.84 + poreRing * 0.86, 0.0, 0.92));
    col = mix(col, inkDark, clamp(nestedMem * 0.58 + microMem * 0.42, 0.0, 0.78));

    // Destruction: cavities expand & rupture through the walls, leaving torn organic membrane webs!
    if (destroy > 0.01) {
      float tear = smoothstep(0.30, 0.75, noise2(p * 0.028, s + 499)) * destroy;
      survive = clamp((1.0 - cavity * destroy * 0.95) * (1.0 - tear * (1.0 - outerMem * 0.85)), 0.0, 1.0);
    }
    monoOut = clamp(0.36 + 0.28 * c1.z - cavity * 0.54 + max(outerMem, poreRing) * 0.44 - nestedMem * 0.24 - microMem * 0.12, 0.04, 0.96);
    return vec4(col, survive);
  }

  if (matId == 4) {
    // 4 · 020-INSPIRED ORGANIC MARBLED PIGMENT & LOCALIZED BROKEN MARKS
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

    vec3 col = organicPigmentBase(p, wp, baseHue + marble1 * 42.0, satBoost, detailAmt, s + 577);
    vec3 markCol = hslToRgb(mod(baseHue + 28.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.65);
    vec3 veinInk = hslToRgb(mod(baseHue - 18.0 + 360.0, 360.0), 0.80, 0.12);

    col = mix(col, markCol, localMarks * 0.76);
    col = mix(col, veinInk, clamp(marbleVein * 0.68 + fineCrack * 0.50, 0.0, 0.85));

    // Destruction: pigment separates along marbled seams into irregular flaking islands & deposits!
    if (destroy > 0.01) {
      float island = smoothstep(-0.35 + destroy * 0.72, -0.10 + destroy * 0.72, marble1 + marble2 * 0.45);
      survive = mix(1.0, island, smoothstep(0.14, 0.85, destroy));
    }
    monoOut = clamp(0.32 + 0.34 * (0.5 + 0.5 * marble1) + 0.32 * localMarks - marbleVein * 0.38 - fineCrack * 0.20, 0.04, 0.96);
    return vec4(col, survive);
  }

  // 5 · ORGANIC BRANCHING DENDRITIC NETWORKS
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
  groundCol *= 0.64;
  vec3 veinCol = hslToRgb(mod(baseHue - 18.0 + 360.0, 360.0), clamp(0.91 * satBoost, 0.40, 0.96), 0.67);
  vec3 col = mix(groundCol, veinCol, clamp(trunk * 0.92 + cap * 0.68 + tendril * 0.45, 0.0, 0.96));
  col = mix(col, paperCream, clamp(trunk * cap * 1.35, 0.0, 0.85));

  // Destruction: matte ground erodes away first, leaving luminous skeletal vein-webs snapping into O!
  if (destroy > 0.01) {
    float skeleton = clamp(trunk * 1.2 + cap * 0.95 + tendril * 0.6, 0.0, 1.0);
    survive = mix(1.0, skeleton, smoothstep(0.12, 0.85, destroy));
  }
  monoOut = clamp(0.16 + 0.12 * n1.z + 0.64 * trunk + 0.30 * cap + 0.16 * tendril, 0.04, 0.96);
  return vec4(col, survive);
}

void main() {
  float radius = length(vScreenPos - uSink);
  float aa = max(0.32, 0.95 / max(1.0, uPixelScale));
  // Subtle print-discriminable tonal separation between deep interior void and surrounding dark matte ground
  vec3 voidCol = vec3(0.005, 0.005, 0.009);
  vec3 spaceBg = vec3(0.019, 0.018, 0.025);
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
      // Exact match to universe.js multi-scale hyperspeed stream birth!
      float srcAng = atan(srcPos.y - uSink.y, srcPos.x - uSink.x);
      float srcR = length(srcPos - uSink);
      float aWarp = srcAng + noise2(srcPos * 0.0034, uSeed + 709) * 0.54 + noise2(srcPos * 0.0105, uSeed + 719) * 0.16;

      float clusterGate = 0.5 + 0.5 * sin(aWarp * 2.2 + uSeedF * 0.9 + 0.4 * cos(aWarp * 3.1 - uSeedF * 0.5));
      float majorRaw = abs(sin(aWarp * 4.2 + uSeedF * 0.7 + srcR * 0.0034));
      float majorStream = pow(max(0.0, majorRaw), 0.72) * (0.48 + 0.72 * clusterGate);

      float fineCurve = aWarp * 15.5 - uSeedF * 1.3 + srcR * 0.0072 + noise2(srcPos * 0.008, uSeed + 727) * 1.4;
      float fineRaw = abs(sin(fineCurve));
      float fineLenGate = 0.35 + 0.65 * (0.5 + 0.5 * sin(aWarp * 7.0 + srcR * 0.0024 + uSeedF * 1.7));
      float fineTraj = pow(max(0.0, fineRaw), 0.45) * 0.84 + (1.0 - fineLenGate) * 0.36;

      float microRaw = abs(sin(aWarp * 31.0 + uSeedF * 2.1 - srcR * 0.0105));
      float microTraj = pow(max(0.0, microRaw), 0.36) * 0.90 + (1.0 - clusterGate) * 0.24;

      float edgeFrag = abs(field2(srcPos * 1.4, uSeed + 733)) * 0.16;
      float radialLead = clamp((srcR - 90.0) / 860.0, 0.0, 1.0) * 0.14;
      float streamLead = clamp(min(majorStream, min(fineTraj, microTraj)) + edgeFrag + radialLead, 0.0, 1.0);
      float birth = 0.025 + birth1 * 0.20 + 0.09 * clamp(1.0 - best1, 0.0, 1.0) + 0.24 * streamLead;

      if (uTime >= birth) {
        float emerge = smoothstep(0.0, 0.095, uTime - birth);
        float strain = clamp(exp(-distH / 92.0) * (0.48 + 0.32 * uDistortion + 0.25 * uTurbulence), 0.0, 1.0);

        // Controlled Complexity: wider responsive contrast between calm mineral planes and intricate microscopic detail
        float complexityWave = 0.5 + 0.5 * (noise2(wp * 0.0046, uSeed + 701) * 0.65 + noise2(wp * 0.012, uSeed + 713) * 0.35);
        float detailAmt = clamp(mix(0.16, 1.05, complexityWave) * (0.28 + 1.08 * uDensity) + strain * 0.24, 0.15, 1.25);

        // Perspective-aware mark scale: foreground marks appear larger, distant & plunging marks finer!
        float perspMod = mix(1.0, 1.0 / clamp(vPerspScale, 0.72, 1.38), clamp(uDepth * 0.75, 0.0, 1.0));
        float mScale = uMarkScale * mix(0.84, 1.56, strain * uDepth) * perspMod;

        // Material-specific visible destruction during Consumption (0.0 during hero & early stages!)
        float collapse = smoothstep(0.58, 0.91, uTime) * clamp(uDestruction, 0.0, 1.5);
        float destroyField = 0.55 + 0.65 * exp(-distH / 165.0) + 0.32 * field2(wp * 0.42, uSeed + 941);
        float destroy = clamp(collapse * destroyField, 0.0, 1.25);

        int idA = uMaterialStudy >= 0 ? uMaterialStudy : mId1;
        int idB = uMaterialStudy >= 0 ? uMaterialStudy : mId2;
        float effHue1 = hue1;

        if (uMaterialStudy < 0) {
          float nestField = noise2(wp * 0.0072, uSeed + 739);
          if (nestField > 0.34) {
            idA = (mId1 + 1 + int(floor(hash2i(mId1, uSeed, 743) * 3.0))) % 6;
          }
          // Organic contrasting & complementary inclusions inside broad territories
          float incField = field2(wp * 0.95, uSeed + 757);
          if (incField > 0.41) {
            effHue1 = mod(hue1 + mix(56.0, 156.0, smoothstep(0.41, 0.68, incField)), 360.0);
          }
        }

        float monoA = 0.5;
        vec4 mA = evalMaterial(idA, srcPos, wp, effHue1, strain, mScale, detailAmt, destroy, uSeed, monoA);

        float gap = best1 - best2;
        float interleaveNoise = field2(srcPos * 1.05, uSeed + 773) * 0.24;
        float blendW = (uMaterialStudy >= 0 || best2 < -0.35) ? 0.0 : smoothstep(0.32, -0.04, gap + interleaveNoise) * 0.54;

        vec3 combinedRgb = mA.rgb;
        float combinedMono = monoA;
        float combinedSurvive = mA.a;
        if (blendW > 0.01) {
          float monoB = 0.5;
          vec4 mB = evalMaterial(idB, srcPos, wp, hue2, strain, mScale, detailAmt, destroy, uSeed + 37, monoB);
          float overprint = smoothstep(0.26, 0.74, blendW + (monoB - monoA) * 0.28);
          combinedRgb = mix(mA.rgb, mB.rgb, overprint);
          combinedMono = mix(monoA, monoB, overprint);
          combinedSurvive = mix(mA.a, mB.a, overprint);
        }

        vec3 matRgb = uMonochrome == 1 ? vec3(combinedMono) : combinedRgb;

        // Luminous ivory & warm gold mineral deposits along territory seams (020 lineage)
        float vein = field2(wp * 2.1 + vec2(90.0, 0.0), uSeed + 76);
        float seamProx = exp(-max(0.0, gap) * 12.0);
        float ivoryHairline = (1.0 - smoothstep(0.008, 0.028, abs(vein))) * (0.22 + 0.78 * seamProx);
        float ivoryDeposit = smoothstep(0.58, 0.72, field2(wp * 0.90, uSeed + 853)) * seamProx;
        float accentAmt = clamp(ivoryHairline * 0.68 + ivoryDeposit * 0.60, 0.0, 0.84);
        vec3 ivoryGold = mix(vec3(0.965, 0.935, 0.86), vec3(0.965, 0.80, 0.37), step(0.52, noise2(wp * 0.02, uSeed + 863)));
        if (uMonochrome == 1) ivoryGold = vec3(0.96);
        matRgb = mix(matRgb, ivoryGold, accentAmt);

        // Matte gravitational descent cues: curving depth-strata & crisp plunging throat lip
        // (NO broad radial shadow smudge, NO specular highlight!)
        if (uDepth > 0.05) {
          float ang = atan(vScreenPos.y - uSink.y, vScreenPos.x - uSink.x);
          float asymR = distH * (1.0 + 0.26 * sin(ang + uSeedF * 0.65));
          float depthRings = sin(log(asymR + 10.0) * 15.5 + noise2(wp * 0.011, uSeed + 911) * 2.6);
          float strataLip = (1.0 - smoothstep(0.05, 0.20, abs(depthRings))) * exp(-distH / 105.0) * 0.24 * clamp(uDepth, 0.0, 1.4);
          matRgb *= (1.0 - strataLip);
          // Crisp tight lip right where matter plunges past the horizon rim
          float lip = mix(0.50, 1.0, smoothstep(0.0, 20.0, distH));
          float perspStep = mix(1.0, 0.84, vDepthNorm * 0.42);
          matRgb *= mix(1.0, lip * perspStep, clamp(uDepth * 0.78, 0.0, 1.0));
        }

        // Hyperspeed incoming-stream emergence: subtle luminous leading edge on fine/major early streams
        if (emerge < 0.999) {
          float isFineStream = step(fineTraj, majorStream) + step(microTraj, majorStream);
          float streamBoost = (1.0 - smoothstep(0.18, 0.36, uTime)) * sin(emerge * PI) * (0.24 + 0.16 * clamp(isFineStream, 0.0, 1.0));
          matRgb = mix(bg, matRgb * (1.0 + streamBoost), smoothstep(0.0, 0.52, emerge));
        }

        // Apply material-specific destruction mask against deep space ground
        matRgb = mix(spaceBg, matRgb, clamp(combinedSurvive, 0.0, 1.0));

        rgb = mix(voidCol, matRgb, outsideVoid);
      }
    }
  }

  // Preserved palette-accurate Spectral Memory Halo around O
  if (radius > uHorizon - aa && uMemoryWeight > 0.0 && uMemory > 0.0) {
    float angle = atan(vScreenPos.y - uSink.y, vScreenPos.x - uSink.x);
    float microWave = noise2(vec2(angle * 7.5, uSeedF * 0.2), uSeed + 811);
    float thick = (2.6 + 1.0 * microWave) * (uTime > 0.94 ? 1.55 : 1.0);
    float distRim = max(0.0, radius - uHorizon);
    if (distRim < thick) {
      float u = fract((angle + PI) / TAU);
      vec3 memCol = texture(uTexMemory, vec2(u, 0.5)).rgb;
      if (uMonochrome == 1) memCol = vec3(dot(memCol, vec3(0.299, 0.587, 0.114)));
      float falloff = pow(1.0 - distRim / thick, 1.62) * outsideVoid;
      float trace = clamp(uMemory * (uTime > 0.94 ? 0.88 : 0.28) * falloff, 0.0, 0.90);
      rgb = mix(rgb, memCol * 1.15 + vec3(0.05), trace);
    }
  }

  // Opening void visibility (Print I: Existence) — restrained, print-discriminable hairline without decoration
  if (uTime < 0.09) {
    float rimD = abs(radius - uHorizon);
    float rimGlow = exp(-rimD * 1.35) * (1.0 - uTime / 0.09);
    rgb += vec3(0.145, 0.140, 0.180) * rimGlow;
  }

  fragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}
`;
