/* Work list: a picture of the site opens out of a pill beside the pointer. */
(function () {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var list = document.getElementById('workList'), box = document.getElementById('peek'), view = document.createElement('div'), links = [].slice.call(list.querySelectorAll('a'));
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, x = 0, y = 0, tx = 0, ty = 0, on = false, running = false;
  view.className = 'view'; box.append(view);                                  // the box throws the shadow, the view opens inside it
  links.forEach(function (a) { var i = new Image(); i.alt = ''; i.loading = 'lazy'; i.src = a.querySelector('.thumb').src; view.append(i); });
  function run() {
    x += (tx - x) * (still ? 1 : .14); y += (ty - y) * (still ? 1 : .14);
    box.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    if (on || Math.abs(tx - x) + Math.abs(ty - y) > .5) requestAnimationFrame(run); else running = false;
  }
  list.addEventListener('pointermove', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    tx = Math.min(e.clientX + 36, innerWidth - 424); ty = Math.max(12, Math.min(e.clientY - 125, innerHeight - 262));
    if (!on) { on = true; x = tx; y = ty; box.classList.add('on'); }
    [].forEach.call(view.children, function (im, i) { im.classList.toggle('on', links[i] === a); });
    if (!running) { running = true; run(); }
  });
  list.addEventListener('pointerleave', function () { on = false; box.classList.remove('on'); });
})();
