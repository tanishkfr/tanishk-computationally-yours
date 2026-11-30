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
    // Two families of waves cross as the material is compressed.
    for (var family = 0; family < 2; family++) for (var row = 0; row < 22; row++) {
      var pts = [], ink = (m.ink + family * 2 + Math.floor(row / 8)) % colours.length;
      for (var k = 0; k <= 56; k++) {
        var u = k / 56, x = (u - 0.5) * m.size * 3.5;
        var y = (row / 21 - 0.5) * m.size * 1.6 + Math.sin(u * (8 + q * 16) + m.phase + family * 2) * m.size * (0.1 + q * 0.13);
        if (family) y = -y;
        pts.push(transform(m, x, y, q));
      }
      pen.layer('ink-' + ink).stroke(colours[ink]).weight(0.1 + 0.12 * fade).polyline(pts);
    }
  });
  pen.layer('void').stroke('#454b59').weight(0.2).circle(cx, cy, radius);
}
