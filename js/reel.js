/* The pill in the headline is a window. Scrolling opens it to full screen, then each site opens out of the last. */
(function () {
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hero = document.querySelector('.hero'), stage = hero.querySelector('.hero-in'), oval = document.getElementById('oval');
  var reel = document.getElementById('reel'), shots = [].slice.call(reel.children), dock = document.getElementById('dock');
  var names = dock.querySelector('.names'), strip = names.firstElementChild, labels = [].slice.call(strip.children);
  var START = 1.2, small = matchMedia('(max-width:760px)'), step, last = -1, intro = 0;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function size() {
    step = small.matches ? .7 : .85;
    hero.style.setProperty('--reel', reduce ? 1 : (1 + START + step * (shots.length - 1) + .35).toFixed(2));
    last = -1; draw();
  }

  /* Show shot i through a rounded window at x, y, w, h; the picture always fills the window. */
  function look(i, x, y, w, h, r, zoom, W, H) {
    var s = shots[i], img = s.querySelector('img');
    s.style.visibility = 'visible';
    s.style.clipPath = 'inset(' + y + 'px ' + (W - x - w) + 'px ' + (H - y - h) + 'px ' + x + 'px round ' + r + 'px)';
    img.style.transform = 'translate(' + (x + w / 2 - W / 2) + 'px,' + (y + h / 2 - H / 2) + 'px) scale(' + Math.max(w / W, h / H) * zoom + ')';
  }

  function draw() {
    var W = stage.clientWidth, H = stage.clientHeight, box = stage.getBoundingClientRect();
    var s = reduce ? 0 : Math.max(0, -hero.getBoundingClientRect().top / H), end = START + step * (shots.length - 1) + .35;
    if (s > end + 1) return;
    var opened = shots.map(function (_, i) {
      return i ? ease(clamp((s - START - (i - 1) * step) / (step * .78))) : ease(clamp((s - .06) / .9));
    });
    if (!reduce) oval.style.setProperty('--ow', (small.matches ? .92 : 1.4) + opened[0] * (small.matches ? .1 : .8) + 'em');
    var o = oval.getBoundingClientRect(), rim = Math.max(3, o.height * .05), top = 0;
    opened.forEach(function (k, i) { if (k > .5) top = i; });

    shots.forEach(function (shot, i) {
      var k = opened[i];
      if ((i && k <= 0) || opened[i + 1] >= 1) { shot.style.visibility = 'hidden'; return; }
      var zoom = 1 + .14 * (opened[i + 1] || 0);
      if (i) {
        var w = W * k, h = H * Math.pow(k, 1.7);
        look(i, (W - w) / 2, (H - h) / 2, w, h, h / 2 * (1 - Math.pow(k, 5)), zoom, W, H);
      } else {
        var ow = (o.width - rim * 2) * intro, oh = o.height - rim * 2, ox = o.left - box.left + rim, oy = o.top - box.top + rim;
        var ww = mix(ow, W, k), hh = mix(oh, H, k);
        look(0, mix(ox, 0, k), mix(oy, 0, k), ww, hh, hh / 2 * (1 - Math.pow(k, 5)), zoom, W, H);
      }
    });

    var inside = s > .62 && s < end + .25;
    root.classList.toggle('in-reel', inside);
    dock.classList.toggle('on', s > .8 && s < end + .1);
    if (top !== last) {
      last = top;
      strip.style.transform = 'translateY(' + -top * 36 + 'px)';
      names.style.width = labels[top].offsetWidth + 'px';
      dock.href = shots[top].dataset.url;
      dock.setAttribute('aria-label', 'Open ' + labels[top].textContent + ' in a new tab');
    }
  }

  window.addEventListener('scroll', draw, { passive: true });
  window.addEventListener('resize', size);
  window.addEventListener('letters', draw);
  if (document.fonts) document.fonts.ready.then(size);
  size();

  /* After the loader: the window slides open inside the lime pill. */
  function ready() {
    var picture = shots[0].querySelector('img');
    var open = function () {
      reel.classList.add('on');
      if (reduce) { intro = 1; draw(); return; }
      var t0 = performance.now();
      (function f(now) {
        intro = 1 - Math.pow(1 - clamp((now - t0) / 1100), 4); draw();
        if (intro < 1) requestAnimationFrame(f);
      })(t0);
    };
    setTimeout(function () { picture.decode ? picture.decode().then(open, open) : open(); }, reduce ? 0 : 1300);
  }
  if (root.classList.contains('loaded')) ready(); else window.addEventListener('hero-ready', ready, { once: true });
})();
