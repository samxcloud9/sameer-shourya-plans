/* The smart finder that comes with Growth, working on this page: three questions, one plan. */
(function () {
  var box = document.getElementById('finder'), plans = window.Plans, STEPS = [
    ['What should your site do first?', ['Show who we are', 'Bring in enquiries and payments', 'Look luxe and rank nearby']],
    ['Who keeps it updated after launch?', ['I will', 'You do it for me']],
    ['Do customers message you after hours?', ['All the time', 'Not really']]
  ], picks = [];

  function choose() {
    var level = picks[0], care = picks[1] === 1, late = picks[2] === 0;
    if (level === 1 && care && !late) return ['web', 'premium', 'You want enquiries and someone to look after the site. Premium includes monthly maintenance.'];
    if (level === 1 && late) return ['ai', 'bundle', 'Growth brings the enquiries in and the assistant answers the late ones.' + (care ? ' Maintenance can be added.' : '')];
    if (level === 1) return ['web', 'growth', 'Enquiries, payments and your domain, without paying for upkeep you’ll do yourself.'];
    if (level === 2) return ['web', 'premium', 'Custom design and local search setup are only in Premium.' + (late ? ' You can add the AI assistant at any time.' : '')];
    return ['web', 'essential', 'A clean start is all you need.' + (care ? ' Maintenance is billed separately.' : '') + (late ? ' You can add the AI assistant at any time.' : '')];
  }
  function show(q, options, why, focus) {
    box.replaceChildren();
    var h = document.createElement('p'); h.className = 'q'; h.textContent = q; h.tabIndex = -1;
    var o = document.createElement('div'); o.className = 'opts';
    if (why) { var w = document.createElement('p'); w.className = 'why'; w.textContent = why; o.append(w); }
    options.forEach(function (x) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (x[2] ? ' main' : ''); b.textContent = x[0];
      b.addEventListener('click', x[1]); o.append(b);
    });
    box.append(h, o); box.classList.remove('step'); void box.offsetWidth; box.classList.add('step');
    if (focus) h.focus({ preventScroll: true });
  }
  function next() {
    var s = STEPS[picks.length];
    if (s) return show(s[0], s[1].map(function (t, i) { return [t, function () { picks.push(i); next(); }]; }), '', true);
    var r = choose(); plans.swap(r[0], r[1]);
    show('Go with ' + plans.find(r[0], r[1]).name + '.', [['Start again', begin]], r[2], true);
  }
  function begin() { picks = []; next(); }
  show('Not sure which one?', [['Find my plan in 3 questions', begin, true]]);
  box.classList.remove('step');
})();
