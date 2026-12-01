// 029: Return to the Artwork — WebGL2 GLSL ES 3.00 shaders
// Principle: Three-dimensional composition. Two-dimensional mark-making.
// ZERO metallic shading, ZERO specular highlights, ZERO glossy cloth folds, ZERO Fresnel CGI glow.
// Pure matte colour-as-material procedural printmaking & pigment projected into an oblique gravitational opening.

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

// Voronoi returning (nearestDist, edgeDist, cellRand, cellRand2)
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
  return a + time * (0.54 + 118.0 / (r + 118.0) + 1.08 * outer
    + distortion * (0.085 * sin(3.0 * a + seedF * 0.23) + 0.09 * sin(2.0 * a + r * 0.012 + seedF))
    + eddy);
}

float unprojectRadius(float viewR, float horizon, float depth) {
  float d = max(0.0, viewR - horizon);
  float k = 0.44 * clamp(depth, 0.0, 1.5);
  float flatD = d / max(0.22, 1.0 - k);
  for (int i = 0; i < 4; i++) {
    float e = exp(-flatD / 74.0);
    float f = flatD * (1.0 - k * e) - d;
    float df = 1.0 - k * e * (1.0 - flatD / 74.0);
    flatD = max(0.0, flatD - f / max(0.1, df));
  }
  return horizon + flatD;
}

vec4 inverseFlow(vec2 pos, vec2 sink, float horizon, float time, int seedI, float seedF,
                 float attraction, float distortion, float turbulence, float depth, bool useCompress) {
  vec2 dv = pos - sink;
  float viewR = length(dv);
  if (viewR <= horizon || time <= 0.0 || time >= 1.0) return vec4(0.0, 0.0, -1.0, 0.0);
  float rr = useCompress ? unprojectRadius(viewR, horizon, depth) : viewR;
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

// Smooth, non-clothlike asymmetric funnel geometry purely for 3D perspective composition in Study C!
float funnelDepth(float distFromHorizon, float angle, float depth, float seedF) {
  float d = max(0.0, distFromHorizon);
  float asym = 1.0 + 0.24 * sin(angle + seedF * 0.65) + 0.12 * cos(2.0 * angle - seedF * 0.4);
  float throat = -165.0 * exp(-d / (54.0 * asym));
  float bowl = -48.0 * exp(-d / 210.0);
  return (throat + bowl) * depth;
}

vec3 hslToRgb(float h, float s, float l) {
  float hh = mod(mod(h, 360.0) + 360.0, 360.0) / 30.0;
  float a = s * min(l, 1.0 - l);
  vec3 k = mod(vec3(0.0, 8.0, 4.0) + hh, 12.0);
  return l - a * clamp(min(k - 3.0, 9.0 - k), -1.0, 1.0);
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

// Study C: Oblique 3D Perspective Funnel Vertex Shader
// Smooth geometric projection (NO cloth wrinkles, NO bumpy terrain normals!)
// Depth comes from perspective foreshortening, spatial compression, and flat overlapping strata!
export const FUNNEL_VERT =
  COMMON_GLSL +
  /* glsl */ `
layout(location = 0) in vec2 aGridPos;

uniform vec2 uSink;
uniform float uHorizon;
uniform float uSeedF;
uniform float uDepth;
uniform float uTilt;
uniform vec4 uTileRect;

out vec2 vScreenPos;
out float vDepthNorm;

void main() {
  vScreenPos = aGridPos;

  float r = length(aGridPos - uSink);
  float distH = max(0.0, r - uHorizon);
  float ang = atan(aGridPos.y - uSink.y, aGridPos.x - uSink.x);
  float z = r <= uHorizon ? (-190.0 * max(0.3, uDepth) - (uHorizon - r) * 0.5) : funnelDepth(distH, ang, uDepth, uSeedF);

  vDepthNorm = clamp(-z / max(40.0, 210.0 * max(0.3, uDepth)), 0.0, 1.0);

  vec3 worldPos = vec3(aGridPos.x - W * 0.5, -(aGridPos.y - H * 0.5), z);
  float camDist = 560.0;
  float tiltRad = uTilt * 0.55;
  vec3 camPos = vec3(0.0, -sin(tiltRad) * camDist * 0.60, cos(tiltRad) * camDist);

  vec3 target = vec3((uSink.x - W * 0.5) * 0.24, -(uSink.y - H * 0.5) * 0.24, -24.0 * uDepth);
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

// Shared 2D Procedural Mark-Making & Colour-as-Material Fragment Engine
// Evaluates all 6 colour-material systems directly per pixel in source space for infinite printmaking crispness!
const MARK_MAKING_BODY = /* glsl */ `
uniform int uSeed;
uniform float uSeedF;
uniform vec2 uSink;
uniform float uHorizon;
uniform float uTime;
uniform int uColonyCount;
uniform vec4 uColonyPos[28];   // x, y, rx, ry
uniform vec4 uColonyMeta[28];  // co, si, tone, birth
uniform int uColonyMat[28];    // 0..5 material family id

uniform float uAttraction;
uniform float uDistortion;
uniform float uTurbulence;
uniform float uComplexity;
uniform float uDiversity;
uniform float uRichness;
uniform float uDepth;
uniform float uMemory;
uniform float uMemoryWeight;
uniform int uStudyMode;        // 0=A (Pigment & Microstructure), 1=B (Procedural Mark-Making), 2=C (Spatially Projected)
uniform int uMaterialStudy;    // -1=mixed, 0..5=isolate one colour-material
uniform int uMonochrome;       // 0=colour, 1=monochrome printmaking study
uniform float uPixelScale;
uniform vec4 uTileRect;
uniform sampler2D uTexMemory;

// Evaluates ONE of the 6 colour-as-material procedural mark-making systems.
// Returns vec4(r, g, b, monoValue) — pure flat matte pigment & ink, ZERO specular/metallic shading!
vec4 evalColorMaterial(int matId, vec2 p, vec2 wp, float baseHue, float strata, float strain, float markScale, int s, bool printMode) {
  float satBoost = clamp(0.65 + 0.35 * uRichness, 0.35, 1.05);
  float inkStrength = printMode ? 1.0 : 0.72;
  vec3 inkDark = vec3(0.055, 0.048, 0.072);
  vec3 paperCream = vec3(0.955, 0.925, 0.855);

  if (matId == 0) {
    // 0 · CRIMSON & VERMILION — FRACTURED PIGMENT
    // Sharp irregular angular mineral flakes, eroded boundaries, dense cracked fragments!
    // Gravity response: high strain breaks flakes into finer angular chips.
    float fracScale = (0.022 + 0.018 * strain) * markScale;
    vec2 jagged = vec2(field2(p * 1.4, s + 101), field2(p * 1.4 + vec2(43.0, -29.0), s + 113)) * 0.42;
    vec4 f1 = voronoi(p * fracScale + jagged, s + 127);
    vec4 f2 = voronoi(p * fracScale * 2.4 + jagged * 1.3, s + 139);

    // Crisp angular ink fracture cracks between flakes
    float crackW = (0.055 + 0.065 * strain) * inkStrength;
    float crack1 = 1.0 - smoothstep(crackW * 0.4, crackW * 1.3, f1.y);
    float crack2 = (1.0 - smoothstep(0.02, 0.065, f2.y)) * 0.55;
    // Eroded flake interior micro-grain
    float flakeTone = f1.z;
    float dryGrain = noise2(p * 0.24, s + 151) * 0.08 + noise2(p * 0.58, s + 163) * 0.05;
    float chipHole = smoothstep(0.0, 0.05, f2.x - (0.14 * strain));

    // Matte pigment palette: carmine -> vermilion -> scarlet-orange with occasional pale mineral fleck
    float h = mod(baseHue + (flakeTone - 0.5) * 34.0 + (f2.z - 0.5) * 14.0 + 360.0, 360.0);
    float l = clamp(0.34 + 0.26 * flakeTone + 0.08 * f2.z + dryGrain, 0.14, 0.74);
    float sat = clamp(0.84 * satBoost, 0.30, 0.94);
    vec3 col = hslToRgb(h, sat, l);

    // Crisp dark ink cracks + subtle chalky edge on select fractured flakes (020 mineral feel!)
    float edgeChip = smoothstep(0.09, 0.04, f1.y) * step(0.68, f1.w);
    col = mix(col, paperCream * 0.92, edgeChip * 0.52);
    col = mix(col, inkDark, clamp(crack1 * 0.92 + crack2 * 0.45 + (1.0 - chipHole) * 0.65, 0.0, 0.96));
    float mono = clamp(0.30 + 0.48 * flakeTone + edgeChip * 0.22 - crack1 * 0.70 - crack2 * 0.28, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 1) {
    // 1 · ULTRAMARINE & COBALT — BOLD FLOWING ENGRAVED CONTOURS
    // Sweeping, crisp parallel printmaking contour ribbons & interference bands!
    float freq = (0.34 + 0.24 * uComplexity + 0.28 * strain) * markScale;
    float flow1 = field2(wp * 0.42, s + 201) * 7.2 + (wp.x * 0.018 - wp.y * 0.014);
    float flow2 = field2(wp * 0.82 + vec2(71.0, -43.0), s + 219) * 3.8;

    float wave1 = sin(flow1 * 4.4 * freq);
    float wave2 = sin((flow1 * 2.6 + flow2 * 1.8) * freq);
    // Crisp engraved ink lines + broad cobalt/cerulean bands (unmistakable at gallery distance!)
    float groove = smoothstep(0.16, 0.34, abs(wave1));
    float hairLine = 1.0 - smoothstep(0.05, 0.16, abs(wave2));
    float bandTone = 0.5 + 0.5 * sin(flow1 * 1.15);

    float h = mod(baseHue + (bandTone - 0.5) * 34.0 - hairLine * 20.0 + 360.0, 360.0);
    float l = mix(0.28, 0.60, bandTone);
    vec3 col = hslToRgb(h, clamp(0.86 * satBoost, 0.35, 0.96), clamp(l, 0.16, 0.78));
    vec3 prussian = vec3(0.04, 0.06, 0.18);
    col = mix(prussian, col, mix(0.14, 1.0, groove));
    col = mix(col, mix(vec3(0.70, 0.92, 1.0), paperCream, 0.48), hairLine * (printMode ? 0.88 : 0.55));
    float mono = clamp(0.10 + 0.58 * groove * (0.35 + 0.65 * bandTone) + hairLine * 0.44, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 2) {
    // 2 · AMBER & LUMINOUS YELLOW — RADIANT GRANULAR STIPPLING
    // Bold multi-scale pointillist pigment clusters (cadmium yellow, marigold, saffron, ivory)
    // over a rich warm vermilion-amber matte bed — ZERO muddy brown gravel!
    float dotScale = (0.068 + 0.042 * uComplexity + 0.055 * strain) * markScale;
    vec4 g1 = voronoi(p * dotScale, s + 307);
    vec4 g2 = voronoi(p * dotScale * 2.2 + vec2(17.3, -9.1), s + 319);
    float cluster = 0.5 + 0.5 * field2(wp * 0.58, s + 331);

    // Clear, distinct stippled pigment dots of varying sizes (readable at print distance!)
    float rLarge = mix(0.16, 0.42, cluster * (0.4 + 0.6 * g1.z));
    float dotLarge = 1.0 - smoothstep(rLarge - 0.05, rLarge + 0.04, g1.x);
    float rFine = mix(0.14, 0.34, (0.35 + 0.65 * g2.z));
    float dotFine = 1.0 - smoothstep(rFine - 0.05, rFine + 0.04, g2.x);

    // Rich warm vermilion-saffron matte ground (NEVER muddy brown!) + luminous cadmium/gold stipples
    vec3 groundCol = hslToRgb(mod(baseHue - 24.0 + 360.0, 360.0), clamp(0.86 * satBoost, 0.40, 0.94), 0.34 + 0.14 * cluster);
    vec3 brightDot = hslToRgb(mod(baseHue + 10.0 + g1.w * 14.0, 360.0), clamp(0.95 * satBoost, 0.45, 0.98), 0.58 + 0.18 * g1.z);
    vec3 crimsonSpeck = hslToRgb(mod(baseHue - 34.0 + 360.0, 360.0), 0.88, 0.24);

    vec3 col = mix(groundCol, brightDot, dotLarge * (printMode ? 0.96 : 0.82));
    col = mix(col, mix(paperCream, brightDot, 0.35), dotFine * step(0.42, g2.w) * 0.88);
    col = mix(col, crimsonSpeck, dotFine * step(g2.w, 0.24) * 0.82);
    float mono = clamp(0.20 + 0.58 * dotLarge + 0.30 * dotFine * step(0.42, g2.w) - 0.16 * dotFine * step(g2.w, 0.24), 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 3) {
    // 3 · EMERALD & LIME — ORGANIC CELLULAR MARBLING
    // Multiscale domain-warped cellular cavities, nested pores, matte dark ink interiors & crisp membranes!
    // Gravity response: cells compress anisotropically into stretched organic bubbles.
    vec2 cellWarp = vec2(field2(p + vec2(37.0, -51.0), s + 401), field2(p + vec2(-61.0, 29.0), s + 419)) * 1.35;
    float cScale = (0.024 + 0.012 * uComplexity) * markScale;
    vec4 c1 = voronoi(p * cScale + cellWarp, s + 431);
    vec4 c2 = voronoi(p * cScale * 2.7 + cellWarp * 1.5, s + 449);

    float poreR = 0.24 + 0.16 * c1.z;
    float cavity = 1.0 - smoothstep(poreR - 0.05, poreR + 0.04, c1.x);
    float ring1 = 1.0 - smoothstep(0.02, 0.075, abs(c1.x - poreR));
    float wall1 = 1.0 - smoothstep(0.015, 0.065, c1.y);
    float subCell = (1.0 - smoothstep(0.015, 0.055, c2.y)) * (1.0 - cavity) * 0.65;

    float h = mod(baseHue + (c1.z - 0.5) * 42.0 - ring1 * 28.0 + 360.0, 360.0);
    vec3 bodyCol = hslToRgb(h, clamp(0.78 * satBoost, 0.30, 0.92), 0.36 + 0.18 * c1.w);
    vec3 limeRing = hslToRgb(mod(baseHue - 38.0 + 360.0, 360.0), clamp(0.88 * satBoost, 0.35, 0.95), 0.62);
    vec3 deepPine = vec3(0.035, 0.075, 0.065);

    vec3 col = mix(bodyCol, deepPine, cavity * 0.92);
    col = mix(col, limeRing, clamp(ring1 * 0.90 + wall1 * 0.65, 0.0, 0.95));
    col = mix(col, inkDark, subCell * 0.65);
    float mono = clamp(0.42 * (1.0 - cavity) + 0.52 * max(ring1, wall1) - subCell * 0.25, 0.04, 0.96);
    return vec4(col, mono);
  }

  if (matId == 4) {
    // 4 · MAGENTA & VIOLET — EXPRESSIVE BROKEN PRINTMAKING MARKS & TRANSLUCENT WASH
    // Bold broken directional woodcut/brush strokes layered over organic magenta/violet washes!
    float ang = field2(wp * 0.35, s + 503) * PI * 1.2;
    float ca = cos(ang), sa = sin(ang);
    vec2 rotP = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
    float strokeScale = (0.052 + 0.028 * uComplexity) * markScale;
    float hatch = noise2(vec2(rotP.x * strokeScale * 0.24, rotP.y * strokeScale * 1.85), s + 521);
    float broken = smoothstep(0.12, 0.36, hatch);
    float darkCut = smoothstep(0.28, 0.52, noise2(vec2(rotP.x * strokeScale * 0.32 + 9.0, rotP.y * strokeScale * 2.1), s + 541));
    float wash = 0.5 + 0.5 * field2(wp * 0.65, s + 557);

    float h = mod(baseHue + (wash - 0.5) * 48.0 + broken * 18.0 + 360.0, 360.0);
    vec3 baseWash = hslToRgb(h, clamp(0.80 * satBoost, 0.32, 0.92), 0.28 + 0.20 * wash);
    vec3 roseMark = hslToRgb(mod(baseHue + 20.0, 360.0), clamp(0.90 * satBoost, 0.40, 0.96), 0.62);
    vec3 deepPlum = vec3(0.08, 0.025, 0.11);

    vec3 col = mix(baseWash, roseMark, broken * (printMode ? 0.90 : 0.72));
    col = mix(col, deepPlum, darkCut * 0.76);
    float mono = clamp(0.24 * wash + 0.58 * broken - 0.38 * darkCut, 0.04, 0.96);
    return vec4(col, mono);
  }

  // 5 · TURQUOISE & CYAN — BRANCHING DENDRITIC NETWORKS
  // Connected branching veins, fine etched capillaries, delicate tendrils!
  // Gravity response: veins stretch into increasingly fine threads toward O.
  vec2 nWarp = vec2(noise2(p * 0.016, s + 601), noise2(p * 0.016, s + 613)) * 1.15;
  float nScale = (0.022 + 0.012 * uComplexity + 0.012 * strain) * markScale;
  vec4 n1 = voronoi(p * nScale + nWarp, s + 631);
  vec4 n2 = voronoi(p * nScale * 2.55 + nWarp * 1.4, s + 647);

  float trunkW = mix(0.068, 0.032, strain);
  float trunk = 1.0 - smoothstep(trunkW * 0.3, trunkW * 1.1, n1.y);
  float cap = (1.0 - smoothstep(0.012, 0.045, n2.y)) * (0.45 + 0.55 * smoothstep(0.35, 0.0, n1.y));
  float fineDark = 1.0 - smoothstep(0.006, 0.022, abs(n1.y - 0.09));

  vec3 tealGround = hslToRgb(mod(baseHue + 12.0, 360.0), clamp(0.70 * satBoost, 0.28, 0.86), 0.18 + 0.10 * n1.z);
  vec3 cyanVein = hslToRgb(mod(baseHue - 10.0 + 360.0, 360.0), clamp(0.88 * satBoost, 0.35, 0.94), 0.62);
  vec3 col = mix(tealGround, cyanVein, clamp(trunk * 0.92 + cap * 0.62, 0.0, 0.96));
  col = mix(col, paperCream, clamp(trunk * cap * 1.4, 0.0, 0.85));
  col = mix(col, inkDark, fineDark * 0.65);
  float mono = clamp(0.14 + 0.66 * trunk + 0.32 * cap - 0.14 * fineDark, 0.04, 0.96);
  return vec4(col, mono);
}

vec3 renderArtwork(vec2 screenPos, float depthNorm) {
  float radius = length(screenPos - uSink);
  float aa = max(0.35, 1.0 / max(1.0, uPixelScale));
  vec3 voidCol = vec3(0.008, 0.008, 0.014);
  vec3 paperDark = vec3(0.024, 0.022, 0.030);
  float outsideVoid = smoothstep(uHorizon - aa, uHorizon + aa, radius);
  vec3 bg = mix(voidCol, paperDark, outsideVoid);

  bool useCompress = (uStudyMode == 2);
  vec4 inv = inverseFlow(screenPos, uSink, uHorizon, uTime, uSeed, uSeedF,
                         uAttraction, uDistortion, uTurbulence, uDepth, useCompress);
  vec3 rgb = bg;

  if (inv.z >= 0.0) {
    vec2 srcPos = inv.xy;
    float distH = inv.z;

    // Domain-warped source coordinates for organic territory shapes (020/025 lineage!)
    vec2 wp = srcPos + vec2(field2(srcPos + vec2(117.0, -83.0), uSeed), field2(srcPos + vec2(-204.0, 67.0), uSeed + 39)) * 68.0;
    float edgeWarp = field2(srcPos, uSeed + 17) * 0.29;

    // Find top-2 overlapping colony territories for organic, non-collage material transitions!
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
      float vein = field2(wp * 2.5 + vec2(90.0, 0.0), uSeed + 76);
      float veinLead = clamp(abs(vein) * 3.8, 0.0, 1.0);
      float birth = 0.03 + birth1 * 0.32 + 0.14 * clamp(1.0 - best1, 0.0, 1.0) + 0.16 * veinLead;

      if (uTime >= birth) {
        float emerge = smoothstep(0.0, 0.11, uTime - birth);
        float strata = field2(wp * (0.55 + 0.3 * uComplexity), uSeed + 51) * 2.6 + noise2(wp * 0.009, uSeed + 63) * 0.85;
        float strain = clamp(exp(-distH / 88.0) * (0.45 + 0.32 * uDistortion + 0.25 * uTurbulence), 0.0, 1.0);

        // Spatial variation in mark size: larger loose marks in outer areas, finer compressed marks near O!
        float markScale = mix(0.86, 1.24, strain * uDepth);
        bool printMode = (uStudyMode >= 1);

        int idA = uMaterialStudy >= 0 ? uMaterialStudy : mId1;
        int idB = uMaterialStudy >= 0 ? uMaterialStudy : mId2;

        vec4 mA = evalColorMaterial(idA, srcPos, wp, hue1, strata, strain, markScale, uSeed, printMode);

        // Organic boundary interaction: neighbouring materials interleave & erode into each other
        // (NO hard sticker/collage seams!)
        float gap = best1 - best2;
        float interleaveNoise = field2(srcPos * 1.15, uSeed + 773) * 0.18;
        float blendW = (uMaterialStudy >= 0 || best2 < -0.35) ? 0.0 : smoothstep(0.24, -0.02, gap + interleaveNoise) * 0.50;

        vec4 combined = mA;
        if (blendW > 0.01 && idB != idA) {
          vec4 mB = evalColorMaterial(idB, srcPos, wp, hue2, strata, strain, markScale, uSeed + 37, printMode);
          // Crisp lithographic overprint / organic threshold bleed rather than muddy linear blur!
          float overprint = smoothstep(0.32, 0.68, blendW + (mB.w - mA.w) * 0.28);
          combined = mix(mA, mB, overprint);
        }

        vec3 matRgb = uMonochrome == 1 ? vec3(combined.w) : combined.rgb;

        // 7th Material Accent: Ivory & Gold fine mineral veins & localized bright accents
        // cutting organically across territory boundaries (020 signature contrast!)
        float seamProximity = exp(-max(0.0, gap) * 14.0);
        float ivoryVein = 1.0 - smoothstep(0.012, 0.042, abs(vein));
        float goldDust = step(0.92, hash2i(int(floor(srcPos.x * 0.85)), int(floor(srcPos.y * 0.85)), uSeed + 881)) * seamProximity;
        float ivoryDeposit = smoothstep(0.58, 0.72, field2(wp * 0.9, uSeed + 853)) * seamProximity;
        float accentAmt = clamp(ivoryVein * (0.28 + 0.55 * seamProximity) + ivoryDeposit * 0.62 + goldDust * 0.85, 0.0, 0.88);
        vec3 ivoryGold = mix(vec3(0.96, 0.93, 0.85), vec3(0.95, 0.78, 0.34), step(0.5, noise2(wp * 0.02, uSeed + 863)));
        if (uMonochrome == 1) ivoryGold = vec3(0.95);
        matRgb = mix(matRgb, ivoryGold, accentAmt * (0.55 + 0.45 * uDiversity));

        // Subtle matte paper / dry-pigment micro-grain (ZERO glossy specular!)
        float paperGrain = (noise2(srcPos * 0.75, uSeed + 941) * 0.5 + noise2(srcPos * 1.6, uSeed + 953) * 0.5) * 0.045;
        matRgb += vec3(paperGrain);

        // Organic gravitational tearing right at the high-strain lip of O (crisp 020 mineral rim)
        if (strain > 0.52) {
          float tearField = abs(field2(srcPos * 1.85 + vec2(55.0, -31.0), uSeed + 341));
          float tearCut = (strain - 0.52) * 0.24;
          float intact = smoothstep(tearCut * 0.45, tearCut * 1.05, tearField);
          matRgb = mix(voidCol, matRgb, intact);
        }

        // Controlled depth-dependent tonal deepening into O (matte pigment value shift, NOT CGI lighting!)
        float throatShade = mix(0.22, 1.0, smoothstep(0.0, 56.0, distH));
        float perspDepth = uStudyMode == 2 ? mix(1.0, 0.58, depthNorm * 0.65) : 1.0;
        matRgb *= mix(1.0, throatShade * perspDepth, clamp(uDepth * 0.85, 0.0, 1.0));

        // Smooth emergence of incoming filaments in early stages
        if (emerge < 0.999) {
          matRgb = mix(bg, matRgb, smoothstep(0.0, 0.65, emerge));
        }

        rgb = mix(voidCol, matRgb, outsideVoid);
      }
    }
  }

  // Delicate, palette-accurate Spectral Memory Halo around O
  if (radius > uHorizon - aa && uMemoryWeight > 0.0 && uMemory > 0.0) {
    float angle = atan(screenPos.y - uSink.y, screenPos.x - uSink.x);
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

  // Subtle intentional opening rim at t=0
  if (uTime < 0.09) {
    float rimD = abs(radius - uHorizon);
    float rimGlow = exp(-rimD * 1.5) * (1.0 - uTime / 0.09);
    rgb += vec3(0.09, 0.085, 0.12) * rimGlow;
  }

  return clamp(rgb, 0.0, 1.0);
}
`;

export const RENDER_2D_FRAG =
  COMMON_GLSL +
  MARK_MAKING_BODY +
  /* glsl */ `
in vec2 vUv;
out vec4 fragColor;

void main() {
  vec2 screenPos = vec2(
    uTileRect.x + vUv.x * uTileRect.z,
    uTileRect.y + (1.0 - vUv.y) * uTileRect.w
  );
  fragColor = vec4(renderArtwork(screenPos, 0.0), 1.0);
}
`;

export const FUNNEL_FRAG =
  COMMON_GLSL +
  MARK_MAKING_BODY +
  /* glsl */ `
in vec2 vScreenPos;
in float vDepthNorm;
out vec4 fragColor;

void main() {
  fragColor = vec4(renderArtwork(vScreenPos, vDepthNorm), 1.0);
}
`;
