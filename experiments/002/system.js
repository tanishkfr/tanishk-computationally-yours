// O: a finite collection of matter is drawn towards an off-centre void.
// All properties are chosen before time is applied, so one seed is one universe.
export function draw(pen, p, chance, page) {
  var w = page.width, h = page.height, t = Math.max(0, Math.min(1, p.time));
  var cx = w * 0.72, cy = h * 0.53, matter = [], colours = ['#b6d8e8', '#6dbdd1', '#dba5d5', '#e6c77c', '#e8e7e0'];
  for (var i = 0; i < 42; i++) {
    matter.push({
      x: chance.range(-0.1, 0.68) * w, y: chance.range(0.08, 0.92) * h,
      size: chance.range(12, 47), angle: chance.range(-1.3, 1.3),
      arrival: chance.range(0.08, 0.32), end: chance.range(0.59, 0.96),
      phase: chance.range(0, 6.28), ink: chance.int(0, colours.length - 1)
    });
  }
  var consumed = matter.filter(function (m) { return t >= m.end; }).length;
  var radius = 5 + 23 * Math.sqrt(consumed / matter.length);
  function transform(m, x, y, progress) {
    var pull = Math.pow(progress, 1.65) * 0.86;
    var xx = m.x + x * Math.cos(m.angle) - y * Math.sin(m.angle);
    var yy = m.y + x * Math.sin(m.angle) + y * Math.cos(m.angle);
    var dx = cx - xx, dy = cy - yy, d = Math.sqrt(dx * dx + dy * dy) || 1;
    var twist = Math.sin(progress * Math.PI) * p.turbulence * 0.12;
    return [xx + dx * pull - dy / d * twist * m.size, yy + dy * pull + dx / d * twist * m.size];
  }
  matter.forEach(function (m) {
    if (t < m.arrival || t >= m.end) return;
    var q = (t - m.arrival) / (m.end - m.arrival);
    var fade = Math.min(1, (t - m.arrival) * 10, (m.end - t) * 18);
    // A regular lattice breaks into displaced cells as pressure rises.
    var n = 7;
    for (var row = 0; row < n; row++) for (var col = 0; col < n; col++) {
      var x = (col / n - 0.5) * m.size * 2, y = (row / n - 0.5) * m.size * 2;
      var jitter = Math.sin(row * 17 + col * 29 + m.phase) * q * q * m.size * 0.12;
      var side = m.size * 2 / n * (1 - q * 0.38);
      var pts = [[x+jitter,y-jitter],[x+side+jitter,y-jitter],[x+side+jitter,y+side-jitter],[x+jitter,y+side-jitter]].map(function (a) { return transform(m,a[0],a[1],q); });
      var ink = (m.ink + row + col) % colours.length;
      pen.layer('ink-' + ink).stroke(colours[ink]).weight(0.1 + 0.15 * fade).polyline(pts, true);
    }
  });
  pen.layer('void').stroke('#454b59').weight(0.2).circle(cx, cy, radius);
}
