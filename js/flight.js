/* The pilot: where the craft is, what shape it has and what it does, at every scroll position. craft.js draws what is decided here.
   The journey through the sites is a pure function of one softened number, so it flies forwards, backwards and stops anywhere.
   Everything else hangs on heavy springs: slow to start, long to settle, and no jump when one part hands over to the next. */
(function () {
  var T = window.Tick, root = document.documentElement, still = T.reduce, clamp = T.clamp, mix = T.mix, smooth = T.smooth;
  var sin = Math.sin, exp = Math.exp, abs = Math.abs, min = Math.min, max = Math.max, pow = Math.pow;
  function $(id) { return document.getElementById(id); }
  function soft(v) { return v / (1 + abs(v)); }                                    // any speed in, -1 to 1 out
  function fire(name, detail) { window.dispatchEvent(new CustomEvent(name, { detail: detail })); }
  function sound(name) { return window.Sound && Sound.on && Sound[name]; }

  var hero = document.querySelector('.hero'), stage = $('stage'), words = $('heroText'), head = $('heroH'), canvas = $('craft'), contact = $('contact');
  var dock = $('dock'), dockName = $('dockName'), dockOpen = $('dockOpen'), orbits = $('orbits');
  var shots = [].map.call(document.querySelectorAll('.shot'), function (el) {
    var d = el.dataset;
    return { el: el, img: el.querySelector('img'), key: d.key, name: d.name, url: d.url, colour: d.colour, extra: 'extra' in d, alpha: -1, rgb: [1, 3, 5].map(function (i) { return parseInt(d.colour.substr(i, 2), 16) / 255; }) };
  });
  var N = shots.filter(function (w) { return !w.extra; }).length, PALE = [.933, .953, .925];

  /* the journey, in screens of scroll: board the craft, rest in a site, fall through the ring into the next one, ... , leave */
  var BOARD = 1.3, REST = .25, FALL = .75, STEP = REST + FALL, LAST = BOARD + REST + (N - 1) * STEP, END = LAST + 1, SHUT = LAST + .9, GATE = .28;
  hero.style.setProperty('--reel', END + 1);

  var KEYS = ['x', 'y', 'rad', 'hole', 'body', 'thick', 'tilt', 'yaw', 'rings', 'ripple', 'glow', 'fade'];
  var S = { W: 0, H: 0, time: 0, x: 0, y: 0, rad: 1, hole: 0, body: 1, thick: .2, tilt: 1.2, yaw: 0, spin: 0, rings: 0, ripple: 0, glow: 0, fade: 0, beam: 0, bx: 0, by: 0, bw: 1,
    a: -1, b: -1, open: 0, zoom: 1, inside: 0, lx: 0, ly: 0, lp: 0, scroll: 0, warp: 0, flash: 0, tint: PALE.slice(), level: 0 };
  /* C the craft and V its speed, P the pose of the journey, Q the pose of a seat, O what is left of a hand-over and U its speed */
  var C = {}, V = {}, P = {}, Q = {}, O = {}, U = {};
  KEYS.concat('beam', 'bx', 'by', 'bw', 'lean').forEach(function (n) { C[n] = V[n] = P[n] = Q[n] = O[n] = U[n] = 0; });
  C.bw = 1; C.body = 1;

  var F = window.Flight = { ready: null, beam: { x: 0, y: 0, power: 0 }, craft: { x: 0, y: 0, r: 0 }, gate: 150 };
  var craft = null;
  try { craft = window.Craft ? window.Craft(canvas, shots.map(function (w) { return w.img; })) : null; } catch (e) { craft = null; }
  function plain() { craft = null; root.classList.add('nogl', 'no-gl'); }                // no WebGL: the page reads the same, the sites simply come and go
  if (!craft) plain();

  /* ---------- sizes: read only here ---------- */
  var W = 1, H = 1, L = 1, top = 0, unit = 1, y0 = 0, R0 = 1, R1 = 1, headY = 0, headL = 0, headR = 1, hullY = 0, outY = 1e9, growY = 0, fresh = true, stale = 3;
  var seats = [].map.call(document.querySelectorAll('.seat[data-pose]'), function (el) {
    return { el: el, pose: el.dataset.pose, x: 0, y: 0, w: 0, h: 0, r: 0, now: 0, pin: null, off: 0, inner: 0, base: 0, stick: 0, end: 0, full: false, lag: 0, lead: 0 };
  });
  function survey(q, anew) {
    var b = T.box(q.el), p, n, up, was;
    q.w = b.w; q.h = b.h; q.r = min(b.w, b.h) / 2; q.x = b.x + b.w / 2; q.y = b.y + b.h / 2;
    if (anew) {
      for (q.pin = null, p = q.el.parentElement; p && p !== document.body && !q.pin; p = p.parentElement) if (getComputedStyle(p).position === 'sticky') q.pin = p;
      if ((p = q.pin)) {                                                           // let go of a pinned box for a moment to see where it really lives
        q.stick = parseFloat(getComputedStyle(p).top) || 0; was = [p.style.position, p.style.top]; p.style.position = 'relative'; p.style.top = 'auto';
        n = T.box(p); b = T.box(q.el); q.off = n.y - T.box(p.parentElement).y; q.inner = b.y + b.h / 2 - n.y; q.full = n.h > H * .8;
        p.style.position = was[0]; p.style.top = was[1];
      }
    }
    if (q.pin) { up = T.box(q.pin.parentElement); q.base = up.y + q.off; q.end = up.y + up.h - q.pin.offsetHeight; q.y = q.inner; }
  }
  T.measure(function () {
    var w = canvas.clientWidth || T.W, l = canvas.clientHeight || T.H, anew = w !== W || l !== L, narrow = w / l < .85 || w <= 760, b = T.box(hero), i, A, B, gap, room, form = $('bizForm');
    W = w; L = l; H = min(T.H, L);
    top = b.y; hullY = b.y + b.h; unit = max(1, (b.h - stage.offsetHeight) / END); outY = contact ? T.box(contact).y : 1e9;
    headY = words.offsetTop + head.offsetTop; room = max(120, headY - 80);         // the air between the nav and the headline is the craft's
    y0 = 80 + room * .49; R0 = min((narrow ? .37 : .19) * W, room * .88); R1 = Math.sqrt(W * W + L * L) / 2 * 1.1 / (1 - GATE);
    headY += head.offsetHeight / 2; headL = W; headR = 0;
    [].forEach.call(head.querySelectorAll('.half'), function (h) { var r = T.box(h); headL = min(headL, r.x); headR = max(headR, r.x + r.w); });
    if (headR - headL < W * .3) { headL = W * .1; headR = W * .9; }
    for (i = 0; i < seats.length; i++) { survey(seats[i], anew); if (form && seats[i].pose === 'grower') growY = (seats[i].y + seats[i].h / 2 + T.box(form).y) / 2; }
    F.gate = 1.26 * gateSize();
    /* where the next seat comes soon after this one leaves, the craft waits in the air instead of going away */
    for (i = 0; i < seats.length - 1; i++) {
      A = seats[i]; B = seats[i + 1];
      gap = (B.full ? B.base - H : (B.pin ? B.base : 0) + B.y - H - B.r * .5) - ((A.pin ? A.end : 0) + A.y + A.r * .5);
      A.lag = B.lead = gap < .45 * H ? max(0, gap) + 8 : 0;
    }
    if (anew) { if (craft && craft.resize) craft.resize(W, L); fresh = true; }
    S.W = W; S.H = L; stale = 3;
  });

  function gateSize() { return clamp(.15 * W, 84, 220); }

  /* ---------- springs: critically damped and exact, so they move alike at 30, 60 or 144 frames a second ---------- */
  var dt = 1 / 60, t = 0;
  function pull(n, to, w) { var d = C[n] - to, j = (V[n] + w * d) * dt, e = exp(-w * dt); C[n] = to + (d + j) * e; V[n] = (V[n] - w * j) * e; }
  function melt(n, w) { var j = (U[n] + w * O[n]) * dt, e = exp(-w * dt); O[n] = (O[n] + j) * e; U[n] = (U[n] - w * j) * e; }
  function limit(n, v) { var m = n === 'x' || n === 'y' ? 1600 : n === 'rad' ? 900 : 2.5; return m * soft(v / m); }

  /* ---------- the journey ---------- */
  var s = 0, pos = 0, speed = 0, chase = 0, hurry = false, late = false, hop = false, via = -1, lent = -1, loan = -1, passed = 0;
  var a = -1, b = -1, open = 0, zoom = 1, show = 0, fall = 0, near = -1, free = 0, look = 0, sway = 0, bob = 0;
  function slot(p) { return clamp(Math.floor((p - BOARD) / STEP), 0, N - 1); }
  function rest(i) { return BOARD + i * STEP + REST / 2; }
  function calm(p) { return p < .3 || p > SHUT || (p > BOARD && p < LAST && (p - BOARD) % STEP < REST); }
  function pic(i) { return i === lent ? loan : i; }
  function lend(i, p) { if (i === p) lent = -1; else { lent = i; loan = p; } }

  /* In a hurry (a menu link, a hard fling) nobody can look at six sites in half a second. The journey then waits at the nearest calm point and
     flies straight to wherever you stop. It only ever skips between two moments that look the same, so a skip is never seen. */
  function steer() {
    var was = pos, to = s, j = slot(s), i, v, c;
    if (fresh) { pos = s; late = false; via = lent = -1; chase = 0; return; }
    if (via >= 0) {                                                                // under way to one site, through a ring that belongs to another
      if ((s < BOARD && pos < BOARD) || (s > LAST && pos > LAST)) via = -1;
      else if (abs(pos - via) < .1) { pos = was = rest(pic(slot(pos))); via = lent = -1; }
      else to = via;
    }
    i = slot(pos);
    if (via >= 0) {}
    else if (pos < .3) {
      if (s > LAST + .45) { pos = was = max(s, SHUT + .02); hop = true; }
      else if (hurry) to = min(s, pos);
      else if (s >= BOARD && j > 0) { lend(0, j); via = to = rest(0); }
    } else if (pos > SHUT) {
      if (s >= SHUT) { pos = was = s; late = false; }
      else if (s < .9) { pos = was = min(s, .28); hop = true; }
      else if (hurry && s < SHUT) to = pos = was = min(pos, SHUT + .05);
      else if (s < LAST && j < N - 1) { pos = was = min(pos, END - .01); lend(N - 1, j); via = to = rest(N - 1); }
    } else if (calm(pos)) {
      c = pic(i);
      if (s > LAST + (hurry ? .2 : 0)) { if (i < N - 1) { lend(N - 1, c); pos = was = rest(N - 1); } }
      else if (s < BOARD - (hurry ? .1 : 0)) { if (i) { lend(0, c); pos = was = rest(0); } }
      else if (hurry) to = pos;
      else if (j > i + 1) { lend(j - 1, c); pos = was = rest(j - 1); }
      else if (j < i - 1) { lend(j + 1, c); pos = was = rest(j + 1); }
    } else if (hurry) {                                                            // finish the ring you are in, no more
      if (s > pos) to = min(s, pos < BOARD ? rest(0) : pos < LAST ? rest(i + 1) : s);
      else to = max(s, pos < BOARD ? .28 : pos < LAST ? rest(i) : rest(N - 1));
    }
    if (abs(to - pos) > max(.13, 5 * dt)) late = true;
    if (late) {
      c = hurry || s < BOARD || s > LAST ? 3.8 : 1.7; v = 14 * abs(to - pos);
      chase = clamp(T.damp(chase, clamp((to - pos) * 7, -c, c), 10), -v, v); pos += clamp(chase * dt, -v / 14, v / 14);
      if (abs(to - pos) < .003 && abs(chase) < .3) { pos = to; late = false; }
    } else pos = to;
    v = (pos - was) / dt; if (!late) chase = v;
    if (lent >= 0 && via < 0 && (pos < (lent ? BOARD + (lent - 1) * STEP + REST : .3) || pos > (lent < N - 1 ? BOARD + (lent + 1) * STEP : SHUT))) lent = -1;
    i = pos < BOARD ? 0 : pos < LAST ? 1 + slot(pos) : N + 1;
    if (i !== passed) { if (abs(i - passed) === 1 && !hop && sound('pass')) Sound.pass(clamp(abs(v) / 2.5, .15, 1)); passed = i; }
    speed = T.damp(speed, v, 7);
  }

  function shape(h, thick) { P.hole = h; P.body = mix(1, GATE, h); P.thick = mix(thick, .42, h); }
  /* the pose at position p, the site behind it (a) and the site in its opening (b); free: how much of a hand-over may still show */
  function scene(p) {
    var k, h, g, i, q;
    a = b = near = -1; open = show = fall = 0; zoom = 1; free = 1;
    P.x = W / 2; P.y = L / 2; P.yaw = P.tilt = P.rings = 0; P.fade = 1; P.glow = .7; P.ripple = .14;
    if (p < BOARD) {                                                               // the disc turns its face to you, opens, and you are inside it
      k = p / BOARD; h = smooth((k - .2) / .5); g = 1 - smooth(k / .34); shape(h, .2);
      P.x += g * (C.lean * .24 + sway * .011 * W); P.y = mix(y0 + g * bob * .013 * H, L / 2, smooth(k / .62));
      P.rad = R0 * pow(R1 / R0, pow(max(0, k), 2.6));
      P.tilt = mix(1.2 + .035 * sin(t * .37), 0, smooth(k / .62)) + .3 * h * (1 - smooth((k - .55) / .35)) * soft(speed * .5);
      P.yaw = -g * .85 * soft(V.lean * .0012) + .5 * look * h * (1 - smooth((k - .6) / .35));
      P.glow = mix(.45, .8, h); fall = clamp(k);
      open = smooth((k - .48) / .52); show = smooth((k - .35) / .6); free = 1 - smooth((k - .55) / .35);
      if (h > .12) b = pic(0); if (k > .96) near = pic(0);
    } else if (p < LAST) {
      i = slot(p); k = (p - BOARD - i * STEP - REST) / FALL; a = near = pic(i); free = 0;
      if (k <= 0) { P.fade = P.rad = P.glow = 0; shape(0, .8); return; }             // at rest: the site alone, flat and still
      h = smooth((k - .05) / .46); g = 1 - smooth((k - .55) / .37); shape(h, .8);  // a drop of metal, an eye that opens, a gate that sweeps past
      P.rad = R1 * (exp(3.2 * k) - 1) / (exp(3.2) - 1);
      P.tilt = .45 * g * soft(speed * .5); P.yaw = .6 * g * look; P.ripple = .14 + .3 * h * g * soft(abs(speed));
      fall = k; open = smooth((k - .42) / .58); show = smooth(k); zoom = 1 + .6 * k * k * k;
      if (h > .12) b = pic(i + 1); if (k > .8) near = pic(i + 1);
    } else {                                                                       // the last site sinks back into the ring, the ring closes behind you
      k = p - LAST; h = 1 - smooth((k - .4) / .42); shape(h, .2); q = seats[0];
      P.rad = R1 * pow(clamp(.15 * H, 60, 160) / R1, 1 - pow(1 - clamp(k / .92), 1.9));
      P.tilt = .4 * soft(speed * .5) * smooth(k / .3) * h; P.yaw = .6 * look * smooth(k / .3) * h;
      fall = 1 - k; open = 1 - smooth(k / .55); show = 1 - smooth(k / .7); free = smooth(k / .35);
      if (h > .12) b = pic(N - 1); if (k < .05) near = pic(N - 1);
      if (q && k > .5) { q.now = clamp(at(q), .1 * H, .9 * H); aim(q); g = smooth((k - .5) / .5); for (i = 0; i < KEYS.length; i++) P[KEYS[i]] = mix(P[KEYS[i]], Q[KEYS[i]], g); }
    }
  }

  /* ---------- the seats ---------- */
  var here = null, last = null, seated = false, hidden = true, grip = 1, turn = .4, hold = 8, plan = { rings: 1, orb: false }, gate = { want: -1, show: -1, x: 0, y: 0 };
  /* the middle of a seat on the screen, right now. A pinned screen draws its craft in slowly, as if from further away. */
  function at(q) {
    if (!q.pin) return q.y - T.y;
    var y = q.base - T.y;
    return q.y + (y > q.stick ? q.stick + (q.full ? min(y - q.stick, 1.1 * H) * .25 : y - q.stick) : min(q.stick, q.end - T.y));
  }
  function choose() {
    var best = null, far = 1e9, i, q, y, d;
    for (i = 0; i < seats.length; i++) {
      q = seats[i]; if (!q.w) continue;
      y = at(q); q.now = q.lag && y < .1 * H ? .1 * H : q.lead && y > .9 * H ? .9 * H : y;
      if (y < -q.r * .5 - q.lag || y > H + q.r * .5 + q.lead || (q.full && q.base - T.y > H + 2)) continue;
      d = abs(y - H / 2) * (q === here ? .86 : 1); if (d < far) { far = d; best = q; }
    }
    return best;
  }
  /* what the craft is in each seat */
  function aim(q) {
    var p = q.pose, air = .07;
    Q.hole = Q.rings = Q.yaw = 0; Q.body = Q.fade = 1; Q.rad = min(q.w / 2, q.h * (p === 'reader' ? .6 : 1.3)); Q.thick = .2; Q.tilt = 1.2 + .05 * sin(t * .37); Q.glow = .45; Q.ripple = .1; turn = .4; hold = 8;
    if (p === 'being') {                                                           // calm and round: the assistant itself
      Q.rad = q.r * .74; Q.thick = 1; Q.ripple = .35 + .07 * sin(t * .9); Q.glow = .35; turn = .16; hold = 6.6; air = .05;
      Q.yaw = T.pointer ? .85 * soft((T.px - C.x) / W * 2.6) : .3 * sin(t * .31); Q.tilt = T.pointer ? .75 * soft((T.py - C.y) / H * 2.6) : .24 * sin(t * .23 + 1);
    } else if (p === 'plan') {                                                     // one ring more for each step up
      Q.rings = plan.rings; Q.thick = plan.orb ? 1 : .45; Q.rad = q.r * (plan.rings > 1 ? .56 : plan.rings ? .64 : .72);
      Q.tilt = .95 + .1 * sin(t * .3); Q.yaw = .2 * sin(t * .23) + .35 * look; Q.glow = .5; turn = .3;
    } else if (p === 'core') {
      Q.rings = 2; Q.thick = .5; Q.rad = q.r * .56; Q.tilt = 1 + .1 * sin(t * .27); Q.yaw = .16 * sin(t * .21); Q.glow = .55; turn = .3; hold = 7; air = .03;
    } else if (p === 'dot') { Q.rad = q.w / 2; Q.thick = 1; Q.tilt = .3; Q.ripple = .04; Q.glow = .12; turn = .1; hold = 28; air = 0; }
    Q.x = q.x + air * Q.rad * sway; Q.y = q.now + 1.2 * air * Q.rad * bob;
  }
  /* a gate in the air: closes like an eye between two sites, and for good when nobody looks */
  function portal() {
    var same = gate.want >= 0 && gate.show === gate.want, r = gateSize();
    Q.x = gate.x; Q.y = gate.y;
    Q.hole = same ? 1 : 0; Q.body = same ? .24 : .8; Q.rad = same ? r : r * .62; Q.thick = .45; Q.tilt = Q.yaw = Q.rings = 0; Q.glow = .7; Q.ripple = .12;
    Q.fade = gate.want >= 0 || C.hole > .1 ? 1 : 0; turn = .5; hold = 11;
    if (!same && C.hole < .1) gate.show = gate.want;                               // the site changes while the eye is shut
    b = C.hole > .1 ? gate.show : -1; if (b >= 0) near = b; open = 0;
    return same ? 8.5 : 17;
  }
  /* unseen, the craft may come from anywhere: small, out of the depth. Its last seat, the dot in the name, it reaches in one long glide. */
  function appear() {
    for (var i = 0; i < KEYS.length; i++) { C[KEYS[i]] = Q[KEYS[i]]; V[KEYS[i]] = 0; }
    C.fade = 0; grip = 1; hidden = false;
    if (gate.want >= 0) { C.rad *= .35; C.hole = 0; C.body = 1; }
    else if (here && here.pose === 'dot') { C.x = W / 2; C.y = .3 * H; C.rad = clamp(.045 * W, 26, 64); C.thick = .35; C.tilt = 1.1; grip = 0; }
    else C.rad *= .7;
  }
  function berth() {
    var q = choose(), w = 5.4, i, n, move;
    a = b = near = -1; open = show = fall = 0; zoom = 1;
    if (gate.want >= 0 || gate.show >= 0) { w = portal(); q = last = null; }
    else if (q || last) { last = q || last; aim(last); if (!q) Q.fade = 0; }
    else { for (i = 0; i < KEYS.length; i++) Q[KEYS[i]] = C[KEYS[i]]; Q.fade = 0; }   // nowhere to go: fade where it is
    if (q !== here) { here = q; grip = 0; if (q && (C.y < -1.5 * C.rad || C.y > L + 1.5 * C.rad)) hidden = true; }
    if (Q.fade && (hidden || (C.fade < .02 && V.fade <= 0))) appear();
    if (!Q.fade && C.fade < .004) { C.fade = 0; hidden = true; last = null; return; }
    grip = min(1, grip + dt / (hold > 20 ? 2.4 : 1.3)); move = mix(3.2, hold, smooth(grip));
    for (i = 0; i < KEYS.length; i++) { n = KEYS[i]; pull(n, Q[n], n === 'x' || n === 'y' ? move : n === 'rings' ? min(w, 4.4) : n === 'fade' ? 7 : w); }
  }

  /* ---------- the beam: falls where a word is being translated or a name is growing, else where the craft points it ---------- */
  var asked = null, moving = false;
  function shine(lit) {
    var B = window.Beam, on = 0, x = C.x, y = C.y + .3 * H, w = max(30, C.rad * 1.3), may = 0, p = seated && here ? here.pose : '';
    if (go >= 0 || gate.show >= 0) may = 0;
    else if (pos < .5) { may = on = lit * (1 - smooth(s / .34)); x = W / 2 + C.lean; y = headY + (words.lift || 0); w = (headR - headL) * .19; }
    else if (p && p !== 'dot') { may = clamp(C.fade * 2 - .5); if (p === 'grower') { on = .5 * may; x = here.x; y = growY - T.y; w = .24 * W; } }
    if (B && !may) B = null;
    if (B !== asked) { if (B && abs(B.x - C.bx) + abs(B.y - C.by) > C.bw * 1.2) moving = true; asked = B; }
    if (B) { on = moving ? 0 : may * (B.power === undefined ? 1 : B.power); x = B.x; y = B.y; w = B.spread || w; }
    if (C.beam < .03) { moving = false; C.bx = x; C.by = y; C.bw = w; V.bx = V.by = V.bw = 0; }  // a new light starts where it is wanted, from nothing
    if (!on && C.beam < .002) { C.beam = V.beam = 0; return; }
    pull('beam', on, B ? 16 : 6); if (on) { pull('bx', x, B ? 22 : 6); pull('by', y, B ? 22 : 9); pull('bw', w, 10); }
  }

  /* ---------- engines: arrival and launch run on their own clock, on top of whatever the craft is doing ---------- */
  var born = -1, go = -1, hot = false, home = true, away = 1, push = 0, vx = 0, vy = 0;
  function engines() {
    var u;
    away = 1; push = S.warp = S.flash = 0;
    if (born >= 0 && t - born < 1.8) {                                             // out of deep space: far, then near, then very slowly here
      u = 1 - clamp((t - born) / 1.75); away = 1 + 60 * pow(u, 4) * (1 - smooth(pos / .9)); vx = W * .64; vy = L * .4;
    }
    if (go < 0) return;
    go += dt; u = smooth(go / 1.2); vx = W / 2; vy = L / 2;                         // gather, hold still, jump at 1.42, silence, home at 3.4
    if (go > 1.2 && !hot) { hot = true; root.classList.add('launching'); }
    push = go < 2.2 ? u : 1 - smooth((go - 2.2) / 1.4);                            // spin up, line up, tighten
    S.warp = go < 1.3 ? 0 : go < 2.15 ? pow((go - 1.3) / .85, 2.2) : pow(max(0, 1 - (go - 2.15) / 1.05), 3);
    S.flash = go < 1.42 ? 0 : .75 * exp(-pow((go - 2.08) / .15, 2));
    away = go < 1.42 ? 1 - .06 * u : go < 2.25 ? .94 * exp(5.2 * pow((go - 1.42) / .7, 1.8)) : 1 + 44 * pow(max(0, 1 - (go - 2.25) / 1.35), 4.4);
    if (go >= 3.4 && !home) { home = true; root.classList.remove('launching'); fire('arrived'); }
    if (go > 4) go = -1;
  }

  /* ---------- the dock: which site you are in ---------- */
  var site = -1, next = -1, since = 0, buttons = [];
  for (var n = 0; n < N; n++) (function (i) {
    var el = document.createElement('button'); el.type = 'button'; el.setAttribute('aria-label', 'Fly to ' + shots[i].name); el.appendChild(document.createElement('i'));
    el.addEventListener('click', function () { goTo(i); }); orbits.appendChild(el); buttons.push(el);
  })(n);
  dock.inert = true;
  function land(i) {
    if (i !== next) { next = i; since = t; }
    if (i === site || (i >= 0 && t - since < .1)) return;                          // do not name a site that only flies by
    var w = shots[i], first = site < 0; site = i;
    root.style.setProperty('--world', w ? w.colour : '#eef3ec');
    if (first || !w) { root.classList.toggle('in-world', !!w); dock.classList.toggle('on', !!w); dock.inert = !w; }
    buttons.forEach(function (el, k) { if (k === i) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
    if (!w) return;
    dockOpen.href = w.url; if (window.Glyphs) Glyphs.set(dockName, w.name); else dockName.textContent = w.name;
    fire('world', { index: i, key: w.key, name: w.name, url: w.url, colour: w.colour });
  }
  function goTo(i) {
    if (still) { Scroll.to('#work'); return; }
    var y = top + unit * rest(clamp(i, 0, N - 1)), far = min(5, abs(y - T.y) / unit);
    if (window.Scroll && Scroll.lenis) Scroll.lenis.scrollTo(y, { duration: 1.5 + .6 * far, easing: smooth }); else window.scrollTo(0, y);
  }

  /* ---------- decide: once a frame ---------- */
  var kick = 0, stir = 0, bankX = 0, bankY = 0, turning = .4, humming = false;
  function decide(step, now) {
    var raw = (T.y - top) / unit, was = s, i, n, v, lit = 0, hull, c, x, y, power, f;
    dt = step; t = now;
    if (still) return hush();
    sway = .6 * sin(t * .31) + .4 * sin(t * .53 + 1.7); bob = .65 * sin(t * .43 + .8) + .35 * sin(t * .71);
    look = T.pointer ? S.lx / W - .5 : .3 * sin(t * .4);
    s = fresh ? raw : T.damp(s, raw, 12); if (abs(raw - s) < .0004) s = raw;
    hurry = !fresh && abs(s - was) / dt > (hurry ? 2.4 : 4.5);
    steer(); engines();

    if (s < .7) {
      c = window.Beam; pull('lean', (c ? clamp(c.x, 0, W) : T.pointer ? clamp(T.px, headL + 40, headR - 40) : T.touch ? W / 2 + .34 * (headR - headL) * sin(t * .36) : W / 2) - W / 2, 5);
    }
    if (pos < END) {
      scene(pos);
      if (seated || hop) for (i = 0; i < KEYS.length; i++) { n = KEYS[i]; O[n] = C[n] - P[n]; U[n] = V[n]; }  // keep what the eye sees, let the difference melt
      for (i = 0; i < KEYS.length; i++) {
        n = KEYS[i]; if (fresh) O[n] = U[n] = 0; else if (O[n] || U[n]) melt(n, 5);
        v = P[n] + O[n] * free; V[n] = fresh ? 0 : limit(n, (v - C[n]) / dt); C[n] = v;
      }
      seated = hidden = false; here = last = null; turn = .35 + 1.3 * speed; gate.show = -1;
    } else { berth(); seated = true; }
    hop = false;
    land(born < 0 ? -1 : pos < END ? near : -1);
    if (born >= 0) lit = clamp((t - born - 1.2) / .3);
    shine(lit);

    /* metal that changes shape is restless; a mass that moves leans into it */
    kick = T.damp(kick, 0, 1.7); stir = T.damp(stir, seated ? min(.42, abs(V.thick) * .3 + abs(V.rings) * .2) : 0, 5);
    bankX = T.damp(bankX, seated ? soft(V.x * .0016) : 0, 5); bankY = T.damp(bankY, seated ? soft(V.y * .0012) : 0, 5);
    turning = T.damp(turning, turn + 15 * push * push, 3); f = away > 1.001 && born >= 0 && go < 0 ? pow(1 - 1 / away, 1.5) : 0;

    S.time = t; S.x = vx + (C.x - vx) / away; S.y = vy + (C.y - vy) / away; S.rad = max(.5, C.rad * (1 - .12 * push) / away);
    S.hole = clamp(C.hole); S.body = clamp(C.body, .05, 1); S.thick = clamp(C.thick, .05, 1) * (1 - .3 * push);
    S.tilt = mix(C.tilt + .22 * bankY, 0, push) + .22 * f; S.yaw = mix(C.yaw - .36 * bankX * (1 + S.tilt * S.tilt * .9), 0, push) - .8 * f; S.spin += (turning + 5 * f) * dt;
    S.rings = clamp(C.rings, 0, 2); S.ripple = clamp(C.ripple + .7 * kick + stir + (go > 0 && go < 1.2 ? .45 * push : 0)); S.glow = clamp(C.glow + .4 * kick + push);
    S.fade = born < 0 ? 0 : clamp(C.fade) * (1 - smooth((away - 24) / 30)); if (S.fade < .003) S.fade = 0;
    S.beam = clamp(C.beam) * S.fade; S.bx = C.bx; S.by = C.by; S.bw = max(1, C.bw);
    S.a = a; S.b = b; S.open = open; S.zoom = zoom;

    /* space outside, the hull inside. While a site covers everything the change is free, else it is slow. */
    hull = go > 1.1 && go < 2.9 ? 0 : seated ? 1 - smooth((T.y + H - outY - .08 * H) / (.75 * H)) : pos > (BOARD + LAST) / 2 ? 1 : 0;
    S.inside = a >= 0 || fresh ? hull : T.damp(S.inside, hull, go >= 0 ? 2.6 : 4.5); if (abs(S.inside - hull) < .002) S.inside = hull;
    S.scroll = fresh ? T.y / H : T.damp(S.scroll, T.y / H, 12); if (abs(S.scroll - T.y / H) < .0003) S.scroll = T.y / H;
    c = near >= 0 ? shots[near].rgb : PALE; for (i = 0; i < 3; i++) S.tint[i] = abs(S.tint[i] - c[i]) < .003 ? c[i] : T.damp(S.tint[i], c[i], 4);
    S.level = T.damp(S.level, sound('level') ? Sound.level() : 0, 10); if (S.level < .002) S.level = 0;

    /* one light: the pointer, or by touch a slow wanderer around the craft */
    power = T.pointer ? 1 : .75;
    if (T.pointer) { x = T.px; y = T.py; }
    else if (S.fade) { x = S.x + (S.rad + .12 * W) * Math.cos(t * .37); y = S.y + (S.rad * .6 + .1 * H) * sin(t * .29); }
    else { x = W / 2; y = .4 * H; }
    n = fresh ? 1e3 : T.pointer ? 6 : 1.6;
    S.lx = abs(S.lx - x) < .3 ? x : T.damp(S.lx, x, n); S.ly = abs(S.ly - y) < .3 ? y : T.damp(S.ly, y, n); S.lp = abs(S.lp - power) < .003 ? power : T.damp(S.lp, power, 3);

    /* the headline leaves upwards; the page takes over again when it comes back */
    v = 1 - smooth(s / .46); n = v > 0 ? -.58 * max(0, s) * unit : 0;
    if (v !== words.seen || n !== words.lift) {
      words.style.opacity = v.toFixed(3); words.style.transform = n ? 'translate3d(0,' + n.toFixed(1) + 'px,0)' : 'none';
      if (!v !== !words.seen) words.style.visibility = v ? '' : 'hidden';
      words.seen = v; words.lift = n;
    }
    if (sound('reel')) {
      if (pos > .3 && pos < SHUT) { humming = true; Sound.reel(max(0, near), fall, clamp(abs(speed) / 2.5), 1); }
      else if (humming) { humming = false; Sound.reel(max(0, near), 0, 0, 0); }
    }
    tellAll(); fresh = false;
  }
  function tellAll() { F.beam.x = S.bx; F.beam.y = S.by; F.beam.power = S.beam; F.craft.x = S.x; F.craft.y = S.y; F.craft.r = S.fade ? S.rad * (S.hole + S.body) : 0; }

  /* reduced motion: the same places and shapes, already reached. Nothing glides, nothing breathes. */
  function hush() {
    var y = y0 + top - T.y, q, i, n;
    if (S.time === 0) { S.time = 12; S.lx = .36 * W; S.ly = .3 * H; S.lp = .7; S.spin = .6; }
    t = 0; S.beam = 0; S.b = -1; look = 0;
    if (gate.want >= 0) { gate.show = gate.want; C.hole = 1; portal(); near = b; }
    else if (y > -R0) { Q.x = W / 2; Q.y = y; Q.rad = R0; Q.hole = Q.yaw = Q.rings = 0; Q.body = Q.fade = 1; Q.thick = .2; Q.tilt = 1.2; Q.glow = .45; Q.ripple = .1; S.beam = 1; S.bx = W / 2; S.by = headY + top - T.y; S.bw = (headR - headL) * .24; }
    else if ((q = choose())) { aim(q); if (q.pose === 'reader') { S.beam = 1; S.bx = q.x; S.by = q.now + .3 * H; S.bw = .17 * W; } }
    else Q.fade = 0;
    for (i = 0; i < KEYS.length; i++) { n = KEYS[i]; C[n] = S[n] = Q[n]; }
    if (gate.want >= 0) { S.b = gate.show; S.tint = shots[S.b].rgb; } else { gate.show = -1; S.tint = PALE; }
    if (window.Beam && S.fade && !(q && q.pose === 'dot')) { S.beam = 1; S.bx = Beam.x; S.by = Beam.y; S.bw = Beam.spread || S.bw; }
    S.inside = smooth((T.y + H * .7 - hullY) / (.6 * H)) * (1 - smooth((T.y + H - outY - .08 * H) / (.75 * H))); S.scroll = T.y / H;
    tellAll();
  }

  /* ---------- draw: only when there is something new to see ---------- */
  var seen = [], wait = [];
  function draw() {
    var alive = S.fade || S.beam > .003 || S.warp > .003 || S.flash > .003, flat = S.a >= 0 && !S.fade, i, w, o, change = stale > 0;
    if (!craft) {
      for (i = 0; i < shots.length; i++) {
        w = shots[i]; o = i === a ? 1 : i === b ? +show.toFixed(3) : 0;
        if (o !== w.alpha) { w.alpha = o; w.el.style.opacity = o; w.el.style.visibility = o ? 'visible' : 'hidden'; w.el.style.zIndex = i === b ? 2 : 1; }
      }
      return;
    }
    wait[0] = S.a * 9; wait[1] = S.W; wait[2] = S.H; wait[3] = flat ? 0 : S.inside * 300; wait[4] = flat ? 0 : S.lx; wait[5] = flat ? 0 : S.ly; wait[6] = flat ? 0 : S.lp * 200; wait[7] = flat ? 0 : S.scroll * 2000;
    if (still) { wait[8] = S.y; wait[9] = S.fade * 9; wait[10] = S.rings * 99; wait[11] = S.x; wait[12] = S.b * 9; wait[13] = S.bx; wait[14] = S.by; wait[15] = S.beam * 9; wait[16] = S.thick * 99; alive = false; }
    for (i = 0; i < wait.length && !change; i++) change = !(abs(wait[i] - seen[i]) < .4);
    if (!alive && !change) return;
    for (i = 0; i < wait.length; i++) seen[i] = wait[i];
    if (stale > 0) stale--;
    craft.draw(S);
  }

  /* ---------- what the rest of the page can ask for ---------- */
  F.goTo = goTo;
  F.pulse = function (v) { kick = max(kick, clamp(v === undefined ? 1 : v)); };
  F.world = function (key, x, y) {
    var i, k = -1; if (key) for (i = 0; i < shots.length; i++) if (shots[i].key === key) k = i;
    gate.want = k; if (k >= 0) { gate.x = x === undefined ? T.px : x; gate.y = y === undefined ? T.py : y; }
  };
  F.launch = function () {
    if (still) { fire('launch'); setTimeout(fire, 60, 'arrived'); return 60; }
    if (go >= 0 && !home) return Math.round((3.4 - go) * 1000);
    go = 0; hot = home = false; if (sound('launch')) Sound.launch(3400); fire('launch');
    return 3400;
  };
  var picked = window.Plans && Plans.now ? Plans.now().id : '', PLANS = { essential: [0, false], growth: [1, false], premium: [2, false], assistant: [0, true], bundle: [1, true] };
  function choosePlan(id) { var p = PLANS[id]; if (p) { plan.rings = p[0]; plan.orb = p[1]; } }
  choosePlan(picked);
  window.addEventListener('plan', function (e) { choosePlan(e.detail.id); if (!still) kick = max(kick, .3); });
  window.addEventListener('hero-ready', function () { born = T.t; if ((T.y - top) / unit > .8) born -= 9; stale = 3; });
  document.addEventListener('visibilitychange', function () { stale = 3; });

  F.ready = craft && craft.warm ? Promise.resolve(craft.warm()).then(function (ok) { stale = 3; if (ok === false) plain(); }, plain) : Promise.resolve();
  window.addEventListener('craft-back', function () { stale = 3; });
  words.style.willChange = still ? '' : 'transform,opacity';
  T.add(decide, 10); T.add(draw, 90);
})();
