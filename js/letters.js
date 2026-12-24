/* Big letters thin out under the pointer, hop, and ring like strings when sound is on. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function split(node, out) {
    [].slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 1) { if (n.childNodes.length) split(n, out); return; }
      var piece = document.createDocumentFragment();
      n.textContent.split('').forEach(function (c) {
        if (!c.trim()) { piece.append(c); return; }
        var s = document.createElement('span'); s.className = 'k'; s.textContent = c;
        out.push({ el: s, now: 800 }); piece.append(s);
      });
      n.replaceWith(piece);
    });
    return out;
  }

  function press(area, text, active) {
    var letters = split(text, []), px = 0, py = 0, over = false, busy = false, rest;
    function measure() {
      letters.forEach(function (l) { l.el.style.fontWeight = ''; l.now = 800; });
      rest = letters.map(function (l) { var r = l.el.getBoundingClientRect(), b = text.getBoundingClientRect(); return [r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top]; });
    }
    function frame() {
      var b = text.getBoundingClientRect(), reach = parseFloat(getComputedStyle(text).fontSize) * 1.5, moving = false;
      letters.forEach(function (l, i) {
        var d = Math.hypot(b.left + rest[i][0] - px, b.top + rest[i][1] - py), near = over && active() ? Math.max(0, 1 - d / reach) : 0;
        if (near > .62 && !l.rung) {
          l.rung = true; if (window.Sound) Sound.letter(i);
          l.el.animate([{ transform: 'none' }, { transform: 'translateY(-.09em)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.19,1,.22,1)' });
        } else if (near < .5) l.rung = false;
        var goal = 800 - 560 * near * near * (3 - 2 * near), gap = goal - l.now;
        if (Math.abs(gap) > 1) { l.now += gap * .14; l.el.style.fontWeight = Math.round(l.now); moving = true; }
      });
      window.dispatchEvent(new Event('letters'));
      busy = moving; if (moving) requestAnimationFrame(frame);
    }
    function wake() { if (!rest) measure(); if (!busy) { busy = true; requestAnimationFrame(frame); } }
    area.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; over = true; wake(); }, { passive: true });
    area.addEventListener('pointerleave', function () { over = false; wake(); });
    window.addEventListener('resize', function () { rest = null; });
  }

  document.fonts.ready.then(function () {
    var h = document.getElementById('heroH'), mark = document.querySelector('.mark');
    press(document.querySelector('.hero-in'), h, function () { return window.scrollY < 40; });
    press(mark, mark, function () { return true; });
    window.dispatchEvent(new Event('resize')); // split letters lose their kerning, so fit the name again
  });
})();
