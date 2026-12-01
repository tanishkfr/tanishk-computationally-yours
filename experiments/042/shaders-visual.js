// 037: Material Fidelity — WebGL2 shaders based on 036.
// The finite universe, funnel, narrative stages, and export geometry are retained.
// Cellular pores and dark inclusions are integrated into surrounding pigment;
// quiet materials receive fine fibre and directional deposits.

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
  float t = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 2.1, 0.0, 1.0);
  float cRamp = clamp((t - 0.56) / 0.44, 0.0, 1.0);
  float cAccel = cRamp * cRamp * (3.0 - 2.0 * cRamp);
  float pull = max(0.015, 1.0 - 0.42 * t - 0.34 * t * t - 0.195 * cAccel);
  float variation = 0.09 * sin(3.0 * a + seedF * 0.3) + 0.05 * cos(2.0 * a - seedF * 0.7);
  return pull * (1.0 + t * variation);
}

float mappedRadius(float r, float a, float time, float seedF, float attraction) {
  float pull = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 2.1, 0.0, 1.0);
  float cRamp = clamp((pull - 0.56) / 0.44, 0.0, 1.0);
  float cBoost = 128.0 * cRamp * cRamp;
  return max(0.0, r * radiusScale(a, time, seedF, attraction) - (205.0 * pow(max(0.0, pull), 1.46) + cBoost) / (1.0 + r / 560.0));
}

float angleMap(float a, float r, vec2 sp, float time, int seedI, float seedF, float distortion, float turbulence) {
  float turbulenceGain = turbulence < 1.0 ? pow(turbulence, 2.2) : 1.0 + 8.0 * (turbulence - 1.0);
  float curveGain = max(0.0, 1.05 + (distortion - 1.05) * 2.0);
  float eddy = turbulenceGain * 180.0 / (r + 180.0) * (0.2 * noise2(sp * 0.009, seedI + 203) + 0.05 * noise2(sp * 0.024, seedI + 217));
  float u = clamp((r - 120.0) / 440.0, 0.0, 1.0);
  float outer = u * u * (3.0 - 2.0 * u);
  return a + time * (0.52 + 122.0 / (r + 114.0) + 1.04 * outer
    + curveGain * (0.09 * sin(3.0 * a + seedF * 0.23) + 0.095 * sin(2.0 * a + r * 0.012 + seedF))
    + eddy);
}

float unprojectRadius(float viewR, float horizon, float depth) {
  float d = max(0.0, viewR - horizon);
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
  float pull = clamp(time + (attraction - 1.0) * time * (1.0 - time) * 2.1, 0.0, 1.0);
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

float funnelDepthSmooth(float r, float horizon, float angle, float depth, float seedF) {
  float asym = 1.0 + 0.32 * sin(angle + seedF * 0.65) + 0.16 * cos(2.0 * angle - seedF * 0.4);
  float dEff = max(0.0, r - horizon * 0.68);
  float throat = -268.0 * exp(-dEff / (66.0 * asym));
  float bowl = -88.0 * exp(-dEff / 235.0);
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
  float activeFunnel = smoothstep(0.0, 0.08, uTime) * (1.0 - smoothstep(0.95, 1.0, uTime));
  float effDepth = uDepth * mix(0.18, 1.0, activeFunnel);
  float z = funnelDepthSmooth(r, uHorizon, ang, effDepth, uSeedF);

  vDepthNorm = clamp(-z / max(40.0, 320.0 * max(0.3, uDepth)), 0.0, 1.0);

  vec3 worldPos = vec3(aGridPos.x - W * 0.5, -(aGridPos.y - H * 0.5), z);
  float camDist = 520.0;
  float tiltRad = 0.44 * clamp(effDepth, 0.0, 1.0);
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
uniform vec4 uColonyTone[28];
uniform int uColonyMat[28];

uniform float uAttraction;
uniform float uDistortion;
uniform float uTurbulence;
uniform float uDensity;         // Refined usable response centered at approved 0.52
uniform float uMarkScale;
uniform float uRichness;
uniform float uDepth;
uniform float uMemory;
uniform float uMemoryWeight;
uniform float uDestruction;
uniform int uMaterialStudy;
uniform int uMonochrome;
uniform int uTreatment; // 0: 041; 1–5: restrained studies; 6–7: stronger pigment and mineral bounds
uniform float uPixelScale;
uniform sampler2D uTexMemory;

vec3 organicPigmentBase(vec2 p, vec2 wp, float baseHue, float colSat, float colLight, float detailAmt, int s) {
  float m1 = field2(wp * 0.42, s + 83);
  float m2 = field2(wp * 1.10 + vec2(31.0, -47.0), s + 97);
  float hueDrift = m1 * 16.0 + m2 * 9.0 * detailAmt;
  float lightDrift = m1 * 0.08 + m2 * 0.04 * detailAmt;
  float satBoost = uRichness < 1.0 ? 0.45 + 0.55 * (uRichness - 0.4) / 0.6 : 1.0 + 0.22 * (uRichness - 1.0) / 0.35;
  float fineTooth = noise2(p * 0.34, s + 109) * 0.030 * (0.45 + 0.55 * detailAmt);
  float pigmentFibre = noise2(vec2(p.x * 0.12 + p.y * 0.035, p.y * 0.045), s + 115)
    * 0.045 * (0.38 + 0.62 * detailAmt);
  return hslToRgb(
    mod(baseHue + hueDrift + 360.0, 360.0),
    clamp((colSat + 0.06 * m2) * satBoost, 0.30, 0.96),
    clamp(colLight + lightDrift + fineTooth + pigmentFibre, 0.16, 0.78)
  );
}

vec4 evalMaterial(int matId, vec2 p, vec2 wp, vec2 flowDir, float baseHue, float colSat, float colLight,
                  float strain, float mScale, float detailAmt, float destroy, int s, out float monoOut) {
  float satBoost = uRichness < 1.0 ? 0.45 + 0.55 * (uRichness - 0.4) / 0.6 : 1.0 + 0.22 * (uRichness - 1.0) / 0.35;
  float calmDetail = clamp((0.52 - uDensity) / 0.32, 0.0, 1.0);
  float richDetail = clamp((uDensity - 0.52) / 0.58, 0.0, 1.0);
  vec3 paperCream = vec3(0.955, 0.925, 0.855);
  float survive = 1.0;

  // Responsive medium & fine masks driven by detailAmt (stronger range from uDensity 0.40 -> 0.64!)
  float medMask = smoothstep(0.12, 0.56, detailAmt);
  float fineMask = smoothstep(0.38, 0.82, detailAmt);
  vec3 calmGround = organicPigmentBase(p, wp, baseHue, colSat, colLight, detailAmt, s + 71);

  if (matId == 0) {
    // 0 · CRYSTALLINE MINERAL (Refined in 035 — less polygonal, richer internal mineral striations):
    float sc = (0.0082 + 0.0045 * strain + 0.005 * destroy) * mScale;
    vec2 shearP = vec2(p.x * 1.22 + p.y * 0.30, -p.x * 0.24 + p.y * 0.84);
    // Stronger organic domain warp breaks straight digital Voronoi edges into natural mineral cleavage
    vec2 rockWarp = vec2(field2(p * 0.38, s + 101), field2(p * 0.38 + vec2(43.0, -29.0), s + 113)) * 0.68;
    vec4 f1 = voronoi(shearP * sc + rockWarp, s + 127);
    vec4 f2 = voronoi(shearP * sc * 2.25 + rockWarp * 1.15, s + 139);

    // Irregular structure inside each mineral plane, without repeating relief ribs.
    vec2 cleaveDir = vec2(cos(f1.z * TAU), sin(f1.z * TAU));
    vec2 cleaveAcross = vec2(-cleaveDir.y, cleaveDir.x);
    vec2 cleaveP = vec2(dot(p, cleaveDir) * 0.16,
                       dot(p, cleaveAcross) * 0.07);
    float striation = noise2(cleaveP, s + 193) * (0.014 * medMask + 0.012 * fineMask);
    float planeGrad = sin(dot(p, cleaveDir) * 0.024 + f1.w * 4.0) * 0.048;
    float mineralWash = field2(p * 2.1, s + 195) * (0.032 + 0.030 * medMask);

    float opticalShift = (f1.z - 0.5) * 24.0 + (f2.z - 0.5) * 10.0 * fineMask
      + striation * 110.0 + mineralWash * 24.0;
    float facetLight = clamp(colLight - 0.09 + 0.21 * f1.z + planeGrad + striation + mineralWash, 0.16, 0.79);
    vec3 facetCol = hslToRgb(mod(baseHue + opticalShift + 360.0, 360.0), clamp((colSat + 0.04 * (f1.w - 0.5)) * satBoost, 0.34, 0.96), facetLight);
    // Blend softly with organic wash near cleavage interiors so planes read as mineral pigment, not flat polygons
    float edgeSoft = smoothstep(0.0, 0.14, f1.y);
    float planeStrength = uTreatment == 7 ? 0.39 + 0.21 * medMask
      : uTreatment == 2 ? 0.46 + 0.25 * medMask : 0.58 + 0.34 * medMask;
    vec3 col = mix(calmGround, facetCol, planeStrength * mix(0.95, 0.82, edgeSoft));
    col = mix(col, calmGround, calmDetail * 0.58);
    if (uTreatment == 2 || uTreatment == 7) {
      float fractureGate = smoothstep(0.00, 0.36, field2(p * 0.56, s + 207)) * medMask;
      float fineFracture = (1.0 - smoothstep(0.008, 0.028, f2.y)) * fractureGate;
      float sediment = field2(p * 1.35 + vec2(f1.z * 18.0, f1.w * 13.0), s + 211);
      float strength = uTreatment == 7 ? 1.8 : 1.0;
      col *= 1.0 + sediment * 0.045 * strength * (0.35 + 0.65 * medMask);
      col = mix(col, calmGround * 0.72, fineFracture * 0.33 * strength);
      if (uTreatment == 7) {
        float secondary = (1.0 - smoothstep(0.016, 0.052, abs(field2(p * 0.9, s + 217)))) * fractureGate;
        col = mix(col, calmGround * 0.68, secondary * 0.18);
      }
    }

    float fracGate1 = smoothstep(0.10 - destroy * 0.42, 0.48 - destroy * 0.20, noise2(p * 0.016, s + 163)) * (0.28 + 0.72 * medMask);
    float fracGate2 = smoothstep(0.14 - destroy * 0.35, 0.52 - destroy * 0.18, noise2(p * 0.038, s + 173)) * max(fineMask, destroy);
    float w1 = mix(0.004, 0.014, 0.5 + 0.5 * noise2(p * 0.028, s + 181)) * (1.0 + destroy * 2.2);
    float crack1 = (1.0 - smoothstep(w1 * 0.35, w1 * 1.25, f1.y)) * fracGate1;
    float crack2 = (1.0 - smoothstep(0.004, 0.014 * (1.0 + destroy * 1.8), f2.y)) * fracGate2 * 0.62;

    float brightEdge = (1.0 - smoothstep(0.005, 0.019, abs(f1.y - 0.013))) * step(0.60, f1.w) * fracGate1;
    col = mix(col, mix(paperCream, hslToRgb(mod(baseHue + 18.0, 360.0), 0.55, 0.84), 0.45), brightEdge * 0.50);
    vec3 deepCleavage = hslToRgb(mod(baseHue + 10.0, 360.0), 0.68, 0.23);
    col = mix(col, deepCleavage, clamp(crack1 * 0.46 + crack2 * 0.34, 0.0, 0.62));
    float fineCleavage = (1.0 - smoothstep(0.009, 0.027, f2.y))
      * smoothstep(-0.10, 0.28, field2(p * 0.7, s + 197)) * richDetail;
    col = mix(col, deepCleavage, fineCleavage * 0.23);

    if (destroy > 0.01) {
      float gapVoid = smoothstep(0.02 + destroy * 0.16, 0.005 + destroy * 0.06, f1.y);
      float shardDrop = smoothstep(destroy * 0.66 - 0.06, destroy * 0.66 + 0.06, f1.z + 0.16 * f2.z);
      survive = clamp((1.0 - gapVoid * smoothstep(0.12, 0.55, destroy)) * mix(1.0, shardDrop, smoothstep(0.20, 0.82, destroy)), 0.0, 1.0);
    }
    monoOut = clamp(0.28 + 0.48 * f1.z + planeGrad + striation + brightEdge * 0.20 - crack1 * 0.38 - crack2 * 0.22, 0.04, 0.96);
    return vec4(col, survive);
  }

  if (matId == 1) {
    // 1 · FLOWING ENGRAVED CONTOURS & MINERAL STRIATIONS (Refined in 035):
    // True polar-spiral inflow coordinates produce dozens of fine, long, variable-spacing engraved
    // lines and delicate mineral striations sweeping smoothly into O (no jagged cracks, no thick loops!)
    vec2 rel = p - uSink;
    float pAng = atan(rel.y, rel.x);
    float pRad = length(rel);
    float smoothBend = noise2(p * 0.0036, s + 201) * 3.6
      + noise2(p * 0.0082, s + 219) * 1.1
      + noise2(p * 0.026, s + 221) * 0.75;
    // Variable angular density: finer in compression bands & near O
    float bandDensity = mix(14.0, 26.0, clamp(0.30 + 0.45 * (0.5 + 0.5 * noise2(p * 0.005, s + 227)) + strain * 0.40, 0.0, 1.0)) * mScale;
    float phase = pAng * bandDensity + log(pRad + 34.0) * (4.2 * mScale) + smoothBend;
    if (uTreatment == 3) {
      phase += field2(p * 0.72, s + 243) * (0.55 + 0.50 * strain);
    }

    float w1 = sin(phase);
    float w2 = sin(phase * 2.0 + 0.70);
    float w3 = sin(phase + 0.24 + noise2(p * 0.017, s + 229) * 0.22);
    // Spatial modulation so contours appear in sweeping directional currents rather than uniformly everywhere
    float flowGate = smoothstep(-0.20, 0.55, noise2(wp * 0.0052, s + 233));
    float lineWeight = mix(0.05, 0.12, 0.5 + 0.5 * noise2(p * 0.020, s + 235));
    float breakGate = smoothstep(-0.38, 0.15, noise2(p * 0.012, s + 237));
    float primaryLine = (1.0 - smoothstep(lineWeight * 0.35, lineWeight, abs(w1)))
      * (0.22 + 0.78 * medMask) * (0.35 + 0.65 * flowGate) * (0.70 + 0.30 * breakGate);
    if (uTreatment == 3) {
      float continuity = smoothstep(-0.42, 0.05, field2(p * 0.48, s + 247));
      float localWeight = 0.74 + 0.50 * noise2(p * 0.015, s + 249);
      primaryLine *= continuity * localWeight;
    }
    float fineStriation = (1.0 - smoothstep(0.025, 0.09, abs(w2))) * fineMask * flowGate * breakGate * 0.38;
    float lightLine = (1.0 - smoothstep(0.025, 0.10, abs(w3))) * medMask * flowGate * breakGate * 0.45;
    float tonalBand = 0.5 + 0.5 * field2(wp * 0.34, s + 239);

    vec3 baseCol = organicPigmentBase(p, wp, baseHue + (tonalBand - 0.5) * 12.0, colSat, colLight + (tonalBand - 0.5) * 0.045, detailAmt, s + 241);
    vec3 deepEngrave = hslToRgb(mod(baseHue + 10.0, 360.0), 0.74, 0.14);
    vec3 paleEngrave = hslToRgb(mod(baseHue + 16.0, 360.0), 0.62, clamp(colLight + 0.25, 0.56, 0.84));
    vec3 col = mix(baseCol, deepEngrave, clamp(primaryLine * (0.42 + 0.34 * medMask) + fineStriation * 0.34, 0.0, 0.76));
    col = mix(col, deepEngrave, fineStriation * richDetail * 0.18);
    col = mix(col, mix(paperCream, paleEngrave, 0.55), lightLine * 0.52);

    if (destroy > 0.01) {
      float filament = smoothstep(0.16, 0.54, primaryLine * 1.10 + lightLine * 1.15 + fineStriation * 0.70 + (1.0 - smoothstep(0.06, 0.26, abs(w1))) * 0.55);
      survive = mix(1.0, filament, smoothstep(0.12, 0.84, destroy));
    }
    monoOut = clamp(0.28 + 0.36 * tonalBand - primaryLine * 0.40 - fineStriation * 0.18 + lightLine * 0.30, 0.04, 0.96);
    return vec4(col, survive);
  }

  if (matId == 2) {
    // 2 · ELONGATED DIRECTIONAL GRANULAR CURRENTS (Refined in 035):
    vec2 perpDir = vec2(-flowDir.y, flowDir.x);
    vec2 flowP = vec2(dot(p - uSink, flowDir) * 0.26, dot(p - uSink, perpDir) * 1.05);

    float activeZone = clamp(0.24 + 0.54 * noise2(wp * 0.0068, s + 331) + strain * 0.56 + (detailAmt - 0.35) * 0.45 + destroy * 0.45, 0.0, 1.0);
    float zoneGate = smoothstep(0.22, 0.68, activeZone);
    float sc = (0.105 + 0.052 * activeZone) * mScale;
    vec4 g1 = voronoi(flowP * sc, s + 307);
    vec4 g2 = voronoi(flowP * sc * 1.95 + vec2(17.3, -9.1), s + 319);

    float r1 = mix(0.14, 0.33, zoneGate * (0.45 + 0.55 * g1.z));
    float dot1 = (1.0 - smoothstep(r1 - 0.032, r1 + 0.018, g1.x)) * (0.28 + 0.72 * zoneGate);
    float r2 = mix(0.11, 0.25, zoneGate * g2.z);
    float dot2 = (1.0 - smoothstep(r2 - 0.028, r2 + 0.018, g2.x)) * zoneGate * (0.45 + 0.55 * fineMask);

    vec3 brightMark = hslToRgb(mod(baseHue + 12.0 + g1.w * 14.0, 360.0), clamp(colSat * 1.06 * satBoost, 0.45, 0.96), clamp(colLight + 0.20 + 0.10 * g1.z, 0.44, 0.85));
    vec3 deepMark = hslToRgb(mod(baseHue - 16.0 + 360.0, 360.0), 0.76, 0.27);

    vec3 col = mix(calmGround, brightMark, dot1 * (0.65 + 0.32 * zoneGate));
    col = mix(col, mix(paperCream, brightMark, 0.35), dot2 * step(0.48, g2.w) * 0.84);
    col = mix(col, deepMark, dot2 * step(g2.w, 0.28) * 0.46);

    if (destroy > 0.01) {
      float grains = smoothstep(0.18, 0.55, dot1 * 1.25 + dot2 * 1.05);
      survive = mix(1.0, grains, smoothstep(0.10, 0.82, destroy));
    }
    monoOut = clamp(0.26 + 0.50 * dot1 * (0.42 + 0.58 * zoneGate) + 0.26 * dot2 * step(0.48, g2.w), 0.04, 0.96);
    return vec4(col, survive);
  }

  if (matId == 3) {
    // 3 · ORGANIC CELLULAR FORMATIONS (Preserved from 034)
    vec2 cellWarp = vec2(field2(p * 0.65 + vec2(37.0, -51.0), s + 401), field2(p * 0.65 + vec2(-61.0, 29.0), s + 419)) * (1.15 + destroy * 0.55);
    float sc = 0.0098 * mScale;
    vec4 c1 = voronoi(p * sc + cellWarp, s + 431);
    vec4 c2 = voronoi(p * sc * 2.4 + cellWarp * 1.25, s + 449);

    float memVar = 0.65 + 0.45 * noise2(p * 0.022, s + 471);
    float outerMem = (1.0 - smoothstep(0.014 * memVar, 0.048 * memVar, c1.y)) * (0.48 + 0.52 * medMask);
    float nestedMem = (1.0 - smoothstep(0.010, 0.034, c2.y)) * (0.22 + 0.78 * fineMask) * smoothstep(0.06, 0.18, c1.y);

    float cavityWarp = field2(p * 1.2, s + 479) * 0.10;
    float cavityRegion = field2(wp * 0.58, s + 465);
    float hasCavity = smoothstep(0.62 - destroy * 0.42, 0.88 - destroy * 0.30, c1.w)
      * smoothstep(-0.22, 0.18, cavityRegion);
    float poreR = 0.10 + 0.07 * c1.z + destroy * 0.36;
    float cavity = (1.0 - smoothstep(poreR - 0.045, poreR + 0.035, c1.x + cavityWarp)) * hasCavity;
    float poreRing = (1.0 - smoothstep(0.014, 0.044, abs(c1.x + cavityWarp - poreR))) * hasCavity;

    float internalHue = baseHue + (c1.z - 0.5) * 24.0 + (c2.z - 0.5) * 12.0 * fineMask;
    vec3 cellBody = organicPigmentBase(p, wp, internalHue, colSat, colLight + (c1.z - 0.5) * 0.09, detailAmt, s + 491);
    vec3 rimCol = hslToRgb(mod(baseHue - 18.0 + 360.0, 360.0), clamp(colSat * satBoost, 0.40, 0.95), clamp(colLight + 0.16, 0.44, 0.78));
    vec3 deepInterior = hslToRgb(mod(baseHue + 14.0, 360.0), 0.69, mix(0.28, 0.15, smoothstep(0.0, 0.5, destroy)));

    vec3 col = mix(calmGround, cellBody, 0.65 + 0.35 * medMask);
    col = mix(col, deepInterior, cavity * (0.42 + 0.46 * destroy));
    col = mix(col, rimCol, clamp(outerMem * 0.36 + poreRing * 0.28, 0.0, 0.52));
    col = mix(col, deepInterior, clamp(nestedMem * 0.35, 0.0, 0.48));

    if (destroy > 0.01) {
      float tear = smoothstep(0.28, 0.68, noise2(p * 0.026, s + 499)) * destroy;
      survive = smoothstep(0.18, 0.56, (1.0 - cavity * destroy * 0.96) * (1.0 - tear * (1.0 - outerMem * 0.90)));
    }
    monoOut = clamp(0.34 + 0.28 * c1.z - cavity * 0.48 + max(outerMem, poreRing) * 0.42 - nestedMem * 0.18, 0.04, 0.96);
    return vec4(col, survive);
  }

  if (matId == 4) {
    // 4 · CALM ORGANIC PIGMENT WASH (Preserved essential breathing space)
    float marble1 = field2(wp * 0.48, s + 557);
    float marble2 = field2(wp * 1.25 + vec2(41.0, -33.0), s + 569);
    float veinCluster = smoothstep(-0.18, 0.16, field2(wp * 0.36, s + 573));
    float marbleVein = (1.0 - smoothstep(0.018, 0.080, abs(marble1 + marble2 * 0.28)))
      * (0.18 + 0.70 * medMask) * veinCluster;

    vec2 localFlow = vec2(dot(p - uSink, flowDir) * 0.035,
                          dot(p - uSink, vec2(-flowDir.y, flowDir.x)) * 0.17);
    float depositedPigment = noise2(localFlow, s + 585) * (0.022 + 0.025 * medMask);
    // Short, directionally stretched deposits live inside the pigment rather than on the page.
    vec2 fibreP = vec2(p.x * 0.18 + p.y * 0.08, p.y * 0.65);
    if (uTreatment == 1 || uTreatment == 5 || uTreatment == 6) {
      vec2 crossFlow = vec2(-flowDir.y, flowDir.x);
      fibreP = vec2(dot(p - uSink, flowDir) * 0.15,
                    dot(p - uSink, crossFlow) * 0.56);
    }
    vec4 fibreCell = voronoi(fibreP, s + 587);
    float fibreCluster = smoothstep(-0.20, 0.35, field2(wp * 0.44, s + 591));
    float fineDeposit = (1.0 - smoothstep(0.08, 0.22, fibreCell.x))
      * smoothstep(0.62, 0.82, fibreCell.z)
      * (0.45 + 0.55 * fibreCluster) * (0.40 + 0.60 * medMask);
    vec3 col = organicPigmentBase(p, wp, baseHue + marble1 * 20.0, colSat,
                                  colLight + marble1 * 0.052 + depositedPigment - fineDeposit * 0.025,
                                  detailAmt, s + 577);
    float deposit = smoothstep(0.04, 0.38, field2(wp * 1.35, s + 581)) * (0.18 + 0.72 * medMask);
    vec3 depositInk = hslToRgb(mod(baseHue - 8.0 + 360.0, 360.0),
                               clamp(colSat * satBoost, 0.40, 0.94), clamp(colLight - 0.11, 0.20, 0.68));
    col = mix(col, depositInk, deposit * 0.25);
    vec3 veinInk = hslToRgb(mod(baseHue - 12.0 + 360.0, 360.0), 0.68, 0.30);
    col = mix(col, veinInk, clamp(marbleVein * 0.34, 0.0, 0.42));
    col = mix(col, veinInk, marbleVein * richDetail * 0.28);
    col = mix(col, calmGround, calmDetail * 0.24);
    if (uTreatment == 1 || uTreatment == 5 || uTreatment == 6) {
      float catchment = smoothstep(0.10, 0.52, field2(wp * 0.72, s + 605));
      float sediment = smoothstep(0.54, 0.75, noise2(fibreP * 0.92, s + 609));
      float smallBreaks = smoothstep(0.30, 0.62, noise2(fibreP * 2.4, s + 613));
      float strength = uTreatment == 5 ? strain * 0.75 : uTreatment == 6 ? 2.2 : 1.0;
      col = mix(col, depositInk, catchment * sediment * smallBreaks * 0.18 * medMask * strength);
    }

    if (destroy > 0.01) {
      float island = smoothstep(-0.28 + destroy * 0.72, -0.14 + destroy * 0.72, marble1 + marble2 * 0.42);
      survive = mix(1.0, island, smoothstep(0.14, 0.84, destroy));
    }
    monoOut = clamp(0.36 + 0.30 * (0.5 + 0.5 * marble1) - marbleVein * 0.24, 0.04, 0.96);
    return vec4(col, survive);
  }

  // 5 · ORGANIC BRANCHING DENDRITIC NETWORKS
  vec2 nWarp = vec2(field2(p * 0.75, s + 601), field2(p * 0.75 + vec2(-49.0, 37.0), s + 613)) * 1.45;
  float sc = 0.0135 * mScale;
  vec4 n1 = voronoi(p * sc + nWarp, s + 631);
  vec4 n2 = voronoi(p * sc * 2.35 + nWarp * 1.35, s + 647);

  float weightVar = 0.65 + 0.45 * noise2(p * 0.020, s + 659);
  float trunkW = mix(0.038, 0.019, strain) * weightVar;
  float trunk = (1.0 - smoothstep(trunkW * 0.28, trunkW * 1.12, n1.y)) * (0.42 + 0.58 * medMask);
  float cap = (1.0 - smoothstep(0.009, 0.030, n2.y)) * fineMask * smoothstep(0.32, 0.0, n1.y);

  vec3 groundCol = calmGround * 0.88;
  vec3 veinCol = hslToRgb(mod(baseHue - 16.0 + 360.0, 360.0), clamp(colSat * satBoost, 0.40, 0.95), clamp(colLight + 0.18, 0.44, 0.80));
  vec3 col = mix(groundCol, veinCol, clamp(trunk * 0.86 + cap * 0.62, 0.0, 0.92));
  col = mix(col, paperCream, clamp(trunk * cap * 1.1, 0.0, 0.65));

  if (destroy > 0.01) {
    float skeleton = smoothstep(0.18, 0.55, trunk * 1.25 + cap * 0.95);
    survive = mix(1.0, skeleton, smoothstep(0.12, 0.84, destroy));
  }
  monoOut = clamp(0.20 + 0.12 * n1.z + 0.60 * trunk + 0.26 * cap, 0.04, 0.96);
  return vec4(col, survive);
}

void main() {
  float radius = length(vScreenPos - uSink);
  float aa = max(0.32, 0.95 / max(1.0, uPixelScale));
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

    vec2 wp = srcPos + vec2(field2(srcPos + vec2(117.0, -83.0), uSeed), field2(srcPos + vec2(-204.0, 67.0), uSeed + 39)) * 48.0;
    float edgeWarp = field2(srcPos * 0.72, uSeed + 17) * 0.20;

    float best1 = -10.0, best2 = -10.0;
    int mId1 = 0, mId2 = 1;
    float hue1 = 0.0, hue2 = 180.0;
    float sat1 = 0.84, sat2 = 0.84;
    float light1 = 0.46, light2 = 0.46;
    float birth1 = 0.1;

    for (int i = 0; i < 28; i++) {
      if (i >= uColonyCount) break;
      vec4 cp = uColonyPos[i];
      vec4 cm = uColonyMeta[i];
      vec4 ct = uColonyTone[i];
      vec2 dv = wp - cp.xy;
      float u = (cm.x * dv.x + cm.y * dv.y) / cp.z;
      float v = (-cm.y * dv.x + cm.x * dv.y) / cp.w;
      float d = 1.0 - length(vec2(u, v)) + edgeWarp;
      if (d > best1) {
        best2 = best1; mId2 = mId1; hue2 = hue1; sat2 = sat1; light2 = light1;
        best1 = d; mId1 = uColonyMat[i]; hue1 = cm.z; birth1 = cm.w; sat1 = ct.x; light1 = ct.y;
      } else if (d > best2) {
        best2 = d; mId2 = uColonyMat[i]; hue2 = cm.z; sat2 = ct.x; light2 = ct.y;
      }
    }

    if (best1 >= -0.46) {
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

        vec2 radialIn = normalize(uSink - srcPos + vec2(0.0001));
        vec2 swirlTan = vec2(-radialIn.y, radialIn.x);
        vec2 flowDir = normalize(radialIn + swirlTan * (0.38 * uDistortion));
        if (uTreatment == 5) {
          vec2 travel = vScreenPos - srcPos;
          float travelAmount = smoothstep(35.0, 260.0, length(travel));
          float shear = abs(dot(normalize(travel + vec2(0.0001)), swirlTan));
          strain = clamp(strain * (0.64 + 0.36 * shear) + travelAmount * shear * 0.24, 0.0, 1.0);
        }

        // 035 Refined Texture Density curve:
        // Preserves exact approved appearance at uDensity = 0.52 while giving a noticeably wider,
        // genuinely expressive range from 0.35 (serene wash) to 0.70 (rich directional detail)!
        float densGain = clamp(0.83 + (uDensity - 0.52) * 2.15, 0.18, 1.65);
        float rawWave = 0.5 + 0.5 * (noise2(wp * 0.0040, uSeed + 701) * 0.68 + noise2(wp * 0.0105, uSeed + 713) * 0.32);
        float shapedWave = pow(clamp(rawWave, 0.0, 1.0), 1.25);
        float detailAmt = clamp(mix(0.06, 1.08, shapedWave) * densGain + strain * 0.24 * densGain, 0.04, 1.28);

        float perspMod = mix(1.0, 1.0 / clamp(vPerspScale, 0.72, 1.38), clamp(uDepth * 0.75, 0.0, 1.0));
        float mScale = uMarkScale * mix(0.84, 1.56, strain * uDepth) * perspMod;

        float collapse = smoothstep(0.58, 0.91, uTime) * clamp(uDestruction, 0.0, 1.5);
        float destroyField = 0.55 + 0.65 * exp(-distH / 165.0) + 0.32 * field2(wp * 0.42, uSeed + 941);
        float destroy = clamp(collapse * destroyField, 0.0, 1.25);

        int idA = uMaterialStudy >= 0 ? uMaterialStudy : mId1;
        int idB = uMaterialStudy >= 0 ? uMaterialStudy : mId2;

        float monoA = 0.5;
        vec4 mA = evalMaterial(idA, srcPos, wp, flowDir, hue1, sat1, light1, strain, mScale, detailAmt, destroy, uSeed, monoA);

        float gap = best1 - best2;
        float interleaveNoise = field2(srcPos * 0.78, uSeed + 773) * 0.16;
        if (uTreatment == 4) {
          float fineInterleave = noise2(srcPos * 0.065, uSeed + 779);
          float boundaryVariation = 0.65 + 0.35 * noise2(wp * 0.006, uSeed + 781);
          interleaveNoise += fineInterleave * 0.09 * boundaryVariation;
        }
        float blendW = (uMaterialStudy >= 0 || best2 < -0.38) ? 0.0 : smoothstep(0.24, -0.04, gap + interleaveNoise) * 0.50;

        vec3 combinedRgb = mA.rgb;
        float combinedMono = monoA;
        float combinedSurvive = mA.a;
        if (blendW > 0.01) {
          float monoB = 0.5;
          vec4 mB = evalMaterial(idB, srcPos, wp, flowDir, hue2, sat2, light2, strain, mScale, detailAmt, destroy, uSeed + 37, monoB);
          float overprint = smoothstep(0.24, 0.76, blendW + (monoB - monoA) * 0.22);
          combinedRgb = mix(mA.rgb, mB.rgb, overprint);
          combinedMono = mix(monoA, monoB, overprint);
          combinedSurvive = mix(mA.a, mB.a, overprint);
        }

        // 035 Selective Elongated Granular Currents & Fine Throat Compression near O:
        // Reinforces gravitational inflow in selected compression bands without cluttering broad calm washes!
        if (uMaterialStudy < 0) {
          float seamBand = exp(-max(0.0, gap) * 11.0);
          float throatZone = exp(-distH / 64.0);
          float currentMask = smoothstep(0.20, 0.68, noise2(wp * 0.0055, uSeed + 379));
          float granGate = clamp((seamBand * 0.68 + throatZone * 0.78) * (0.35 + 0.65 * currentMask) * densGain, 0.0, 1.0);
          if (granGate > 0.10) {
            vec2 perpD = vec2(-flowDir.y, flowDir.x);
            vec2 fp = vec2(dot(srcPos - uSink, flowDir) * 0.26, dot(srcPos - uSink, perpD) * 1.05);
            vec4 sg = voronoi(fp * (0.095 + 0.055 * throatZone) * mScale, uSeed + 389);
            float sDot = (1.0 - smoothstep(0.14, 0.25, sg.x)) * granGate;
            vec3 brightGrain = hslToRgb(mod(hue1 + 14.0, 360.0), clamp(sat1 * 1.05, 0.48, 0.96), clamp(light1 + 0.22, 0.50, 0.86));
            vec3 darkGrain = hslToRgb(mod(hue1 - 12.0 + 360.0, 360.0), 0.76, 0.26);
            combinedRgb = mix(combinedRgb, brightGrain, sDot * step(0.46, sg.w) * 0.66);
            combinedRgb = mix(combinedRgb, darkGrain, sDot * step(sg.w, 0.24) * 0.34);
            combinedMono = mix(combinedMono, 0.88, sDot * step(0.46, sg.w) * 0.55);
          }
        }

        vec3 matRgb = uMonochrome == 1 ? vec3(combinedMono) : combinedRgb;

        // Restrained ~3% fine contrasting mineral accents along key territory seams
        float vein = field2(wp * 1.65 + vec2(90.0, 0.0), uSeed + 76);
        float seamProx = exp(-max(0.0, gap) * 16.0);
        float seamGate = smoothstep(0.26, 0.68, noise2(wp * 0.0085, uSeed + 857));
        float ivoryHairline = (1.0 - smoothstep(0.007, 0.022, abs(vein))) * seamProx * seamGate * clamp(densGain * 0.85, 0.25, 1.15);
        vec3 ivoryGold = mix(vec3(0.955, 0.925, 0.85), vec3(0.955, 0.79, 0.38), step(0.48, noise2(wp * 0.016, uSeed + 863)));
        if (uMonochrome == 1) ivoryGold = vec3(0.96);
        matRgb = mix(matRgb, ivoryGold, clamp(ivoryHairline * 0.60, 0.0, 0.64));

        // Preserved matte gravitational descent cues
        if (uDepth > 0.05) {
          float ang = atan(vScreenPos.y - uSink.y, vScreenPos.x - uSink.x);
          float asymR = distH * (1.0 + 0.26 * sin(ang + uSeedF * 0.65));
          float ringBreak = smoothstep(-0.15, 0.55, noise2(wp * 0.009, uSeed + 919));
          float depthRings = sin(log(asymR + 12.0) * 11.5 + noise2(wp * 0.010, uSeed + 911) * 3.4);
          float strataLip = (1.0 - smoothstep(0.04, 0.16, abs(depthRings))) * exp(-distH / 88.0) * 0.08 * ringBreak * clamp(uDepth, 0.0, 1.4);
          matRgb *= (1.0 - strataLip * (1.0 - collapse * 0.65));
          float lip = mix(mix(0.46, 0.72, collapse), 1.0, smoothstep(0.0, 24.0, distH));
          float perspStep = mix(1.0, mix(0.84, 0.94, collapse), vDepthNorm * 0.44);
          matRgb *= mix(1.0, lip * perspStep, clamp(uDepth * 0.80, 0.0, 1.0));
        }

        // Hyperspeed incoming-stream emergence
        if (emerge < 0.999) {
          float isFineStream = step(fineTraj, majorStream) + step(microTraj, majorStream);
          float streamBoost = (1.0 - smoothstep(0.18, 0.36, uTime)) * sin(emerge * PI) * (0.24 + 0.16 * clamp(isFineStream, 0.0, 1.0));
          matRgb = mix(bg, matRgb * (1.0 + streamBoost), smoothstep(0.0, 0.52, emerge));
        }

        // Crisp Print V Destruction with full pigment identity
        float crispSurvive = collapse > 0.01 ? smoothstep(0.24, 0.56, combinedSurvive) : 1.0;
        if (collapse > 0.01 && uMonochrome == 0) {
          float luma = dot(matRgb, vec3(0.299, 0.587, 0.114));
          vec3 vividFrag = mix(vec3(luma), matRgb, 1.0 + 0.24 * collapse) * (1.0 + 0.14 * collapse);
          matRgb = mix(matRgb, clamp(vividFrag, 0.0, 1.0), crispSurvive);
        }
        matRgb = mix(spaceBg, matRgb, crispSurvive);

        rgb = mix(voidCol, matRgb, outsideVoid);
      }
    }
  }

  // Preserved delicate palette-accurate Spectral Memory Halo around O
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

  // Opening void visibility (Print I: Existence) — slightly lifted crisp hairline for matte print legibility
  if (uTime < 0.09) {
    float rimD = abs(radius - uHorizon);
    float rimGlow = exp(-rimD * 1.18) * (1.0 - uTime / 0.09);
    rgb += vec3(0.195, 0.190, 0.235) * rimGlow;
  }

  fragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}
`;
