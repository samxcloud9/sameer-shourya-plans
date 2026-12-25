/* Mercury: living metal wherever the page answers you. One small GPU context paints every spot, and each spot only runs
   while it is on screen. The chosen plan is held by a ring that flows to it, and the name you grew drips over the edge into the band below. */
(function () {
  var T = window.Tick, $ = function (id) { return document.getElementById(id); }, MAX = 24;
  var M = window.METAL, glass = document.createElement('canvas'), gl = /[?&]gl=0/.test(location.search) ? null : glass.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;
  /* Every body is an upright drop: xy its foot, z its radius, w how far its neck reaches up. They melt together by a soft
     minimum that also hands back the slope, so one pass over the bodies is enough; a second one, moved along the light, is the shadow. */
  var u = M.program(gl, `precision highp float;
    uniform vec4 body[${MAX}], box; uniform vec3 air, lead, dusk; uniform int count; uniform float H, dpr, k, top, ring, bevel, wob, swell, time, boxR, lift, room;
    ${M.GL}
    float melt(vec2 p, out vec2 g, out float hot) {
      float sum = 0., w; g = vec2(0.); hot = 0.;
      for (int i = 0; i < ${MAX}; i++) {
        if (i >= count) break;
        vec4 b = body[i]; float h = b.w > 0. ? clamp((p.y - b.y + b.w) / b.w, 0., 1.) : 1.;
        vec2 v = p - vec2(b.x, b.y - b.w * (1. - h)); float l = sqrt(dot(v, v) + .03 * b.z * b.z + 1e-6);
        w = exp(-clamp((l - abs(b.z) * mix(.34, 1., h * h)) / k, -40., 40.)); sum += w; g += w * v / l; hot += w * step(b.z, 0.);
      }
      if (top > -99.) { float y = p.y - top - 3. * sin(p.x * .011 + time * .7) - 2. * sin(p.x * .023 - time * .9); w = exp(-clamp(y / k, -40., 40.)); sum += w; g += w * vec2(0., 1.); }
      if (box.z > 0.) {
        vec2 c = p - box.xy, q = abs(c) - box.zw + boxR, o = max(q, 0.); float l = length(o);
        vec2 v = l > .001 ? sign(c) * o / l : q.x > q.y ? vec2(sign(c.x), 0.) : vec2(0., sign(c.y));
        l += min(max(q.x, q.y), 0.) - boxR + ring; w = exp(-clamp((abs(l) - ring) / k, -40., 40.)); sum += w; g += w * v * sign(l);
      }
      return max(sum, 1e-20);
    }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, H * dpr - gl_FragCoord.y) / dpr, z = p * swell, g; float hot, dark = 0.;
      p += wob * vec2(sin(z.y + time * 1.9) + .5 * sin(z.y * 1.7 - time * 2.6), sin(z.x * 1.1 - time * 1.7) + .5 * sin(z.x * 1.9 + time * 2.3));
      if (lift > 0.) dark = .5 * soft(-k * log(melt(p - lift * FALL, g, hot)), .8 + lift * .27);
      float sum = melt(p, g, hot), d = -k * log(sum), a = clamp(.5 - d * dpr, 0., 1.), turn = room > 0. ? bevel * mix(.5, 1., smoothstep(2., 30., p.y - top)) : bevel; dark *= 1. - a;      // along the edge the metal is thinner, so it turns down sooner
      if (a + dark < .004) discard;
      vec2 n = g / sum; float m = length(n), t = clamp(-d / turn, 0., 1.);
      n /= max(m, 1e-4); t = (1. - t) * mix(1., min(m, 1.), smoothstep(0., .5, t));
      vec3 c = a > 0. ? room > 0. ? chrome(vec2(n.x, -n.y) * t, p / room, air, lead, hot / sum, time) : skin(n, t, p, air, lead, hot / sum, time) : vec3(0.);
      gl_FragColor = vec4(c * a + dusk * dark, a + dark);
    }`);
  if (!u) return;
  var lost = false, pool = new Float32Array(MAX * 4), n = 0, low = 0, spots = [], LEAD = M.hex(getComputedStyle(document.documentElement).getPropertyValue('--lead')), pull = M.pull, around = M.around;
  /* a body of metal; r below zero makes it molten copper, which cools to silver where it runs into the rest */
  function put(x, y, r, neck) { if (n < MAX && Math.abs(r) > .3) { pool.set([x, y, r, neck || 0], n * 4); n++; low = Math.max(low, y + Math.abs(r)); } }
  function at0() { return { x: 0, v: 0 }; }

  /* A place on the page with metal in it. draw() puts bodies down and returns how to paint them. */
  function spot(host, name, sharp, draw) {
    var c = document.createElement('canvas'), pen = c.getContext('2d'), s = { c: c, host: host, W: 0, H: 0, x: 0, y: 0, still: false, air: [0, 0, 0], held: new Float32Array(MAX * 4), n: 0, box: null }, was = 0; spots.push(s);
    c.className = 'mercury ' + name; c.setAttribute('aria-hidden', 'true'); host.prepend(c);
    T.measure(function () {
      if (c.parentNode !== host) host.prepend(c);
      var b = T.box(c), one = window.devicePixelRatio || 1, dpr = Math.min(one < 1.6 ? one * 1.35 : one, sharp) * T.quality, w = Math.round(b.w * dpr), h = Math.round(b.h * dpr);
      s.x = b.x; s.y = b.y; s.W = b.w; s.H = b.h; s.dpr = dpr; s.still = false; s.air = around(host); if (s.sized) s.sized();
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    });
    T.add(function (dt) {
      if (lost || s.still || !s.W || s.y > T.y + T.H + 240 || s.y + s.H < T.y - 240) return;
      n = 0; low = 0; var o = draw(s, dt), w = c.width; if (T.reduce) s.still = true; s.held.set(pool); s.n = n; s.box = o.box; s.boxR = o.boxR;
      var h = Math.min(c.height, Math.ceil((o.tall ? s.H : low + 3 * o.k + 8 + (o.lift || 0) * 2) * s.dpr)); if (!w || !h) return;      // paint no further down than the metal reaches
      if (glass.width < w || glass.height < h) { glass.width = Math.max(glass.width, w); glass.height = Math.max(glass.height, h); }
      gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4fv(u('body[0]'), pool); gl.uniform1i(u('count'), n); gl.uniform1f(u('H'), h / s.dpr); gl.uniform1f(u('dpr'), s.dpr); gl.uniform1f(u('time'), T.reduce ? 2 : T.t);
      gl.uniform1f(u('k'), o.k); gl.uniform1f(u('top'), o.top === undefined ? -999 : o.top); gl.uniform1f(u('ring'), o.ring || 0); gl.uniform1f(u('bevel'), o.bevel); gl.uniform1f(u('wob'), o.wob || 0); gl.uniform1f(u('swell'), o.swell || .031); gl.uniform1f(u('room'), o.room || 0);
      var b = o.box || [0, 0, 0, 0]; gl.uniform4f(u('box'), b[0], b[1], b[2], b[3]); gl.uniform1f(u('boxR'), o.boxR || 0); gl.uniform1f(u('lift'), o.lift || 0); gl.uniform3fv(u('air'), s.air); gl.uniform3fv(u('dusk'), M.dusk(s.air)); gl.uniform3fv(u('lead'), LEAD);
      gl.drawArrays(gl.TRIANGLES, 0, 3); pen.clearRect(0, 0, w, Math.max(h, was)); pen.drawImage(glass, 0, glass.height - h, w, h, 0, 0, w, h); was = h;
    }, 90);
    return s;
  }
  glass.addEventListener('webglcontextlost', function () { lost = true; spots.forEach(function (s) { s.c.style.display = 'none'; }); document.documentElement.classList.remove('mercurial'); });
  glass.addEventListener('webglcontextrestored', function () { lost = false; spots.forEach(function (s) { s.c.style.display = ''; }); document.documentElement.classList.add('mercurial'); T.remeasure(); });
  document.documentElement.classList.add('mercurial');

  /* the pointer is metal too (alive.js): tell it what is near, so that it can reach for it */
  if (window.Alive) Alive.metal(function (add) {
    spots.forEach(function (s) {
      var i, j, x = T.px - s.x, y = T.py + T.y - s.y, b = s.box; if (!s.W || x < -140 || y < -140 || x > s.W + 140 || y > s.H + 140) return;
      for (i = 0; i < s.n; i++) { j = i * 4; add(s.x + s.held[j], s.y + s.held[j + 1] - T.y, Math.abs(s.held[j + 2]), s.held[j + 2] < 0); }
      if (b) {                                                                     // of a ring, the nearest place on it
        var w = b[2] - 3, h = b[3] - 3, dx = T.clamp(x - b[0], -w, w), dy = T.clamp(y - b[1], -h, h), side = w - Math.abs(dx) < h - Math.abs(dy); if (Math.abs(dx) < w && Math.abs(dy) < h) { if (side) dx = dx < 0 ? -w : w; else dy = dy < 0 ? -h : h; }
        add(s.x + b[0] + dx, s.y + b[1] + dy - T.y, 3.4);
      }
    });
  });

  /* ---------- the choice: a ring of metal that lets go, stretches across and closes round the new one; the dot rolls after it ---------- */
  function choice(host) {
    var a = at0(), b = at0(), dot = at0(), to = [0, 0, 0], M = 14, fresh = true, since = 0, mid = 0, tall = 0, ind = null, hole = null;
    var s = spot(host, 'choice', 2, function (s, dt) {
      var right = to[0] > a.x;                                             // the leading side runs ahead, the other is drawn after it
      if (T.reduce) { a.x = to[0]; b.x = to[1]; dot.x = to[2]; }
      else { pull(a, to[0], right ? 90 : 230, right ? 15 : 22, dt); pull(b, to[1], right ? 230 : 90, right ? 22 : 15, dt); pull(dot, to[2], 120, 13, dt); }
      var fast = Math.min(1, (Math.abs(a.v) + Math.abs(b.v)) / 2400), h = tall / 2 * (1 - .22 * fast), roll = Math.min(1, Math.abs(dot.v) / 900);
      if (ind) { ind.style.transform = 'translateX(' + (a.x - 4) + 'px)'; ind.style.width = Math.max(0, b.x - a.x) + 'px'; }
      if (hole) { put(M + dot.x, mid, -(5 - 1.2 * roll)); put(M + dot.x - T.clamp(dot.v * .016, -14, 14), mid, -4 * roll); }
      s.still = fast < .002 && Math.abs(a.x - to[0]) + Math.abs(b.x - to[1]) + Math.abs(dot.x - to[2]) < .2 && T.t - since > 1.5;
      return { tall: 1, k: 2.6, bevel: 2.8, ring: 2.8, lift: 4, box: [M + (a.x + b.x) / 2, mid, Math.max(6, (b.x - a.x) / 2) + 1, h + 1], boxR: Math.min(h, 9 + 14 * fast) };
    });
    s.sized = function () {
      var t = host.querySelector('[aria-selected=true]'); if (!t || !t.offsetWidth) return;
      ind = host.querySelector('.ind'); hole = t.querySelector('.hole'); mid = t.offsetTop + M + t.offsetHeight / 2; tall = t.offsetHeight;
      to = [t.offsetLeft, t.offsetLeft + t.offsetWidth, hole ? t.offsetLeft + hole.offsetLeft + 4 : 0];
      if (fresh) { a.x = to[0]; b.x = to[1]; dot.x = to[2]; fresh = false; }
    };
    s.go = function () { s.still = false; since = T.t; T.remeasure(); };
    return s;
  }
  var rings = [choice($('topTabs')), choice($('planTabs'))];
  new MutationObserver(function (list) { if (list.some(function (m) { return m.type === 'attributes' || !m.addedNodes[0] || !/mercury/.test(m.addedNodes[0].className); })) rings.forEach(function (s) { s.go(); }); })
    .observe($('topTabs').parentNode, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected'] });

  /* ---------- the switch: a bead that runs across and pulls itself together ---------- */
  var sw = $('sw'), head = at0(), rest = at0(), set = false, bead = spot(sw, 'bead', 2, function (s, dt) {
    var to = s.W / 2 + (sw.getAttribute('aria-checked') === 'true' ? 14 : -14), mid = s.H / 2; if (!set || T.reduce) { head.x = rest.x = to; set = true; }
    pull(head, to, 260, 20, dt); pull(rest, to, 80, 12, dt);
    var gap = Math.min(1, Math.abs(head.x - rest.x) / 26); put(head.x, mid, 9.5 - 1.5 * gap); put(rest.x, mid, 9.5 - 3.5 * gap);
    s.still = Math.abs(rest.v) + Math.abs(rest.x - to) < .05 && T.t - bead.since > 1.5;
    return { tall: 1, k: 4, bevel: 12, lift: 3 };
  });
  bead.since = 0; sw.addEventListener('click', function () { bead.since = T.t; T.remeasure(); });

  /* ---------- the full stop in the name: one molten drop that reaches for the pointer ---------- */
  var stop = document.querySelector('.mark b'), sx = at0(), sy = at0();
  spot(stop, 'stop', 2, function (s, dt) {
    var r = s.W * .125, cx = s.W / 2, cy = s.H - s.W * .167 - r * 1.12, dx = T.px - s.x - cx, dy = T.py + T.y - s.y - cy, far = Math.hypot(dx, dy) || 1, reach = T.pointer ? r * 1.3 * Math.exp(-Math.pow(far / (s.W * 2.2), 2)) : 0;
    pull(sx, dx / far * reach, 120, 9, dt); pull(sy, dy / far * reach, 120, 9, dt);
    put(cx, cy, -r); put(cx + sx.x, cy + sy.x, -r * .62);
    return { tall: 1, k: r * .22, bevel: r, lift: r * .4 };
  });
  stop.parentNode.addEventListener('transitionend', T.remeasure);

  /* ---------- the edge: metal drips from the name into the band, reaches for the pointer, and swallows what you launch ---------- */
  var falls = [], drips = [], next = 2, small = T.W < 761, AT = small ? [.1, .36, .62, .88] : [.05, .17, .31, .46, .6, .76, .93];
  AT.forEach(function (x, i) { drips.push({ at: x, x: 0, s: at0(), base: [46, 78, 30, 62, 24, 84, 40][i] * (small ? .55 : 1), r: [15, 20, 12, 17, 11, 21, 14][i] * (small ? .72 : 1), swell: 0 }); });
  var field = document.querySelector('.field'), turning = 0;
  spot(field, 'edge', small ? 1.5 : 1.25, function (s, dt) {
    var mx = T.px - s.x, my = T.py + T.y - s.y, here = T.pointer && my > -40 && my < s.H * .62, i, d, f;
    if (turning > 0) { turning -= dt; s.air = around(field); }                // the band changes colour, so what it lights up in the metal does too
    for (i = falls.length; i--;) {
      f = falls[i]; f.v += 1500 * dt; f.y += f.v * dt; f.x += f.h * dt;
      if (f.y > s.H + 60 || (f.up && f.y < 12)) { if (f.y < 12) { drips.forEach(function (d) { d.s.v += 420 * Math.exp(-Math.abs(d.x - f.x) / 160); }); if (window.Sound) Sound.tick(); } falls.splice(i, 1); }
      else put(f.x, f.y, f.r, Math.min(60, Math.abs(f.v) * .02) * (f.v > 0 ? 1 : 0));
    }
    next -= dt; if (next < 0 && !T.reduce) { next = 1.6 + Math.random() * 2.4; d = drips[Math.random() * drips.length | 0]; d.swell = 1; }
    drips.forEach(function (d, i) {
      var home = d.at * s.W, near = here ? Math.exp(-Math.pow((mx - home) / (s.W * .09), 2)) : 0, want = d.base * (1 + .16 * Math.sin(T.t * .8 + i * 2)) + near * Math.max(0, Math.min(my - 30, s.H * .4) - d.base) + d.swell * 46;
      if (T.reduce) d.s.x = d.base; else pull(d.s, want, 62, 7.5, dt); d.x = T.damp(d.x || home, home + near * (mx - home) * .8, 7);
      if (d.swell && d.s.x > d.base + 34) { d.swell = 0; falls.push({ x: d.x, y: d.s.x, v: 60, h: 0, r: d.r * .72 }); d.s.v = -260; if (window.Sound) Sound.tick(); }
      put(d.x, Math.max(6, d.s.x), d.r * (1 + .25 * near), Math.max(6, d.s.x));
    });
    return { k: small ? 7 : 10, bevel: small ? 12 : 18, top: small ? 11 : 19, wob: .6, lift: small ? 9 : 14, room: small ? 60 : 90 };
  });
  $('send').addEventListener('click', function () { turning = 1.2; });
  window.addEventListener('blast', function () {
    var b = $('pit').getBoundingClientRect(), W = b.width, H = field.offsetHeight;
    for (var i = 0; i < 11; i++) falls.push({ up: true, x: W * (.06 + .088 * i), y: H - 20 - (i * 37 % 60), v: -Math.sqrt(3000 * H) * (.98 + (i * 7 % 5) * .035), h: ((i * 5) % 7 - 3) * 26, r: (small ? 7 : 11) + (i * 3) % 9 });
  });
})();
