/* The lower decks: the light that slides under your choice, the digits of the price, the eye, and the gate the craft opens over the work list. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, plans = window.Plans, each = Array.prototype.forEach;
  function make(tag, name, text) { var e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; return e; }

  /* a magnet: slow to start, long to settle, never past its goal, the same at every frame rate */
  function pull(o, to, w) {
    if (o.x === to && !o.v) return false;
    var c = o.x - to, j = (o.v + w * c) * Tick.dt, e = Math.exp(-w * Tick.dt);
    o.x = to + (c + j) * e; o.v = (o.v - w * j) * e;
    if (Math.abs(o.x - to) < .04 && Math.abs(o.v) < .5) { o.x = to; o.v = 0; }
    return true;
  }
  if (Tick.reduce) pull = function (o, to) { if (o.x === to) return false; o.x = to; return true; };

  /* which decks are on screen */
  var decks = [$('plans'), $('compare'), $('work')], at = [];
  Tick.measure(function () { at = decks.map(Tick.box); });
  function here(i) { var b = at[i]; return b.y < Tick.y + Tick.H && b.y + b.h > Tick.y; }
  if (window.IntersectionObserver) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('here', e.isIntersecting); }); }); decks.forEach(function (d) { io.observe(d); }); }

  /* without WebGL the plan still grows its rings, as plain light */
  var seat = document.querySelector('.stage .seat'); for (var n = 0; n < 3; n++) seat.append(make('i'));
  function grow() { seat.dataset.rings = { growth: 1, bundle: 1, premium: 2 }[plans.now().id] || 0; }
  grow(); window.addEventListener('plan', grow);

  /* ---------- heights: every plan's text lies unseen in the same place, so the stage is always as tall as the tallest ---------- */
  Object.keys(plans.all).forEach(function (tab) {
    plans.all[tab].forEach(function (p) {
      var b = make('p', 'blurb ghost', p.blurb), n = make('p', 'note ghost', p.note), f = make('ul', 'feats ghost'); f.innerHTML = plans.feats(p);
      [[b, 'cBlurb'], [n, 'cNote'], [f, 'cFeats']].forEach(function (x) { x[0].setAttribute('aria-hidden', 'true'); $(x[1]).after(x[0]); });
    });
  });

  /* ---------- the light under the choice: its front edge leads, its back edge follows ---------- */
  var lights = ['topTabs', 'planTabs'].map(function (id) {
    var box = $(id), s = { box: box, ind: box.querySelector('.ind'), a: { x: 0, v: 0 }, b: { x: 0, v: 0 }, l: 0, r: 0, set: false };
    new MutationObserver(function (m) { if (m.some(function (x) { return x.type === 'childList'; })) s.set = false; aim(s); }).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
    return s;
  });
  function aim(s) {
    var t = s.box.querySelector('[aria-selected=true]'); if (!t) return;
    s.l = t.offsetLeft; s.r = s.l + t.offsetWidth; s.ind.style.width = s.r - s.l + 'px';      // its true size once at rest, so its edge stays sharp
    if (!s.set) { s.set = true; s.a.x = s.l; s.b.x = s.r; s.a.v = s.b.v = 0; }
    slide(s);
  }
  function slide(s) { s.ind.style.transform = 'translate3d(' + s.a.x.toFixed(2) + 'px,0,0) scaleX(' + ((s.b.x - s.a.x) / (s.r - s.l)).toFixed(4) + ')'; }
  Tick.measure(function () {
    lights.forEach(function (s) { var w = s.box.offsetWidth; if (w !== s.w) { s.w = w; s.set = false; } aim(s); });
  });
  function glide(s) {
    var right = s.l + s.r > s.a.x + s.b.x, one = pull(s.a, s.l, right ? 7 : 12), two = pull(s.b, s.r, right ? 12 : 7);
    if (one || two) slide(s);
  }

  /* ---------- the price: every digit has its own place. A digit that changes arrives as its sign and is translated (css/script.css), the others glide aside ---------- */
  var said = $('cPrice'), dial = make('span', 'price voice dial gx'), pen = make('canvas').getContext('2d'), wide = {}, known = false, digits = {}, fresh = [], met = Tick.reduce, dialY = 0;
  dial.setAttribute('aria-hidden', 'true'); said.after(dial); said.className = 'sr';
  function dialTo(n) {
    var s = '₹' + plans.fmt(n), x = 0, stay = {}, i, c, k;
    for (i = 0; i < s.length; i++) {
      k = i ? s.length - i : 'sign'; stay[k] = true; c = digits[k];
      if (!c) { c = digits[k] = { el: make('span'), is: '', now: null }; dial.append(c.el); }
      c.el.style.transform = 'translate3d(' + x.toFixed(3) + 'em,0,0)';
      if (c.is !== s[i]) turn(c, s[i]);
      x += wide[s[i]];
    }
    for (k in digits) if (!stay[k]) { turn(digits[k], ''); retire(digits[k].el, 600); delete digits[k]; }
    if (met) setTimeout(read, 40);
  }
  function turn(c, ch) {
    if (c.now) { c.now.classList.add('out'); retire(c.now, 600); }
    c.is = ch; c.now = null; if (!ch) return;
    c.now = make('span', Tick.reduce ? 'g on' : 'g'); c.now.setAttribute('data-g', ch); c.now.append(make('i', '', ch)); c.el.append(c.now); fresh.push(c.now);
  }
  function read() { fresh.splice(0).forEach(function (g, i) { g.style.setProperty('--d', 130 + i * 60 + 'ms'); g.classList.add('on'); setTimeout(function () { g.classList.add('done'); }, 1500); }); }
  function retire(el, ms) { setTimeout(function () { el.remove(); }, ms); }
  function price() { var p = plans.now(); return plans.find(p.tab, p.id).price; }
  Tick.measure(function () {
    dialY = Tick.box(dial).y;
    if (known) return;
    pen.font = '200 100px Unbounded, sans-serif'; known = !document.fonts || document.fonts.check('200 100px Unbounded');
    '₹0123456789,'.split('').forEach(function (c) { wide[c] = pen.measureText(c).width / 100 - .04; });
    dialTo(price());
  });
  window.addEventListener('plan', function () { dialTo(price()); });

  Tick.add(function () {
    if (!here(0)) return;
    glide(lights[0]); glide(lights[1]);
    if (!met && dialY && dialY < Tick.y + Tick.H * .86) { met = true; read(); }
  }, 60);

  /* ---------- the eye: open, it looks at you ---------- */
  var sw = $('sw'), look = $('look'), cmp = $('cmp'), page = document.body, open = false, turning = 0, shutAt = 0, ex = 0, ey = 0, lx = { x: 0, v: 0 }, ly = { x: 0, v: 0 };
  /* the table opens by height. The rest of the page is told its new place once, before the first frame, not sixty times on the way */
  sw.addEventListener('click', function () {
    open = !open; sw.setAttribute('aria-checked', String(open));
    if (shutAt || Tick.reduce) { cmp.classList.toggle('open', open); settle(); return; }
    cmp.classList.add('still'); cmp.classList.toggle('open', open); page.style.height = page.offsetHeight + 'px';
    turning = 1; Tick.remeasure(); settle();
  });
  function settle() { clearTimeout(shutAt); shutAt = setTimeout(function () { shutAt = 0; page.style.height = ''; Tick.remeasure(); }, 1250); }
  Tick.add(function () {
    if (!turning) return; turning = 0;
    cmp.classList.toggle('open', !open); void cmp.offsetHeight; cmp.classList.remove('still'); cmp.classList.toggle('open', open);
  }, 0);
  Tick.measure(function () { var b = Tick.box(decks[1]), e = sw.firstElementChild; ex = b.x + sw.offsetLeft + e.offsetWidth / 2; ey = b.y + sw.offsetTop + sw.offsetHeight / 2; });
  Tick.add(function () {
    if (Tick.touch || Tick.reduce || !here(1)) return;
    var tx = 0, ty = 0;
    if (open && Tick.pointer) { var dx = Tick.px - ex, dy = Tick.py + Tick.y - ey, d = Math.sqrt(dx * dx + dy * dy) + 1, k = Math.min(1, d / 360); tx = dx / d * 27 * k; ty = dy / d * 9 * k; }
    var a = pull(lx, tx, 8), b = pull(ly, ty, 8);
    if (a || b) look.style.transform = 'translate3d(' + lx.x.toFixed(2) + 'px,' + ly.x.toFixed(2) + 'px,0)';
  }, 60);

  /* ---------- the work list: the craft opens a gate beside the name you point at ---------- */
  var list = $('workList'), rows = [], lit = null, focus = null, sent = false, x0 = 0, x1 = 0;
  each.call(list.children, function (li) {
    var a = li.firstElementChild, r = { li: li, name: a.querySelector('.t'), url: a.querySelector('.d'), key: a.getAttribute('data-world'), y: 0, h: 0, right: 0, left: 0 };
    a.addEventListener('focus', function () { if (a.matches(':focus-visible')) focus = r; }); a.addEventListener('blur', function () { focus = null; });
    rows.push(r);
  });
  Tick.measure(function () {
    rows.forEach(function (r) { var b = Tick.box(r.li), n = Tick.box(r.name); r.y = b.y; r.h = b.h; r.right = n.x + n.w; r.left = Tick.box(r.url).x; x0 = b.x; x1 = b.x + b.w; });
  });
  function light(r, covered) {
    if (lit) lit.li.classList.remove('lit');
    lit = r; list.classList.toggle('on', !!r);
    if (r) { r.li.classList.add('lit'); list.classList.toggle('cover', covered); if (window.Sound && Sound.on) Sound.hover(); }
  }
  if (!Tick.touch) Tick.add(function () {
    var r = null, near = here(2) && Tick.W > 900, i, y;
    if (near && Tick.pointer && Tick.px > x0 && Tick.px < x1) { y = Tick.py + Tick.y; for (i = 0; i < rows.length; i++) if (y >= rows[i].y && y < rows[i].y + rows[i].h) r = rows[i]; }
    else if (near) r = focus;
    var gate = window.Flight && Flight.world ? Flight.gate || 300 : 0, room = r ? r.left - r.right > gate * 2 + 70 : false;
    if (r !== lit) light(r, !room);
    if (!gate) return;
    if (!r) { if (sent) { sent = false; Flight.world(null); } return; }
    /* right of the name, left of the address when both fit; a long name may lie over the rim, never over the picture */
    var hi = room ? r.left - gate - 26 : Tick.W - gate * .6, lo = Math.max(r.right + gate + 34, Math.min(hi, Tick.W * .56)), mid = r.y + r.h / 2 - Tick.y, free = Tick.pointer && r !== focus;
    var x = lo > hi ? hi : Tick.clamp(free ? Tick.px : (lo + hi) / 2, lo, hi);
    y = Tick.clamp(free ? Tick.mix(mid, Tick.py, .6) : mid, gate + 12, Math.max(gate + 12, Tick.H - gate - 12));
    sent = true; Flight.world(r.key, x, y);
  }, 10);
})();
