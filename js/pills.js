/* What you get, as pills that drop into the band. Drag and throw them; on a phone, tap to flick. */
(function () {
  var COLOURS = ['#ffc65c', '#ff94b8', '#b9a8ff', '#7fd8ff', '#ff9a6c'], band = document.querySelector('.field'), blasts = 0, launch = null, charging = false;
  document.getElementById('send').addEventListener('click', function () {
    band.style.setProperty('--band', COLOURS[blasts++ % COLOURS.length]);
    if (!launch || charging) return;
    if (!window.Sound || !Sound.on) return launch();
    charging = true; Sound.launch(3400); var shake = setInterval(launch, 70, true);   // with sound on the engines gather first, and the pills tremble
    setTimeout(function () { clearInterval(shake); charging = false; launch(); }, 1420);
  });
  var pit = document.getElementById('pit'), pills = [].slice.call(pit.children);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { pit.classList.add('rest'); return; }
  var seen = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    seen.disconnect();
    var s = document.createElement('script'); s.src = 'vendor/matter.min.js';
    s.onload = function () { document.fonts.ready.then(drop); };
    s.onerror = function () { pit.classList.add('rest'); };
    document.head.append(s);
  }, { threshold: .35 });
  seen.observe(pit);

  function drop() {
    var M = window.Matter, engine = M.Engine.create({ enableSleeping: true }), world = engine.world, W, H, walls = [], visible = true, held = null, before = 0;
    engine.gravity.y = 1.1;
    function room() {
      W = pit.clientWidth; H = pit.clientHeight; M.Composite.remove(world, walls);
      var o = { isStatic: true, friction: .6 };
      walls = [M.Bodies.rectangle(W / 2, H + 100, W * 3, 200, o), M.Bodies.rectangle(-100, H / 2 - 1000, 200, H + 3000, o), M.Bodies.rectangle(W + 100, H / 2 - 1000, 200, H + 3000, o)];
      M.Composite.add(world, walls);
    }
    room();
    var shades = [], bodies = pills.map(function (el, i) {
      var w = el.offsetWidth, h = el.offsetHeight;
      var b = M.Bodies.rectangle(w / 2 + (W - w) * ((i * .381966) % 1), -h - i * h * 1.1, w, h, { chamfer: { radius: h / 2 - 1 }, restitution: .35, friction: .3, density: .002, angle: ((i * 37) % 50 - 25) / 60 });
      el.style.visibility = 'visible'; var s = document.createElement('i'); s.style.width = w + 'px'; s.style.height = h + 'px'; s.style.visibility = 'visible'; pit.prepend(s); shades.push({ el: s, up: 11 });
      return b;
    });
    M.Composite.add(world, bodies);
    var sizes = pills.map(function (el) { return [el.offsetWidth, el.offsetHeight]; });
    function wake() { bodies.forEach(function (b) { M.Sleeping.set(b, false); }); }
    window.addEventListener('resize', function () {
      room(); var pad = Math.min(60, W / 2); bodies.forEach(function (b) { M.Body.setPosition(b, { x: Math.max(pad, Math.min(b.position.x, W - pad)), y: Math.min(b.position.y, H - 40) }); }); wake();
    });

    pills.forEach(function (el, i) {
      el.addEventListener('pointerdown', function (e) {
        wake();
        if (e.pointerType !== 'mouse') return;
        e.preventDefault(); el.setPointerCapture(e.pointerId);
        var r = pit.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top }, b = bodies[i];
        held = M.Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, stiffness: .12, damping: .1, length: 0 });
        M.Composite.add(world, held);
      });
      el.addEventListener('pointermove', function (e) {
        if (!held) return;
        var r = pit.getBoundingClientRect(); held.pointA = { x: e.clientX - r.left, y: e.clientY - r.top }; wake();
      });
      function letGo() { if (held) { M.Composite.remove(world, held); held = null; } }
      el.addEventListener('pointerup', letGo); el.addEventListener('pointercancel', letGo);
      el.addEventListener('click', function (e) {
        if (e.pointerType === 'mouse') return;
        M.Body.setVelocity(bodies[i], { x: (i % 2 ? 1 : -1) * 5, y: -15 }); M.Body.setAngularVelocity(bodies[i], (i % 2 ? 1 : -1) * .12);
      });
    });

    M.Events.on(engine, 'collisionStart', function (e) {
      if (!window.Sound) return;
      e.pairs.forEach(function (p) {
        var speed = Math.hypot(p.bodyA.velocity.x - p.bodyB.velocity.x, p.bodyA.velocity.y - p.bodyB.velocity.y), b = p.bodyA.isStatic ? p.bodyB : p.bodyA, idx = bodies.indexOf(b.parent);
        if (speed > 1.6 && idx >= 0) Sound.knock(speed, pills[idx].offsetWidth);
      });
    });
    launch = function (tremble) {
      wake();
      if (tremble) return bodies.forEach(function (b, i) { M.Body.setVelocity(b, { x: b.velocity.x + (Math.random() - .5) * 1.4, y: b.velocity.y - Math.random() * .9 }); });
      window.dispatchEvent(new Event('blast'));
      bodies.forEach(function (b, i) {
        var side = b.position.x / W - .5;
        M.Body.setVelocity(b, { x: side * 16 + ((i * 7) % 5 - 2) * 2, y: -(H < 400 ? 21 : 25) - (i * 5) % 9 });
        M.Body.setAngularVelocity(b, ((i * 3) % 7 - 3) * .07);
      });
    };

    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { before = 0; requestAnimationFrame(frame); } }).observe(pit);
    function frame(now) {
      if (!visible) return;
      var dt = before ? Math.min(33, now - before) : 16; before = now;
      M.Engine.update(engine, dt / 2); M.Engine.update(engine, dt / 2);
      bodies.forEach(function (b, i) {
        var el = pills[i];
        var x = b.position.x - sizes[i][0] / 2, y = b.position.y - sizes[i][1] / 2, turn = 'px) rotate(' + b.angle + 'rad)', s = shades[i];
        el.style.transform = 'translate(' + x + 'px,' + y + turn;
        s.up += ((held && held.bodyB === b ? 34 : 11) - s.up) * .16;           // one you pick up comes nearer, so its shadow falls further away
        s.el.style.transform = 'translate(' + (x + s.up * .66) + 'px,' + (y + s.up) + turn;
      });
      requestAnimationFrame(frame);
    }
  }
})();
