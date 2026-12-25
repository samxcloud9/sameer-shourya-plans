/* The smart finder that comes with Growth, working on this page: three questions, one plan. All steps lie in the same place, as tall as the tallest, so nothing below them ever moves. */
(function () {
  var box = document.getElementById('finder'), stage = document.getElementById('content'), plans = window.Plans, STEPS = [
    ['What should your site do first?', ['Show who we are', 'Bring in enquiries and payments', 'Look luxe and rank nearby']],
    ['Who keeps it updated after launch?', ['I will', 'You do it for me']],
    ['Do customers message you after hours?', ['All the time', 'Not really']]
  ], OPEN = [.1, .3, .55, .8, 1], picks = [], panes = [], top = 0, end = 0;

  function choose(p) {
    var level = p[0], care = p[1] === 1, late = p[2] === 0;
    if (level === 1 && care && !late) return ['web', 'premium', 'You want enquiries and someone to look after the site. Premium includes monthly maintenance.'];
    if (level === 1 && late) return ['ai', 'bundle', 'Growth brings the enquiries in and the assistant answers the late ones.' + (care ? ' Maintenance can be added.' : '')];
    if (level === 1) return ['web', 'growth', 'Enquiries, payments and your domain, without paying for upkeep you’ll do yourself.'];
    if (level === 2) return ['web', 'premium', 'Custom design and local search setup are only in Premium.' + (late ? ' You can add the AI assistant at any time.' : '')];
    return ['web', 'essential', 'A clean start is all you need.' + (care ? ' Maintenance is billed separately.' : '') + (late ? ' You can add the AI assistant at any time.' : '')];
  }
  function make(tag, name, text) { var e = document.createElement(tag); e.className = name; if (text) e.textContent = text; return e; }
  function pane(q, options, why) {
    var p = make('div', 'pane'), h = make('p', 'q', q), o = make('div', 'opts'); h.tabIndex = -1;
    if (why) o.append(make('p', 'why', why));
    options.forEach(function (x, i) {
      var b = make('button', 'chip' + (x[2] ? ' main' : ''), x[0]); b.type = 'button'; b.style.setProperty('--i', i);
      b.addEventListener('click', x[1]); o.append(b);
    });
    p.append(h, o); room.append(p); return p;
  }
  /* the seam under the questions opens a little further with every answer */
  function go(n, focus) {
    panes.forEach(function (p, i) { p.className = 'pane' + (i === n ? ' on' : i < n ? ' was' : ''); p.inert = i !== n; });
    beam.style.transform = 'scaleX(' + OPEN[n] + ')';
    if (focus) panes[n].firstChild.focus({ preventScroll: true });
  }
  function answer(step, i) {
    picks[step] = i;
    if (window.Flight && Flight.pulse) Flight.pulse(.3);
    if (step < 2) return go(step + 2, true);
    var r = choose(picks), last = panes[4];
    var say = 'Go with ' + plans.find(r[0], r[1]).name + '.'; if (window.Glyphs) Glyphs.set(last.firstChild, say); else last.firstChild.textContent = say;
    last.querySelector('.why').textContent = r[2];
    plans.swap(r[0], r[1]); go(4, true);
    if (end > Tick.y + Tick.H && Math.abs(top - Tick.y) > 60) Scroll.to(top, 1.6);
  }
  function begin() { go(1, true); }

  var beam = make('i', 'beam'), room = make('div', 'panes'); box.append(make('i', 'seam'), make('i', 'seam'), beam, room);
  panes.push(pane('Not sure which one?', [['Find my plan in 3 questions', begin, true]]));
  STEPS.forEach(function (s, n) { panes.push(pane(s[0], s[1].map(function (t, i) { return [t, function () { answer(n, i); }]; }))); });
  /* the longest advice there is keeps the room */
  var longest = ''; for (var c = 0; c < 12; c++) { var w = choose([c >> 2, c >> 1 & 1, c & 1])[2]; if (w.length > longest.length) longest = w; }
  panes.push(pane('Go with ' + plans.find('web', 'essential').name + '.', [['Start again', begin]], longest));
  var why = panes[4].querySelector('.why'); why.id = 'why'; panes[4].firstChild.setAttribute('aria-describedby', 'why');
  var ghost = panes[4].cloneNode(true); ghost.className = 'pane'; ghost.inert = true; ghost.setAttribute('aria-hidden', 'true'); ghost.querySelector('.why').removeAttribute('id'); room.append(ghost);
  Tick.measure(function () { var b = Tick.box(stage); top = Tick.box(box.offsetParent).y + box.offsetTop - (Tick.W > 900 ? 84 : 64); end = b.y + b.h; });
  go(0);
})();
