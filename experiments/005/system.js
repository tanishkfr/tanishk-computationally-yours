// O: finite matter follows a deterministic, seekable path into a growing void.
// Distances are millimetres. One simulation step is an artistic unit of time.
var STEPS = 190;
var SPECTRUM = ['#1167ff', '#00d7ff', '#5a6aff', '#b337ff', '#ff329a', '#ff6638', '#ffc65a', '#ffffff'];

// Return only parts of a segment outside the current event horizon.
export function outside(x1, y1, x2, y2, radius) {
  var dx = x2 - x1, dy = y2 - y1, a = dx * dx + dy * dy;
  if (!a) return [];
  var b = 2 * (x1 * dx + y1 * dy), c = x1 * x1 + y1 * y1 - radius * radius;
  var disc = b * b - 4 * a * c, cuts = [0, 1];
  if (disc >= 0) {
    var root = Math.sqrt(disc), lo = (-b - root) / (2 * a), hi = (-b + root) / (2 * a);
    if (lo > 0 && lo < 1) cuts.push(lo);
    if (hi > 0 && hi < 1) cuts.push(hi);
  }
  cuts.sort(function (u, v) { return u - v; });
  var result = [];
  for (var i = 1; i < cuts.length; i++) {
    var m = (cuts[i - 1] + cuts[i]) / 2, mx = x1 + m * dx, my = y1 + m * dy;
    if (mx * mx + my * my >= radius * radius - 0.00001) {
      result.push([x1 + cuts[i-1]*dx, y1 + cuts[i-1]*dy, x1 + cuts[i]*dx, y1 + cuts[i]*dy]);
    }
  }
  return result;
}

// The inventory is made before stepping, independent of the requested time.
export function simulate(p, chance) {
  var count = Math.round(p.abundance), matter = [], centres = [];
  for (var g = 0; g < 4; g++) centres.push(chance.range(0, Math.PI * 2));
  var total = 0;
  for (var i = 0; i < count; i++) {
    var angle = i % 5 ? centres[i % 4] + chance.gauss(0, 0.28) : chance.range(0, Math.PI * 2);
    var dist = chance.range(300, 540), mass = chance.range(0.5, 1.5);
    var item = {
      x: Math.cos(angle) * dist, y: Math.sin(angle) * dist,
      speed: chance.range(3.5, 5.8), spin: chance.range(-1, 1),
      wave: chance.range(0, Math.PI * 2), mass: mass,
      arrival: chance.int(5, 76), ink: chance.int(0, 7),
      thick: chance.range(0.15, 0.95), material: chance.int(0, 2),
      history: [], consumed: false, consumedAt: -1
    };
    total += mass; matter.push(item);
  }
  var consumed = 0, radius = 17, current = Math.round(Math.max(0, Math.min(1, p.time)) * STEPS);
  var traceSteps = Math.round(p.traces);
  for (var step = 0; step < current; step++) {
    for (var j = 0; j < matter.length; j++) {
      var m = matter[j];
      if (m.consumed || step < m.arrival) continue;
      var d = Math.sqrt(m.x*m.x + m.y*m.y) || 1, ux = m.x/d, uy = m.y/d;
      // Velocity accelerates inward; tangential and turbulent forces bend the path.
      m.speed = Math.min(12, m.speed + 0.045 * p.attraction);
      var turn = p.angular * m.spin * 1.8 + p.turbulence * Math.sin(step * 0.06 + m.wave) * 0.8;
      var nx = m.x - ux*m.speed - uy*turn, ny = m.y - uy*m.speed + ux*turn;
      var visible = outside(m.x, m.y, nx, ny, radius);
      m.history.push([m.x, m.y, nx, ny, step]);
      if (m.x*m.x + m.y*m.y <= radius*radius || visible.length === 0 || visible.length > 1 || nx*nx + ny*ny <= radius*radius) {
        m.consumed = true; m.consumedAt = step; consumed += m.mass;
        radius = 17 + 52 * Math.sqrt(consumed / total);
      } else { m.x = nx; m.y = ny; }
      while (m.history.length && m.history[0][4] < current - traceSteps) m.history.shift();
    }
  }
  var active = 0, pending = 0;
  matter.forEach(function (m) {
    if (!m.consumed) { if (current <= m.arrival) pending += m.mass; else active += m.mass; }
  });
  return { matter: matter, radius: radius, total: total, consumed: consumed, active: active, pending: pending, step: current };
}

export function draw(pen, p, chance, page) {
  var state = simulate(p, chance), cx = page.width/2, cy = page.height/2;
  var radius = state.radius;
  state.matter.forEach(function (m) {
    if (!m.history.length || (m.consumed && state.step - m.consumedAt > p.traces)) return;
    var ink = m.ink, h = m.history, stride = 3;
    // Short disconnected segments reveal acceleration while retaining vector strokes.
    for (var j = 0; j < h.length; j += stride) {
      var a = h[j], b = h[Math.min(j + stride - 1, h.length - 1)];
      var segments = outside(a[0], a[1], b[2], b[3], radius);
      var age = 1 - (state.step - b[4]) / (p.traces + 1);
      var distance = Math.sqrt(b[2]*b[2] + b[3]*b[3]);
      var weight = m.thick * Math.max(0.2, age) * (1 + 0.6 * Math.max(0, 1 - distance / 200));
      pen.layer('spectrum-' + ink).stroke(SPECTRUM[ink]).weight(weight);
      segments.forEach(function (s) { pen.line(cx+s[0],cy+s[1],cx+s[2],cy+s[3]); });
    }
  });
  // The interior is the paper background; no simulated matter is drawn inside it.
  pen.layer('horizon').stroke('#55627f').weight(0.28).circle(cx, cy, radius);
}
