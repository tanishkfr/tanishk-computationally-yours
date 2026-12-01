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
      fracture: chance.range(0, 1), broken: false,
      history: [], consumed: false, consumedAt: -1
    };
    total += mass; matter.push(item);
  }
  var consumed = 0, radius = 17, current = Math.round(Math.max(0, Math.min(1, p.time)) * STEPS);
  var traceSteps = Math.round(p.traces);
  for (var step = 0; step < current; step++) {
    var fragments = [];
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
      } else {
        m.x = nx; m.y = ny;
        // A split redistributes the parent's mass; neither child creates matter.
        if (!m.broken && m.fracture < p.fragmentation && d < radius + 105 && d > radius + 8) {
          m.mass *= 0.5; m.broken = true; m.material = 2;
          fragments.push(Object.assign({}, m, {
            x: nx - uy * 2, y: ny + ux * 2, spin: -m.spin,
            wave: m.wave + 1, history: m.history.slice(), mass: m.mass
          }));
        }
      }
      while (m.history.length && m.history[0][4] < current - traceSteps) m.history.shift();
    }
    matter.push.apply(matter, fragments);
  }
  var active = 0, pending = 0;
  matter.forEach(function (m) {
    if (!m.consumed) { if (current <= m.arrival) pending += m.mass; else active += m.mass; }
  });
  return { matter: matter, radius: radius, total: total, consumed: consumed, active: active, pending: pending, step: current };
}

export function draw(pen, p, chance, page) {
  var state = simulate(p, chance), cx = page.width/2, cy = page.height/2;
  var radius = state.radius, clipRadius = radius + 1;
  var colours = p.spectrum === 'Monochrome' ? ['#8190a6','#9caabb','#b8c3d1','#d1d9e1','#a0adbd','#c4cedb','#dce3eb','#ffffff'] : SPECTRUM;
  var visibleMatter = state.matter.filter(function (m) {
    return !m.consumed && m.history.length && (p.composition === 'Fabric' || (p.composition === 'Mixed' && m.material !== 2));
  });
  // Join neighbouring pieces into one fabric; the knots are the actual moving matter.
  visibleMatter.forEach(function (m, index) {
    var neighbours = [];
    for (var k = index + 1; k < visibleMatter.length; k++) {
      var other = visibleMatter[k], dx = m.x - other.x, dy = m.y - other.y;
      var distance2 = dx*dx + dy*dy;
      if (distance2 < 75*75) neighbours.push({ item: other, d: distance2 });
    }
    neighbours.sort(function (a, b) { return a.d - b.d; });
    neighbours.slice(0, 2).forEach(function (n) {
      var other = n.item, segments = outside(m.x,m.y,other.x,other.y,clipRadius);
      var colour = (m.ink + other.ink) % colours.length;
      pen.layer('spectrum-' + colour).stroke(colours[colour]).weight(0.18);
      segments.forEach(function (s) { pen.line(cx+s[0],cy+s[1],cx+s[2],cy+s[3]); });
    });
    // Interpolate between the recent paths of two neighbouring knots.
    // These strands describe their shared sheet; they do not add mass.
    if (index % 2 || !neighbours.length) return;
    var partner = neighbours[0].item, length = Math.min(m.history.length, partner.history.length);
    var colour = m.ink;
    pen.layer('spectrum-' + colour).stroke(colours[colour]).weight(0.18);
    for (var row = 1; row < 9; row++) {
      var f = row / 9;
      for (var t = 0; t + 3 < length; t += 3) {
        var a = m.history[m.history.length-length+t], b = partner.history[partner.history.length-length+t];
        var c = m.history[m.history.length-length+t+3], d = partner.history[partner.history.length-length+t+3];
        var lines = outside(a[0]*(1-f)+b[0]*f,a[1]*(1-f)+b[1]*f,c[0]*(1-f)+d[0]*f,c[1]*(1-f)+d[1]*f,clipRadius);
        lines.forEach(function (s) { pen.line(cx+s[0],cy+s[1],cx+s[2],cy+s[3]); });
      }
    }
  });
  state.matter.forEach(function (m) {
    if (!m.history.length || (m.consumed && state.step - m.consumedAt > p.traces)) return;
    var h = m.history, stride = m.material === 2 ? 4 : 3;
    // Short disconnected segments reveal acceleration while retaining vector strokes.
    for (var j = 0; j < h.length; j += stride) {
      var a = h[j], b = h[Math.min(j + stride - 1, h.length - 1)];
      var segments = outside(a[0], a[1], b[2], b[3], clipRadius);
      var age = 1 - (state.step - b[4]) / (p.traces + 1);
      var distance = Math.sqrt(b[2]*b[2] + b[3]*b[3]);
      var weight = m.thick * (m.material === 2 ? 0.42 : 0.85) * Math.max(0.2, age) * (1 + 0.6 * Math.max(0, 1 - distance / 200));
      var ink = distance < radius + 70 && m.speed > 6 && m.ink % 3 === 0 ? 7 : m.ink;
      pen.layer('spectrum-' + ink).stroke(colours[ink]).weight(weight);
      segments.forEach(function (s) { pen.line(cx+s[0],cy+s[1],cx+s[2],cy+s[3]); });
    }
  });
  // The interior is the paper background; no simulated matter is drawn inside it.
  pen.layer('horizon').stroke('#55627f').weight(0.28).circle(cx, cy, radius);
}
