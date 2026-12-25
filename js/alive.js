/* Alive: one sheet of liquid metal floating over the page, only as big as what it has to show. The pointer lives in it, and so does
   the assistant's swarm (swarm.js), so when the two meet they melt together. The creature eats the arrow, points with its tip at the
   exact spot the arrow would, takes the shape of what it finds, reaches for other metal, and has moods of its own. */
(function () {
  var T = window.Tick, M = window.METAL, root = document.documentElement, still = T.reduce, page = T.touch || still;   // page: the sheet scrolls with the page, since there is no pointer to keep up with
  var cv = document.createElement('canvas'), gl = /[?&]gl=0/.test(location.search) ? null : cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return;
  var MAX = 96, NEAR = 40, TILE = 88;
  /* Every body is a tapered limb, or a ball when both ends meet. mat: two radii, how readily it melts, and how high it floats;
     below zero it is metal that belongs to the page, there to be melted into but not painted. */
  var u = M.program(gl, `precision highp float;
    uniform vec4 seg[${NEAR}], mat[${NEAR}], box, hoop; uniform vec2 org; uniform vec3 air, lead, dusk; uniform float H, dpr, time, wob, tint; uniform int count;
    ${M.GL}
    void main() {
      vec2 p = org + vec2(gl_FragCoord.x, H - gl_FragCoord.y) / dpr, g = vec2(0.);
      vec2 q = p + wob * vec2(sin(p.y * .13 + time * 3.1) + .5 * sin(p.y * .21 - time * 4.3), sin(p.x * .14 - time * 2.7) + .5 * sin(p.x * .23 + time * 3.9)), dome = vec2(0.);
      float sum = 0., sk = 0., own = 0., hot = 0., clear = 1., a = 0.; vec3 c = vec3(0.);
      for (int i = 0; i < ${NEAR}; i++) {
        if (i >= count) break;
        vec4 s = seg[i], m = mat[i]; vec2 e = s.zw - s.xy, v = q - s.xy; float L = dot(e, e) + 1e-4, h = clamp(dot(v, e) / L, 0., 1.), r = mix(m.x, m.y, h), mine = step(0., m.w);
        v -= e * h; float l = sqrt(dot(v, v) + .03 * r * r + 1e-6), w = exp(-clamp((l - r) / m.z, -30., 30.));
        sum += w; g += w * v / l; dome += w * v; sk += w * m.z; own += w * mine; hot += w * (m.w < -1.5 ? 1. : mine * tint);
        if (mine > .5) { v = p - m.w * FALL - s.xy; h = clamp(dot(v, e) / L, 0., 1.); clear *= 1. - .52 / (1. + .012 * m.w) * soft(length(v - e * h) - mix(m.x, m.y, h), .9 + .25 * m.w); }
      }
      if (hoop.y > .2) {
        vec2 b = q - box.xy, z = abs(b) - box.zw + hoop.x, o = max(z, 0.); float l = length(o), w;
        vec2 v = l > .001 ? sign(b) * o / l : z.x > z.y ? vec2(sign(b.x), 0.) : vec2(0., sign(b.y));
        l += min(max(z.x, z.y), 0.) - hoop.x; w = exp(-clamp((abs(l) - hoop.y) / hoop.z, -30., 30.));
        sum += w; g += w * v * sign(l); dome += w * v * l; sk += w * hoop.z; own += w; hot += w * tint;
        z = abs(p - hoop.w * FALL - box.xy) - box.zw + hoop.x; l = length(max(z, 0.)) + min(max(z.x, z.y), 0.) - hoop.x; clear *= 1. - .45 * soft(abs(l) - hoop.y, .9 + .25 * hoop.w);
      }
      if (sum > 1e-9) {
        float d = -sk / sum * log(sum); a = clamp(.5 - d * dpr, 0., 1.) * smoothstep(.12, .55, own / sum);
        /* how far from the middle, against how far it is to the edge: a true ball, however many bodies it is made of */
        dome /= sum; float v = length(dome), l = v / (v + max(-d, 0.) + 1e-4);
        if (a > 0.) { vec2 n = mix(dome / max(v, 1e-4), g / max(length(g), 1e-5), smoothstep(.6, 1., l)); c = skin(n / max(length(n), 1e-4), l, p, air, lead, hot / sum, time); }
      }
      float dark = (1. - clear) * (1. - a); if (a + dark < .004) discard;
      gl_FragColor = vec4(c * a + dusk * dark, a + dark);
    }`);
  if (!u) return;
  cv.className = 'sheet'; if (page) cv.style.zIndex = 40;                       // no pointer here, so it stays under the bar and the buttons
  cv.setAttribute('aria-hidden', 'true'); cv.style.position = page ? 'absolute' : 'fixed'; document.body.append(cv);

  /* ---------- the sheet ---------- */
  var seg = new Float32Array(MAX * 4), mat = new Float32Array(MAX * 4), n = 0, see = new Float32Array(MAX * 4), far = new Float32Array(MAX * 4), ts = new Float32Array(NEAR * 4), tm = new Float32Array(NEAR * 4), sv = [], mv = [], i;
  for (i = 0; i <= NEAR; i++) { sv.push(ts.subarray(0, i * 4)); mv.push(tm.subarray(0, i * 4)); }
  var S = { x: 0, y: 0, w: 0, h: 0, on: false, loose: 0 }, LEAD = M.hex(getComputedStyle(root).getPropertyValue('--lead')), air = [.1, .14, .6], lost = false, dpr = 1;
  var ring = { on: false, x: 0, y: 0, w: 0, h: 0, r: 0, t: 0, k: 2.4, lift: 4 }, wob = .25, tint = 0;
  /* a limb in viewport px (page px when the sheet scrolls with the page) */
  function limb(ax, ay, bx, by, ra, rb, k, lift) { if (n >= MAX || (ra < .3 && rb < .3)) return; var i = n++ * 4; seg[i] = ax; seg[i + 1] = ay; seg[i + 2] = bx; seg[i + 3] = by; mat[i] = ra; mat[i + 1] = rb; mat[i + 2] = k; mat[i + 3] = lift; }
  function ball(x, y, r, k, lift) { limb(x, y, x, y, r, r, k, lift); }
  function sheet(a, b, c, d) {                                              // makes room for a..c by b..d, in steps, so it is rarely resized
    var w = c - a, h = d - b, big = S.w > w * 2 + 192 || S.h > h * 2 + 192; S.loose = big ? S.loose + 1 : 0;
    if (w > S.w || h > S.h || S.loose > 90 || S.dpr !== dpr) {
      var most = page ? 1e4 : 1; S.w = Math.ceil(Math.min(Math.max(w + 40, w > S.w && S.w ? S.w * 1.6 : 0), Math.max(w, T.W * most + 40)) / 96) * 96; S.h = Math.ceil(Math.min(Math.max(h + 40, h > S.h && S.h ? S.h * 1.6 : 0), Math.max(h, T.H * most + 40)) / 96) * 96; S.loose = 0; S.dpr = dpr; S.x = 1e6;
      cv.width = Math.round(S.w * dpr); cv.height = Math.round(S.h * dpr); cv.style.width = S.w + 'px'; cv.style.height = S.h + 'px';
    }
    if (a < S.x || b < S.y || c > S.x + S.w || d > S.y + S.h) {
      var one = window.devicePixelRatio || 1; S.x = Math.round((a - (S.w - w) / 2) * one) / one; S.y = Math.round((b - (S.h - h) / 2) * one) / one;
      if (page) { S.x = Math.max(0, Math.min(S.x, T.W - S.w)); S.y = Math.max(0, S.y); }
      cv.style.transform = 'translate3d(' + S.x + 'px,' + S.y + 'px,0)';
    }
  }
  function paint() {
    if (lost) return;
    var i, j, m, r, k, z, s, a = 1e6, b = 1e6, c = -1e6, d = -1e6, top = page ? T.y - 160 : 0, x, y, x0, x1, y0, y1, any, inner;
    for (i = 0; i < n; i++) {
      j = i * 4; z = mat[j + 3]; k = Math.max(mat[j], mat[j + 1]); r = k + 2.2 * mat[j + 2] + 2; s = z < 0 ? -1e6 : k + 4.4 * (.9 + .25 * z);
      x0 = Math.min(seg[j], seg[j + 2]); x1 = Math.max(seg[j], seg[j + 2]); y0 = Math.min(seg[j + 1], seg[j + 3]); y1 = Math.max(seg[j + 1], seg[j + 3]);
      if (z < 0) { see[j] = see[j + 1] = 1e6; see[j + 2] = see[j + 3] = -1e6; }                              // what of it can be seen, its shadow included
      else { see[j] = Math.min(x0 - r, x0 + .55 * z - s); see[j + 1] = Math.min(y0 - r, y0 + .83 * z - s); see[j + 2] = Math.max(x1 + r, x1 + .55 * z + s); see[j + 3] = Math.max(y1 + r, y1 + .83 * z + s); }
      r = k + 4.8 * mat[j + 2] + 2; far[j] = Math.min(x0 - r, see[j]); far[j + 1] = Math.min(y0 - r, see[j + 1]); far[j + 2] = Math.max(x1 + r, see[j + 2]); far[j + 3] = Math.max(y1 + r, see[j + 3]);      // and how far it still bends its neighbours
      a = Math.min(a, see[j]); b = Math.min(b, see[j + 1]); c = Math.max(c, see[j + 2]); d = Math.max(d, see[j + 3]);
    }
    if (ring.t > .2) { a = Math.min(a, ring.x - ring.w - 16); b = Math.min(b, ring.y - ring.h - 16); c = Math.max(c, ring.x + ring.w + 18); d = Math.max(d, ring.y + ring.h + 20); }
    a = Math.max(a, 0); b = Math.max(b, top); c = Math.min(c, T.W); d = Math.min(d, page ? T.y + T.H + 160 : T.H);
    if (c <= a || d <= b) { if (S.on) { S.on = false; cv.style.visibility = 'hidden'; } return; }
    var one = window.devicePixelRatio || 1; dpr = Math.min(2.25, one < 1.6 ? one * 1.5 : one);   // small things deserve a finer grid than the screen's own
    sheet(a, b, c, d); if (!S.on) { S.on = true; cv.style.visibility = 'visible'; }
    gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
    var dusk = M.dusk(air); gl.uniform2f(u('org'), S.x, S.y); gl.uniform1f(u('H'), cv.height); gl.uniform1f(u('dpr'), dpr); gl.uniform1f(u('time'), still ? 2 : T.t); gl.uniform1f(u('wob'), wob); gl.uniform1f(u('tint'), tint);
    gl.uniform3fv(u('air'), air); gl.uniform3fv(u('dusk'), dusk); gl.uniform3fv(u('lead'), LEAD); gl.uniform4f(u('box'), ring.x, ring.y, ring.w, ring.h);
    /* only the squares that hold metal are painted, each with only the bodies that reach into it */
    for (y = b; y < d; y += TILE) for (x = a; x < c; x += TILE) {
      x0 = x; y0 = y; x1 = Math.min(x + TILE, c); y1 = Math.min(y + TILE, d); m = 0; any = false;
      for (i = 0; i < n && m < NEAR; i++) {
        j = i * 4; if (far[j] > x1 || far[j + 2] < x0 || far[j + 1] > y1 || far[j + 3] < y0) continue;
        ts[m * 4] = seg[j]; ts[m * 4 + 1] = seg[j + 1]; ts[m * 4 + 2] = seg[j + 2]; ts[m * 4 + 3] = seg[j + 3]; tm[m * 4] = mat[j]; tm[m * 4 + 1] = mat[j + 1]; tm[m * 4 + 2] = mat[j + 2]; tm[m * 4 + 3] = mat[j + 3]; m++; if (see[j] < x1 && see[j + 2] > x0 && see[j + 1] < y1 && see[j + 3] > y0) any = true;
      }
      inner = ring.t > .2 && x1 > ring.x - ring.w - 18 && x0 < ring.x + ring.w + 20 && y1 > ring.y - ring.h - 18 && y0 < ring.y + ring.h + 22 && !(x0 > ring.x - ring.w + 22 && x1 < ring.x + ring.w - 16 && y0 > ring.y - ring.h + 22 && y1 < ring.y + ring.h - 16);
      if (!any && !inner) continue;
      if (m) { gl.uniform4fv(u('seg[0]'), sv[m]); gl.uniform4fv(u('mat[0]'), mv[m]); } gl.uniform1i(u('count'), m);
      gl.uniform4f(u('hoop'), ring.r, inner ? ring.t : 0, ring.k, ring.lift);
      i = Math.round((x0 - S.x) * dpr); j = Math.round((y0 - S.y) * dpr); r = Math.round((x1 - S.x) * dpr); k = Math.round((y1 - S.y) * dpr);
      gl.scissor(i, cv.height - k, r - i, k - j); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  /* ---------- where it is, and the metal around it ---------- */
  var places = [], metals = [], guests = [];
  T.measure(function () { places = [].map.call(document.querySelectorAll('[data-sec]'), function (s) { var b = T.box(s); return { a: b.y, b: b.y + b.h, c: M.around(s) }; }); });
  function surround(y, dt) {
    var c = null, k = 1 - Math.exp(-7 * dt); places.forEach(function (p) { if (y >= p.a && y < p.b) c = p.c; }); if (A.site && root.classList.contains('in-reel')) c = A.site; if (!c) return;
    for (var i = 0; i < 3; i++) air[i] += (c[i] - air[i]) * k;
  }
  function guest(x, y, r, hot) { guests.push({ x: x, y: y, r: r, hot: !!hot }); }

  /* the place s px along a rounded frame: middle, half its size, corner */
  function rim(x, y, w, h, r, s) {
    r = Math.min(r, w, h); var a = 2 * (w - r), b = 2 * (h - r), q = 1.5708 * r, all = 2 * (a + b) + 4 * q, i, c, t;
    s = (s % all + all) % all;
    var legs = [[a, -w + r, -h, 1, 0], [q, w - r, -h + r, -1.5708], [b, w, -h + r, 0, 1], [q, w - r, h - r, 0], [a, w - r, h, -1, 0], [q, -w + r, h - r, 1.5708], [b, -w, h - r, 0, -1], [q, -w + r, -h + r, 3.1416]];
    for (i = 0; i < 8; i++) { c = legs[i]; if (s <= c[0] || i === 7) break; s -= c[0]; }
    if (c.length === 5) return [x + c[1] + c[3] * s, y + c[2] + c[4] * s];
    t = c[3] + s / Math.max(r, .01); return [x + c[1] + Math.cos(t) * r, y + c[2] + Math.sin(t) * r];
  }
  rim.round = function (w, h, r) { r = Math.min(r, w, h); return 4 * (w - r) + 4 * (h - r) + 6.2832 * r; };

  var A = window.Alive = {
    limb: limb, ball: ball, rim: rim, page: page, site: null, me: { x: -999, y: -999, on: false, press: 0 },
    /* fn(add) reports metal near the pointer: add(x, y, radius, molten), in viewport px */
    metal: function (fn) { metals.push(fn); },
    colour: function (c) { for (var i = 0; i < 3; i++) air[i] = c[i]; },
    jolt: function (v) { jelly = Math.max(jelly, v); }
  };
  var jelly = 0;
  root.classList.add('alive');
  var had = [];
  cv.addEventListener('webglcontextlost', function () { lost = true; cv.style.display = 'none'; had = ['alive', 'fluid', 'swarming'].filter(function (c) { return root.classList.contains(c); }); had.forEach(function (c) { root.classList.remove(c); }); A.me.on = false; });
  cv.addEventListener('webglcontextrestored', function () { lost = false; cv.style.display = ''; had.forEach(function (c) { root.classList.add(c); }); T.remeasure(); });
  T.add(function () { if (still && !n) return; paint(); n = 0; }, 95);
  if (page) return;                                                          // no mouse, or no wish for movement: the arrow and the finger stay as they are

  /* ---------- shapes: six limbs each, measured from the pointer. The tip that points is always at 0, 0 ---------- */
  function rest(x, y, r, list) { while (list.length < 6) list.push([x, y, x, y, r, r]); return list; }
  var SHAPE = {
    drop: rest(9.5, 14.5, 4, [[0, 0, 9.5, 14.5, 1.9, 9.6], [9.5, 14.5, 12, 20, 7.6, 4.4]]),
    ball: rest(0, 0, 0, [[0, 0, 0, 0, 6.3, 6.3]]),
    beam: [[0, -11, 0, 11, 1.8, 1.8], [-4.6, -13.6, 0, -11.4, 1.3, 1.9], [4.6, -13.6, 0, -11.4, 1.3, 1.9], [-4.6, 13.6, 0, 11.4, 1.3, 1.9], [4.6, 13.6, 0, 11.4, 1.3, 1.9], [0, 0, 0, 0, 1.9, 1.9]],
    tip: rest(-3, 3, 2.6, [[-1, 1, -20, 20, 3, 3.4], [-1, 1, -15, 1, 3, 2.7], [-1, 1, -1, 15, 3, 2.7]]),
    heart: rest(0, 0, 0, [[-4, -3.4, 0, 6, 4.3, 1.1], [4, -3.4, 0, 6, 4.3, 1.1]]),
    hand: [[-4, 9, 6, 9, 7, 6.6], [-7, 5, -11, -7, 3.2, 2.5], [-1.6, 3, -3, -12, 3.2, 2.6], [4.4, 3, 5.6, -11.6, 3.2, 2.6], [9, 5, 13, -6, 3.1, 2.4], [-7, 11, -16, 4, 3.4, 2.6]],
    fist: [[-4, 6, 6, 6, 8, 7.6], [-6, 2, -7, -2.4, 3.6, 3.4], [-1.6, 0, -1.8, -4, 3.6, 3.5], [3.6, 0, 3.8, -4, 3.6, 3.5], [8, 2, 8.8, -2, 3.5, 3.2], [-6, 7, -10, 3, 3.6, 3]],
    puddle: rest(0, 5, 4, [[-15, 6, 15, 6, 2.6, 2.6], [-9, 4.6, 7, 5, 4.2, 4.6], [0, 0, 1, 4, 1.8, 3]]),
    tall: rest(3, 14, 4, [[0, 0, 2, 26, 2.1, 6], [2, 10, 3, 18, 5, 6]]),
    flat: rest(6, 7, 4, [[0, 0, 7, 7, 2.1, 7], [-7, 8, 19, 8, 5, 5]]),
    star: [0, 1, 2, 3, 4, 5].map(function (i) { var a = i * 1.0472 + .3; return [0, 0, Math.cos(a) * 19, Math.sin(a) * 19, 6.5, 1.1]; }),
    open: [[5, -14, 5, -14, 10, 10], [1, -14, -15, -2, 7, 5.4], [-15, -2, -11, 20, 5.4, 3.2], [9, -14, 25, -2, 7, 5.4], [25, -2, 21, 20, 5.4, 3.2], [5, -14, 5, -14, 7, 7]],
    shut: [[5, -4, 5, -4, 11, 11], [2, -5, -10, 6, 8, 7], [-10, 6, 3, 22, 7, 5.4], [8, -5, 20, 6, 8, 7], [20, 6, 7, 22, 7, 5.4], [5, 4, 5, 4, 9, 9]],
    gulp: rest(5, 9, 8, [[5, 9, 5, 9, 16.5, 16.5]])
  };
  var limbs = [], shape = 'drop', kind = 'drop', hug = null, over = null, i2, k2;
  for (i2 = 0; i2 < 6; i2++) { limbs.push([]); for (k2 = 0; k2 < 6; k2++) limbs[i2].push({ x: SHAPE.drop[i2][k2], v: 0 }); }
  function P2(x, y) { return { x: { x: x || 0, v: 0 }, y: { x: y || 0, v: 0 } }; }
  function follow(o, x, y, k, c, dt) { M.pull(o.x, x, k, c, dt); M.pull(o.y, y, k, c, dt); }

  /* ---------- state ---------- */
  var x = -99, y = -99, lx = 0, ly = 0, vx = 0, vy = 0, belly = P2(), tail = P2(), D = { x: 0, y: 0 }, E = { x: 0, y: 0 }, life = 0, wind = 0, down = false, press = 0, resting = 0, asleep = false, startled = 0, lift = 9;
  var edge = [0, 0, 0, 0].map(function () { return { x: 0, v: 0 }; }), hoop = { x: 0, v: 0 }, buds = [{ x: 8, y: 12, r: 0 }, { x: 8, y: 12, r: 0 }], crumbs = [], stage = 'wait', clock = 0, fall = { x: 0, y: 0, v: 0, r: 0 };
  var brain = { act: '', t: 0, len: 1, next: 1.1, dx: 1, dy: 0 }, bond = { on: false, x: 0, y: 0, r: 0, reach: 0, dx: 0, dy: 0, gap: 0, hot: false }, turns = [], side = 0;
  function sing(f) { if (window.Sound && Sound.on) f(Sound); }

  /* ---------- the arrow it eats ---------- */
  var bait = document.createElement('div'); bait.className = 'bait'; bait.setAttribute('aria-hidden', 'true');
  bait.innerHTML = '<svg width="14" height="21" viewBox="0 0 14 21"><path d="M1 1v15.6l3.6-3.4 2.5 5.7 2.4-1-2.5-5.6h5z" fill="#fff" stroke="#000" stroke-width="1.1" stroke-linejoin="round"/></svg>'; document.body.append(bait);

  /* ---------- what is under it ---------- */
  function meet(el) {
    var t = el && el.closest ? el.closest('input,.pit span,a,button,.nest') : null; if (t === over) return; over = t; hug = null; kind = 'drop'; if (!t) return;
    if (t.matches('input')) kind = 'beam';
    else if (t.matches('.pit span')) kind = 'hand';
    else if (t.matches('.nest,.sw,[aria-selected=true]')) kind = 'drop';                 // here it meets other metal and bonds with it instead
    else if (t.matches('.idx a')) kind = 'tip';
    else {
      var b = t.getBoundingClientRect(); kind = t.matches('.dock') ? 'tip' : /^(mailto|tel)/.test(t.getAttribute('href') || '') || t.id === 'copy' ? 'heart' : 'ball';
      if (b.width < 660 && b.height < 130) {
        var c = getComputedStyle(t), text = !t.matches('.btn,.chip,.dock,.sound,.seg button,.askform button'); hug = { el: t, x: text ? 11 : 6, y: text ? 6 : 6, r: text ? 999 : (parseFloat(c.borderTopLeftRadius) || 0) + 6 };
        if (ring.t < .3) { edge[0].x = edge[1].x = x; edge[2].x = edge[3].x = y; edge.forEach(function (e) { e.v = 0; }); }
      } else if (kind === 'ball') kind = 'drop';
    }
  }
  window.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') meet(e.target); }, { passive: true });
  document.addEventListener('pointerover', function (e) { if (e.pointerType !== 'touch') meet(e.target); }, { passive: true });
  window.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') return; down = true; jelly = 1; resting = 0; if (stage === 'live') splash(4, 300); }, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (k) { window.addEventListener(k, function () { if (down) { down = false; jelly = Math.max(jelly, .7); } }, { passive: true }); });
  document.addEventListener('input', function (e) { if (e.target === over || document.activeElement === e.target) { jelly = Math.max(jelly, .5); belly.y.v -= 160; } });

  function heart() { return [x + SHAPE.drop[0][2] + D.x, y + SHAPE.drop[0][3] + D.y]; }                    // the middle of its body
  function crumb(a, b, va, vb, r) { if (crumbs.length < 9) crumbs.push({ x: a, y: b, vx: va, vy: vb, r: r, age: 0, way: null }); }
  function splash(many, speed) { var h = shape === 'drop' ? heart() : [x, y], a = Math.random() * 6; for (var i = 0; i < many; i++) { a += 6.283 / many + (Math.random() - .5) * .7; crumb(h[0], h[1], Math.cos(a) * speed * (.7 + Math.random() * .5), Math.sin(a) * speed * (.7 + Math.random() * .5), 2 + Math.random() * 1.7); } }

  /* ---------- a mind of its own ---------- */
  function think(dt) {
    if (resting === 0) { brain.act = ''; brain.next = .9 + Math.random(); return; }
    if (brain.act) { brain.t += dt; if (brain.t > brain.len) { brain.act = ''; brain.next = resting + .5 + Math.random() * 1.7; } return; }
    if (resting < brain.next || bond.on || kind !== 'drop' || asleep) return;
    var pick = Math.random(), h = heart(), best = 230, a = Math.random() * 6.283; brain.t = 0; brain.dx = Math.cos(a); brain.dy = Math.sin(a);
    document.querySelectorAll('a,button,input').forEach(function (el) {                                    // is there something near worth pointing out?
      var b = el.getBoundingClientRect(), dx, dy, d; if (!b.width || b.bottom < 0 || b.top > T.H) return;
      dx = T.clamp(h[0], b.left, b.right) - h[0]; dy = T.clamp(h[1], b.top, b.bottom) - h[1]; d = Math.hypot(dx, dy); if (d < best && d > 8) { best = d; brain.dx = dx / d; brain.dy = dy / d; }
    });
    if (pick < .4) { brain.act = 'look'; brain.len = 1.5; }
    else if (pick < .75) {                                                                                   // a piece of it goes for a walk and comes home
      brain.act = 'walk'; brain.len = 2.6; crumb(h[0], h[1], brain.dx * 90, brain.dy * 90, 4); var c = crumbs[crumbs.length - 1], w = Math.atan2(brain.dy, brain.dx);
      if (c) c.way = [0, 1, 2].map(function (i) { var g = w + [0, .9, 2.2][i] * (pick < .57 ? 1 : -1), l = [44, 58, 40][i]; return [Math.cos(g) * l, Math.sin(g) * l]; });
    } else if (pick < .9) { brain.act = 'stretch'; brain.len = .95; }
    else { brain.act = 'juggle'; brain.len = 1.5; }
  }

  /* ---------- metal calls to metal ---------- */
  function attract(dt) {
    guests.length = 0; metals.forEach(function (fn) { fn(guest); });
    var h = heart(), best = null, gap = 1e6, i, g, d; if (kind !== 'drop' && kind !== 'hand' || stage !== 'live' || life < .5) guests.length = 0;
    for (i = 0; i < guests.length; i++) { g = guests[i]; d = Math.hypot(g.x - h[0], g.y - h[1]) - g.r - (bond.on && Math.hypot(g.x - bond.x, g.y - bond.y) < 40 ? 22 : 0); if (d < gap) { gap = d; best = g; } }
    if (best) { d = Math.hypot(best.x - h[0], best.y - h[1]) || 1; bond.dx = (best.x - h[0]) / d; bond.dy = (best.y - h[1]) / d; bond.x = best.x; bond.y = best.y; bond.r = best.r; bond.hot = best.hot; gap = d - best.r; bond.gap = gap; } else gap = 1e6;
    if (!bond.on && gap < 26) { bond.on = true; jelly = Math.max(jelly, .8); sing(function (s) { s.tick(); }); }
    else if (bond.on && gap > 118) {                                                                        // stretched too far: it snaps, and both sides spring back
      bond.on = false; jelly = 1; if (best) crumb(h[0] + bond.dx * 46, h[1] + bond.dy * 46, 0, 0, 2.6); belly.x.v -= bond.dx * 420; belly.y.v -= bond.dy * 420; sing(function (s) { s.note(9, .45); });
    }
    bond.reach = T.damp(bond.reach, best && !bond.on && gap < 112 ? 1 - gap / 112 : 0, 9);
    if (bond.on && bond.hot && gap < 6) tint = Math.min(.85, tint + dt * 1.6); else tint = T.damp(tint, 0, .9);        // it drinks a little of the colour it touches
  }

  /* ---------- the arrow goes down ---------- */
  function hunt(dt) {
    clock += dt;
    if (stage === 'wait') { if (!T.pointer || !root.classList.contains('loaded') || document.hidden) clock = 0; else if (clock > .7) { stage = 'hang'; clock = 0; fall.x = T.px; } return; }
    if (stage === 'hang') {                                                                                 // it gathers on the upper edge of the window, right above the arrow
      var k = T.smooth(clock / .55); fall.x = T.damp(fall.x, T.px + 5, 9); fall.r = 13.5 * k; fall.y = -14 + 40 * k * k; fall.v = 60;
      limb(fall.x, -24, fall.x, fall.y * .6, 15 * k, 5 * (1.2 - k), 8, 8); ball(fall.x, fall.y, fall.r, 8, 10); if (clock > .6) { stage = 'fall'; clock = 0; }
    } else if (stage === 'fall') {
      for (var s = Math.ceil(dt / .012), h = dt / s; s-- && stage === 'fall';) {
        fall.v += 4300 * h; fall.y += fall.v * h; fall.x += (T.px + 5 - fall.x) * (1 - Math.exp(-16 * h));
        if (fall.y > T.py - 22) { stage = 'bite'; clock = 0; root.classList.add('fluid'); bait.style.visibility = 'visible'; jelly = 1; SHAPE.open.forEach(function (l, i) { l.forEach(function (v, j) { limbs[i][j].x = j < 4 ? (j % 2 ? -14 : 5) : v; limbs[i][j].v = 0; }); }); belly.x.x = tail.x.x = T.px; belly.y.x = tail.y.x = T.py; life = 1; }
      }
      if (stage === 'fall') limb(fall.x, fall.y - Math.min(46, fall.v * .03), fall.x, fall.y, 3, 13, 6, 12);
    }
  }
  function swallow() {
    if (stage === 'bite') {
      shape = clock < .2 ? 'open' : 'shut'; bait.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + Math.min(0, -(clock - .14) * 120) + 'deg) scale(' + (1 - .45 * T.smooth((clock - .16) / .22)) + ')';
      if (clock > .4) { stage = 'gulp'; clock = 0; bait.remove(); jelly = 1.4; sing(function (s) { s.note(2, .8); s.tick(); }); }
    } else if (stage === 'gulp') { shape = 'gulp'; if (clock > .3) { stage = 'live'; resting = .01; splash(4, 330); jelly = 1.2; } }
  }

  /* ---------- one frame of its life ---------- */
  T.add(function (dt) {
    if (lost) return;
    if (T.tired) { if (stage !== 'off') { stage = 'off'; root.classList.remove('fluid'); bait.remove(); ring.t = 0; A.me.on = false; } return; }        // a computer that can't keep up gets its arrow back
    if (stage === 'off') return;
    if (stage === 'wait' || stage === 'hang' || stage === 'fall') { surround(T.py + T.y, dt); hunt(dt); if (stage !== 'bite') return; }
    if (stage !== 'live') clock += dt;
    x = T.px; y = T.py; var i, j, a, k, c, h, moved = Math.hypot(x - lx, y - ly), fast, free = kind === 'drop' && stage === 'live', here = T.pointer;
    vx = T.damp(vx, (x - lx) / dt, 16); vy = T.damp(vy, (y - ly) / dt, 16); lx = x; ly = y; fast = Math.hypot(vx, vy);
    if (moved > .5) { if (asleep) { asleep = false; startled = .16; jelly = 1.3; splash(3, 260); } resting = 0; } else resting += dt;
    life = T.damp(life, here ? 1 : 0, here ? 13 : 16); surround(y + T.y, dt); jelly = T.damp(jelly, 0, 3.1); wob = .15 + .85 * jelly; press = T.damp(press, down ? 1 : 0, 20); startled -= dt;
    if (window.Grown) life *= 1 - T.smooth(Grown.pull * 1.2);                                               // among the big letters it is one with them (metal.js takes over)

    /* shaken hard, it comes apart for a moment */
    k = vx > 420 ? 1 : vx < -420 ? -1 : 0; if (k && k !== side) { side = k; turns.push(T.t); while (turns[0] < T.t - .8) turns.shift(); if (turns.length > 5) { turns.length = 0; jelly = 1.6; splash(6, 460); } }

    /* the body hangs behind the tip and is drawn after it, faster than you see; scrolling blows through it */
    wind = T.damp(wind, T.clamp(-T.vy * .011, -18, 18), 7);
    follow(belly, x, y, 270, 23, dt); follow(tail, belly.x.x, belly.y.x, 190, 17, dt);
    D.x = belly.x.x - x; D.y = belly.y.x - y; k = Math.hypot(D.x, D.y); if (k > 44) { D.x *= 44 / k; D.y *= 44 / k; belly.x.x = x + D.x; belly.y.x = y + D.y; k = 44; }
    E.x = tail.x.x - belly.x.x; E.y = tail.y.x - belly.y.x; a = Math.hypot(E.x, E.y); if (a > 30) { E.x *= 30 / a; E.y *= 30 / a; tail.x.x = belly.x.x + E.x; tail.y.x = belly.y.x + E.y; }
    var thin = 1 / Math.sqrt(1 + k / 60);

    if (stage === 'live') {
      think(dt); attract(dt); asleep = resting > 9 && free && !bond.on;
      shape = startled > 0 ? 'star' : asleep ? 'puddle' : kind === 'hand' ? (down ? 'fist' : 'hand') : kind === 'drop' ? (brain.act === 'stretch' ? (brain.t < .55 ? 'tall' : 'flat') : 'drop') : kind;
    } else swallow();

    /* the shape it is in, and the way it goes from one to the next: every limb on its own springs */
    var to = SHAPE[shape], quick = stage === 'bite' ? 620 : 330, damp = stage === 'bite' ? 34 : 21, size = life * (1 - .16 * press), loose = shape === 'drop' || shape === 'flat' || shape === 'tall' || shape === 'gulp' ? 1 : .2, breath = Math.sin(T.t * (asleep ? 1.5 : 2.6));
    for (i = 0; i < 6; i++) for (j = 0; j < 6; j++) M.pull(limbs[i][j], to[i][j], quick, damp, dt);
    lift = T.damp(lift, (asleep ? 1.5 : shape === 'ball' || shape === 'beam' || shape === 'heart' ? 5 : 9) * (1 - .75 * press) + Math.min(9, fast * .006), 12);
    var beat = shape === 'heart' ? 1 + .13 * Math.pow(Math.max(0, Math.sin(T.t * 6.4)), 6) + .08 * Math.pow(Math.max(0, Math.sin(T.t * 6.4 - 1.1)), 6) : 1, pullx = loose * bond.dx * (bond.on ? 7 : 9 * bond.reach), pully = loose * bond.dy * (bond.on ? 7 : 9 * bond.reach);
    for (i = 0; i < 6; i++) {
      c = limbs[i]; k = loose === 1 && i === 0 ? 0 : loose; a = loose === 1 && i === 1 ? 1 : 0;                         // the first limb starts at the tip, the second ends in the tail
      limb(x + (c[0].x * beat + D.x * k) * size + pullx * (k ? 1 : 0), y + (c[1].x * beat + (D.y + wind) * k) * size + pully * (k ? 1 : 0), x + (c[2].x * beat + D.x * loose + E.x * a) * size + pullx, y + (c[3].x * beat + (D.y + wind * (1 + .6 * a)) * loose + E.y * a) * size + pully,
        Math.max(0, c[0 + 4].x * beat) * size * (k ? thin : 1), Math.max(0, c[5].x * beat + (loose === 1 ? .5 * breath : asleep ? .7 * breath : 0)) * size * (loose === 1 ? thin : 1), shape === 'beam' || shape === 'tip' || shape === 'heart' || shape === 'hand' ? 2 : 4.4, lift);
    }
    h = [x + (limbs[0][2].x + D.x) * size + pullx, y + (limbs[0][3].x + D.y + wind) * size + pully];

    /* the ring it throws round what you can press */
    a = null; if (hug && here && stage === 'live') { a = hug.el.getBoundingClientRect(); if (x < a.left - 3 || x > a.right + 3 || y < a.top - 3 || y > a.bottom + 3 || !a.width) { a = null; hug = over = null; kind = 'drop'; } }
    if (a) { k = 4 * press; to = [a.left - hug.x + k, a.right + hug.x - k, a.top - hug.y + k * .7, a.bottom + hug.y - k * .7]; } else to = [x, x, y, y];
    for (i = 0; i < 4; i++) M.pull(edge[i], to[i], a ? 300 : 420, a ? 21 : 34, dt); M.pull(hoop, a ? 1 : 0, a ? 260 : 420, a ? 20 : 36, dt);
    ring.t = Math.max(0, hoop.x) * (2 + 1.1 * press) * life; ring.x = (edge[0].x + edge[1].x) / 2; ring.y = (edge[2].x + edge[3].x) / 2; ring.w = Math.max(2, (edge[1].x - edge[0].x) / 2); ring.h = Math.max(2, (edge[3].x - edge[2].x) / 2);
    ring.r = Math.min(a ? hug.r : 999, ring.w, ring.h); ring.lift = 5 * (1 - .7 * press); if (ring.t < .25) ring.t = 0;

    /* two bumps that never sit still: they wander under its skin, and run round the ring when there is one */
    for (i = 0; i < 2; i++) {
      c = buds[i]; a = .99 + 1.7 * Math.sin(T.t * (i ? -.83 : 1.21) + i * 2); k = 4.5 + 4.5 * Math.sin(T.t * (.9 + .3 * i) + i * 2);      // always on the side away from the tip
      if (ring.t > 1) { j = rim(ring.x, ring.y, ring.w, ring.h, ring.r, (T.t * .13 + i * .5) * rim.round(ring.w, ring.h, ring.r)); c.x = T.damp(c.x, j[0] - x, 15); c.y = T.damp(c.y, j[1] - y, 15); c.r = T.damp(c.r, 3.3, 9); }
      else { c.x = T.damp(c.x, h[0] - x + Math.cos(a) * k * size, 22); c.y = T.damp(c.y, h[1] - y + Math.sin(a) * k * size, 22); c.r = T.damp(c.r, loose === 1 && stage === 'live' ? 4.3 : 0, 9); }
      ball(x + c.x, y + c.y, c.r * life * thin, ring.t > 1 ? 3.4 : 5.2, lift);
    }

    /* curious: it reaches out for whatever is near, wriggling */
    if (brain.act === 'look') { k = Math.sin(Math.PI * T.clamp(brain.t / brain.len)) * 27 * size; a = Math.sin(T.t * 11) * .22; limb(h[0], h[1], h[0] + (brain.dx * Math.cos(a) - brain.dy * Math.sin(a)) * k, h[1] + (brain.dy * Math.cos(a) + brain.dx * Math.sin(a)) * k, 5.4 * size, 2.3 * size, 4.4, lift); }
    if (brain.act === 'juggle') for (i = 0; i < 2; i++) { k = T.clamp(brain.t / brain.len) * 3 + i * .5; a = (k % 1) * Math.PI; if (k < 3) ball(h[0] - Math.cos(a) * 15 * (Math.floor(k) % 2 ? -1 : 1), h[1] - Math.sin(a) * 34, 3.4 * size, 3.4, lift + Math.sin(a) * 10); }

    /* the call of other metal: first a finger, then a neck that holds */
    if (bond.on) {
      k = Math.max(0, bond.gap); a = T.clamp(6 - k * .044, .9, 6); c = [bond.x - bond.dx * bond.r * .72, bond.y - bond.dy * bond.r * .72]; j = [(h[0] + c[0]) / 2 + Math.sin(T.t * 7) * jelly * 5 * -bond.dy, (h[1] + c[1]) / 2 + Math.min(9, k * .07) + Math.sin(T.t * 7) * jelly * 5 * bond.dx];
      limb(h[0], h[1], j[0], j[1], 7 * size, a * size, 5, lift); limb(j[0], j[1], c[0], c[1], a * size, Math.min(8, bond.r * .7) * size, 5, lift * .5);
    } else if (bond.reach > .04) { k = 10 + bond.reach * 34; limb(h[0], h[1], h[0] + bond.dx * k, h[1] + bond.dy * k, 6 * size, (2 + 1.4 * bond.reach) * size, 4.6, lift); }
    if (life > .3) guests.forEach(function (g) { if (Math.hypot(g.x - h[0], g.y - h[1]) - g.r < 130) limb(g.x, g.y, g.x, g.y, g.r, g.r, 5, g.hot ? -2 : -1); });

    /* drops it loses always find their way back */
    if (asleep && crumbs.length < 1 && Math.sin(T.t * 1.5) > .995) crumb(x + 7, y - 1, 8, -26, 1.7);
    for (i = crumbs.length; i--;) {
      c = crumbs[i]; c.age += dt; var steps = Math.ceil(dt / .012), e = dt / steps, gx = h[0], gy = h[1], stiff = 62, drag = 7.5;
      if (c.way && c.age < 2.1) { j = c.way[Math.min(2, Math.floor(c.age / .7))]; gx += j[0]; gy += j[1]; stiff = 90; drag = 12; } else if (c.age < .1) stiff = 0;
      if (asleep && !c.way) { stiff = 0; drag = 1.5; c.r -= dt * .9; }
      while (steps--) { c.vx += ((gx - c.x) * stiff - c.vx * drag) * e; c.vy += ((gy - c.y) * stiff - c.vy * drag) * e; c.x += c.vx * e; c.y += c.vy * e; }
      ball(c.x, c.y, c.r * life, 3.6, lift + 3);
      if (c.r < .4 || (c.age > (c.way ? 2.1 : .3) && Math.hypot(h[0] - c.x, h[1] - c.y) < 11) || c.age > 5) { crumbs.splice(i, 1); jelly = Math.max(jelly, .35); }
    }
    A.me.x = h[0]; A.me.y = h[1]; A.me.on = life > .3 && kind !== 'beam'; A.me.press = press;
  }, 13);
})();
