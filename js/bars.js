/* The bars: the header, the button at the foot of a phone, and the phone's own bars, which take the colour of the section they touch. */
(function () {
  var T = window.Tick, root = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var nav = $('nav'), sound = $('sound'), mcta = $('mcta'), links = nav.querySelector('.navlinks'), meta = document.querySelector('meta[name=theme-color]'), small = matchMedia('(max-width:760px),(max-height:500px) and (pointer:coarse)'), apple = /iP(hone|ad|od)/.test(navigator.userAgent);
  var secs = [], own = [], end = 1e9, begin = 1e9, last = 0, down = true, mark = 0, colour = '', lead = getComputedStyle(root).getPropertyValue('--lead').trim(), typing = false, was = {};
  /* on a phone or a tablet the sound switch sits in the header and leaves with it, instead of floating over what you read */
  function seat() { if (!sound) return; if (small.matches || T.touch) links.insertBefore(sound, links.querySelector('.btn')); else document.body.insertBefore(sound, $('peek')); }
  seat(); if (small.addEventListener) small.addEventListener('change', seat);

  T.measure(function () {
    secs = [].map.call(document.querySelectorAll('[data-sec]'), function (s) { var b = T.box(s); return { el: s, a: b.y, b: b.y + b.h, c: getComputedStyle(s).backgroundColor, band: s.classList.contains('field'), light: s.dataset.theme === 'light' || s.classList.contains('field') }; });
    own = ['plans', 'ask', 'magic'].map($).concat(document.querySelector('.field'), document.querySelector('.foot')).map(function (s) { var b = T.box(s); return [b.y, b.y + b.h]; });     // these have buttons of their own
    begin = T.box($('stmt')).y; end = root.scrollHeight - innerHeight;
  });
  function flag(el, name, yes) { var k = el.id + name; if (was[k] !== yes) { was[k] = yes; el.classList.toggle(name, yes); } }
  function under(y) { for (var i = secs.length; i--;) if (y >= secs[i].a) return secs[i]; return secs[0]; }

  T.add(function () {
    var y = T.clamp(T.y, 0, end), reel = root.classList.contains('in-reel'), s = under(y + 28), c;
    if (small.matches) {                                                        // a change of mind, not a tremble: a few pixels down hide it, a real turn upwards brings it back
      if (down) { mark = Math.max(mark, y); if (y < mark - 34) { down = false; mark = y; } } else { mark = Math.min(mark, y); if (y > mark + 10) { down = true; mark = y; } }
      flag(nav, 'hide', (down && y > 24) || reel || typing);
      flag(mcta, 'show', !down && !typing && y > begin - T.H / 2 && !own.some(function (o) { return o[0] < y + T.H && o[1] > y; }));
    } else if (y !== last || reel) { flag(nav, 'hide', (y > last && y > T.H * .9) || reel); flag(mcta, 'show', false); }
    last = y; flag(nav, 'solid', y > 40);
    if (sound) flag(sound, 'tight', y > (small.matches ? 40 : T.H * .4) || (T.touch && !small.matches && T.W < 960));                  // it says what it does on the first screen, then shrinks to its bars
    if (!s) return;
    c = !root.classList.contains('loaded') ? lead : reel && root.dataset.top ? root.dataset.top : s.band ? s.el.style.getPropertyValue('--band') || s.c : s.c;
    if (c !== colour) {
      colour = c; if (!reel) { nav.dataset.on = s.light ? 'light' : 'dark'; nav.style.setProperty('--bar', c); }
      if (T.touch) { meta.content = c; if (apple) document.body.style.backgroundColor = c; }  // the address bar; and on iPhones the strip round the notch and past the end of the page
    }
  }, 52);

  /* with the keyboard up there is no room for bars */
  document.addEventListener('focusin', function (e) { typing = small.matches && e.target.matches('input'); });
  document.addEventListener('focusout', function () { typing = false; });
  document.addEventListener('touchstart', function () {}, { passive: true });              // without this, iPhones never show a pressed state
})();
