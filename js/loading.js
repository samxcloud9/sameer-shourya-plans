/* Loading: every heavy file of the site is a drop of metal. All of them are asked for at once, the moment the page starts. A drop falls
   when its file has arrived, not before, and the ball it lands in grows; the number counts the share of the site, by weight, that has
   landed. At 80 percent, with the letters and the first sites among it, the ball opens into a ring, the ring races outwards, and the
   page lies inside it. The rest goes on arriving behind the scenes, long before anyone has scrolled that far. */
(function () {
  var T = window.Tick, A = window.Alive, M = window.METAL, box = document.getElementById('loader'), num = document.getElementById('lnum'), what = document.getElementById('lwhat'), open = window.Curtain;
  if (T.reduce || !open) return;
  var net = navigator.connection || {}, thrift = net.saveData || /2g/.test(net.effectiveType || ''), all = [], came = [], seen = false, i, total = 0, here = 0, ENOUGH = .8;
  try { seen = !!sessionStorage.seen; sessionStorage.seen = 1; } catch (e) {}

  /* ---------- the heavy things ---------- */
  function want(name, weight, job, must) { var o = { name: name, w: weight, must: must }; all.push(o); total += weight; function ok() { if (!o.ok) { o.ok = 1; came.push(o); } } job.then(ok, ok); }      // weight in kilobytes; must: the page does not open without it
  function picture(img) {
    return (img.complete ? Promise.resolve() : new Promise(function (ok) { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', ok, { once: true }); })).then(function () {
      if (!img.decode) return 0;
      return Promise.race([img.decode().catch(function () { return 0; }), new Promise(function (ok) { setTimeout(ok, 2000); })]);
    });
  }
  function fetched(src) { var img = new Image(); img.fetchPriority = 'low'; img.src = src; return picture(img); }
  var names = [].map.call(document.querySelectorAll('#dock .names span span,#dock .names i span'), function (s) { return s.textContent; }), shots = [].slice.call(document.querySelectorAll('.reel img')), thumbs = [].slice.call(document.querySelectorAll('.idx .thumb'));
  if (document.fonts && document.fonts.load) [['Headline letters', '800 100px "Bricolage Grotesque"', 130], ['Reading letters', '500 16px "Mona Sans"', 40], ['Small letters', '500 16px "Unbounded"', 50]].forEach(function (f) { want(f[0], f[2], document.fonts.load(f[1]), true); });
  want('The workings', 70, new Promise(function (ok) { if (document.readyState !== 'loading') ok(); else document.addEventListener('DOMContentLoaded', ok); }), true);
  shots.slice(0, thrift ? 1 : 9).forEach(function (img, i) { want(names[i] || 'Recent work', 80, picture(img), i < 2); });
  if (!thrift) {
    thumbs.forEach(function (img) { want('Recent work', 20, fetched(img.getAttribute('src'))); });
    want('The falling pills', 30, fetch('vendor/matter.min.js', { priority: 'low' }).then(function (r) { return r.arrayBuffer(); }));
  }
  if (A) want('Liquid metal', 20, Promise.resolve());

  /* ---------- the scene ---------- */
  function at(v) { return { x: v, v: 0 }; }
  var born = performance.now(), then = born, phase = 'fill', clock = 0, last = 0, landed = 0, shown = 0, said = -1, age = 0, drops = [], bits = [], X = at(T.W / 2), Y = at(T.H * .44), R = at(0), jelly = 0, tap = at(0), COPPER = M.hex(getComputedStyle(document.documentElement).getPropertyValue('--lead'));
  if (A) A.over(true);
  function say(v) { v = Math.min(100, Math.round(v)); if (v !== said) { said = v; num.textContent = (v < 10 ? '0' : '') + v; } }
  function land(d) {
    landed++; here += d.w; d.here = true; what.textContent = d.name; jelly = 1; Y.v += 130 + d.r * 12; X.v += (Math.random() - .5) * 160;
    for (var i = 0; i < 3; i++) bits.push({ x: d.x, y: Y.x - R.x * .9, vx: (i - 1) * 150 + (Math.random() - .5) * 120, vy: -330 - Math.random() * 260, r: 3 + Math.random() * 4 });
  }
  function frame(dt) {
    var cx = T.W / 2, cy = T.H * .44, big = Math.min(T.W, T.H) * .17, now = performance.now(), real = window.__dt || Math.min(.1, (now - then) / 1000), i, d, k, e, a, r, far;
    then = now; clock += real; age += real;                                     // real seconds: a slow machine sees fewer pictures, it does not wait longer
    if (phase !== 'open' && box.classList.contains('done')) { T.remove(frame); if (A) A.over(false); return; }      // the page has opened without us
    if (phase === 'fill') {
      if (came.length && age - last > (seen ? .03 : .065)) { last = age; d = came.shift(); d.x = cx + (Math.random() - .5) * 26; d.y = -20; d.v = 320; d.r = 8 + Math.random() * 6; tap.v += 260; if (A) drops.push(d); else land(d); }
      shown = T.damp(shown, 100 * here / total, 9); say(shown);
      if ((here >= total * ENOUGH && all.every(function (o) { return o.here || !o.must; })) || now - born > 9000) { phase = 'swell'; clock = 0; what.textContent = ''; }
    }
    if (phase !== 'fill') { while (came.length) { d = came.shift(); here += d.w; landed++; } shown = T.damp(shown, 100 * here / total, 11); say(shown > 99 ? 100 : shown); }      // whatever else is here goes in at one gulp
    if (phase === 'swell' && clock > .5) { phase = 'open'; clock = 0; open(true); box.classList.add('open'); }
    k = phase === 'open' ? T.clamp(clock / 1.05) : 0; e = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; far = Math.hypot(cx, Math.max(cy, T.H - cy)) + 40;
    if (!A) { if (k) hole(cx, cy, far * e); if (k >= 1) end(); return; }

    A.colour(COPPER); jelly = T.damp(jelly, 0, 2.6); A.wobble(.12 + .75 * jelly);
    if (phase !== 'open') {
      a = T.pointer ? T.clamp((T.px - cx) * .07, -34, 34) : 0; M.pull(X, cx + a, 120, 11, dt); M.pull(Y, cy + (T.pointer ? T.clamp((T.py - cy) * .06, -24, 24) : 0), 150, 8, dt);
      r = big * Math.sqrt((here + 20) / (total + 20)); if (phase === 'swell') r *= clock < .3 ? 1 - .24 * T.smooth(clock / .3) : .76 + .5 * T.smooth((clock - .3) / .2); M.pull(R, r, phase === 'swell' ? 420 : 130, phase === 'swell' ? 26 : 9, dt); r = Math.max(4, R.x);
      for (i = 0; i < 3; i++) { a = age * (1.1 + i * .37) + i * 2.1; A.ball(X.x + Math.cos(a) * r * .14, Y.x + Math.sin(a) * r * .14, r * .92, 12, 26); }
      M.pull(tap, 0, 90, 9, dt); if (here < total && phase === 'fill') A.limb(cx, -40, cx, 4 + tap.x * .35, 30, 11, 12, 14);                 // where they come from
      d = Math.hypot(T.px - X.x, T.py - Y.x); if (T.pointer && d > r && d < r + 130) { k = (r + 46 * (1 - (d - r) / 130)) / d; A.limb(X.x, Y.x, X.x + (T.px - X.x) * k, Y.x + (T.py - Y.x) * k, r * .5, 7, 12, 22); }      // it is curious about the arrow
      for (i = drops.length; i--;) { d = drops[i]; d.v += 3000 * dt; d.y += d.v * dt; A.limb(d.x, d.y - Math.min(54, d.v * .03), d.x, d.y, 2.5, d.r, 9, 18); if (d.y > Y.x - r * .8) { drops.splice(i, 1); land(d); } }
      for (i = bits.length; i--;) { d = bits[i]; d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; A.ball(d.x, d.y, d.r, 7, 24); if (d.vy > 0 && (d.y > Y.x || Math.hypot(d.x - X.x, d.y - Y.x) < r)) bits.splice(i, 1); }
      return;
    }
    /* the ball gets a hole, and the hole is the page */
    r = R.x + (far - R.x) * e; i = Math.max(7, R.x * .5 * (1 - T.clamp(e * 3.4))); a = Math.max(i * .98, r - R.x * .5); A.hoop(X.x, Y.x, a, i); hole(X.x, Y.x, Math.max(0, a - i * .3)); X.x = T.damp(X.x, cx, 6); Y.x = T.damp(Y.x, cy, 6);
    for (d = 0; d < 14; d++) { far = d * .4488 + age * (d % 2 ? .9 : -.7); A.ball(X.x + Math.cos(far) * (a + 3), Y.x + Math.sin(far) * (a + 3), i * (1.05 + .5 * Math.sin(d * 2.3 + age * 5)) * T.clamp(e * 9), 9, 12); }
    if (k >= 1) end();
  }
  function hole(x, y, r) { box.style.setProperty('--hx', x + 'px'); box.style.setProperty('--hy', y + 'px'); box.style.setProperty('--hole', r + 'px'); }
  function end() { T.remove(frame); box.style.display = 'none'; if (A) { A.hoop(0, 0, 0, 0); A.over(false); } }
  window.addEventListener('pointerdown', function () { if (phase === 'fill') { jelly = 1.5; Y.v -= 300; } }, { passive: true });
  T.add(frame, 14);
})();
