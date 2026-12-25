/* The hull: arrival, pointer, rail and nav. Each part sleeps when it has nothing to do. */
(function () {
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); };

  /* ---------- arrival: the count stands on the seam, first in the ship's digits, near the end in ours ---------- */
  var alien = $('lnum'), plain = $('lnumPlain'), seam = $('loadSeam'), was = -1;
  function count() {
    var v = +alien.textContent || 0, k; if (v === was) return; was = v;
    k = Tick.smooth((v - 74) / 16); plain.textContent = alien.textContent;
    alien.style.opacity = 1 - k; plain.style.opacity = k;
    seam.style.transform = 'scaleX(' + (.03 + v / 103).toFixed(3) + ')';
  }
  if (!Tick.reduce) { Tick.add(count, 95); window.addEventListener('hero-ready', function () { count(); Tick.remove(count); }, { once: true }); }

  /* ---------- pointer: always exactly under your hand; only its turning and stretching trail behind ---------- */
  if (!Tick.touch && !Tick.reduce && matchMedia('(hover:hover) and (pointer:fine)').matches) (function () {
    var drop = $('cur').children[0], iris = $('cur').children[1], on = false, still = false, slow = 0, met = null;
    var lx = 0, ly = 0, vx = 0, vy = 0, turn = 0, run = 0, open = 0, seen = 0, press = 0, over = 0, show = 1, down = 0;
    document.addEventListener('pointerover', function (e) {
      var t = e.target; if (!t.closest) return;
      show = t.closest('input,textarea') ? 0 : 1; over = show && t.closest('a,button,label') ? 1 : 0; still = false;
    }, { passive: true });
    window.addEventListener('pointerdown', function () { down = 1; still = false; }, { passive: true });
    window.addEventListener('pointerup', function () { down = 0; still = false; }, { passive: true });
    Tick.add(function (dt) {
      /* a late pointer is worse than a plain one: when the machine can't keep up, the real cursor comes back */
      slow = Tick.damp(slow, dt > .03 ? 1 : 0, .8);
      var x = Tick.px, y = Tick.py, want, sp, a, k, back;
      if (Tick.pointer && met === null) met = x + y;                  // it wakes with your first real movement
      want = Tick.pointer && (met === true || (met !== x + y && (met = true))) && slow < (on ? .6 : .25);
      if (want !== on) { on = want; root.classList.toggle('has-cur', on); lx = x; ly = y; vx = vy = 0; still = false; }
      if (!on || (still && x === lx && y === ly)) return;
      vx = Tick.damp(vx, (x - lx) / dt, 16); vy = Tick.damp(vy, (y - ly) / dt, 16); lx = x; ly = y;
      sp = Math.sqrt(vx * vx + vy * vy);
      a = (sp > 80 ? Math.atan2(vy, vx) : 0) - turn; a -= Math.PI * Math.round(a / Math.PI); // a lens looks the same from both ends, so it never turns the long way
      turn += a * (1 - Math.exp(-(sp > 80 ? 16 : 5) * dt));
      run = Tick.damp(run, Math.min(1, sp / 2400), 12); open = Tick.damp(open, over, 10); seen = Tick.damp(seen, show, 14); press = Tick.damp(press, down, 16);
      back = sp > 1 ? run * 20 / sp : 0;
      drop.style.transform = 'translate3d(' + (x - vx * back).toFixed(1) + 'px,' + (y - vy * back).toFixed(1) + 'px,0) rotate(' + turn.toFixed(3) + 'rad) scale(' + ((1 + 1.5 * run) * (1 + .6 * open)).toFixed(3) + ',' + ((1 - .4 * run) * (1 - .9 * open)).toFixed(3) + ')';
      drop.style.opacity = (seen * (1 - open)).toFixed(3);
      k = (.3 + .7 * open) * (1 - .2 * press);
      iris.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + k.toFixed(3) + ',' + (k * (.1 + .9 * open)).toFixed(3) + ')';
      iris.style.opacity = (seen * open).toFixed(3);
      still = run < .002 && Math.abs(a) < .002 && Math.abs(open - over) < .003 && Math.abs(seen - show) < .003 && Math.abs(press - down) < .003;
    }, 90);
  })();

  /* ---------- rail: main.js moves the bead; the section's name travels beside it and never leaves the seam ---------- */
  var name = $('railName'), wide = matchMedia('(min-width:1101px) and (hover:hover) and (pointer:fine)'), page = 1, at = -1, shown = false;
  Tick.measure(function () { shown = wide.matches; page = Math.max(1, root.scrollHeight - Tick.H); at = -1; });
  Tick.add(function () {
    if (!shown || Tick.y === at) return; at = Tick.y;
    var p = Tick.clamp(at / page);
    name.style.transform = 'translate3d(0,calc(' + (p * 80).toFixed(2) + 'vh - ' + (p * 100).toFixed(1) + '%),0)';
  }, 21);

  /* ---------- phones: the sound button steps aside while a form passes under it ---------- */
  var sound = $('sound'), forms = [$('askform'), $('bizForm')], fy = [], fh = [], sy = -1, narrow = matchMedia('(max-width:900px)'), small = false, away = false;
  Tick.measure(function () { small = narrow.matches; forms.forEach(function (f, i) { var b = f ? Tick.box(f) : null; fy[i] = b ? b.y : -1e6; fh[i] = b ? b.h : 0; }); sy = -1; });
  Tick.add(function () {
    if (Tick.y === sy || !sound) return; sy = Tick.y;
    var hit = false, foot = sy + Tick.H, i;
    if (small) for (i = 0; i < fy.length; i++) if (fy[i] < foot - 4 && fy[i] + fh[i] > foot - 74) hit = true;
    if (hit !== away) { away = hit; sound.classList.toggle('yield', hit); }
  }, 21);

  /* ---------- where you are ---------- */
  var links = [].slice.call(document.querySelectorAll('.navlinks .slit'));
  window.addEventListener('section', function (e) {
    links.forEach(function (a) { if (a.getAttribute('href') === '#' + e.detail.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (shown && !Tick.reduce && name.animate) name.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1500, easing: 'cubic-bezier(.16,1,.3,1)' });
  });
  /* short names stand large in the dock, long ones take two lines */
  window.addEventListener('world', function (e) { $('dock').classList.toggle('long', !!e.detail && String(e.detail.name).length > 12); });
})();
