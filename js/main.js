/* Content, plans and page mechanics. The craft, script, sound and orrery live in their own files. */
(function () {
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function voice(el, text) { if (window.Glyphs) Glyphs.set(el, text); else el.textContent = text; }

  /* ---------- data ---------- */
  var Y = function (t) { return { t: t, ok: true }; }, N = function (t) { return { t: t, ok: false }; };
  var AI_NOTE = 'The final AI price is fixed once we agree the scope together, based on your business, languages and enquiry volume.';
  var DATA = {
    web: [
      { id: 'essential', tag: 'Simple start', name: 'Essential', blurb: 'A clean, simple start online.', from: '', price: 8000, lead: 'What you get', note: 'Domain and maintenance billed separately.',
        features: [Y('Mobile-friendly website: home, services, about and contact'), Y('Enquiry form that emails every new enquiry to you'), Y('WhatsApp, click-to-call and Google Maps buttons'), Y('Matches your brand colours and logo'), Y('Standard SSL security'), N('Domain and maintenance billed separately')] },
      { id: 'growth', tag: 'Recommended', name: 'Growth', blurb: 'Built to turn visitors into customers.', from: '', price: 14000, lead: 'Everything in Essential, plus', note: 'Domain included. Monthly maintenance can be added.',
        features: [Y('A page for each service or product you offer'), Y('Smart finder: visitors answer a few questions and see what fits them'), Y('Every enquiry saved to a Google Sheet, so no lead is lost'), Y('Secure online payments'), Y('Built to handle high traffic in your busiest season'), Y('Domain name included'), Y('Google Business Profile setup'), N('Monthly maintenance not included')] },
      { id: 'premium', tag: 'The complete package', name: 'Premium', blurb: 'The complete, luxe experience.', from: '', price: 20000, lead: 'Everything in Growth, plus', note: 'Domain and monthly maintenance both included.',
        features: [Y('Premium custom design with a luxe look and smooth animations'), Y('Customer success stories section (shared with their permission)'), Y('FAQ and blog pages to answer common customer questions'), Y('Local search (SEO) setup so nearby customers find you'), Y('Monthly maintenance and updates included'), Y('Priority support')] }
    ],
    ai: [
      { id: 'assistant', tag: 'Add-on', name: 'AI assistant', blurb: 'Answers your customers on WhatsApp at any hour.', from: 'From', price: 25000, lead: 'What you get', note: AI_NOTE,
        features: [Y('WhatsApp assistant that answers questions on your services, prices and process'), Y('Collects each customer\u2019s details'), Y('Hands serious enquiries to you or your team'), Y('Lead tracker with follow-up reminders and a daily summary')] },
      { id: 'bundle', tag: 'Best value', name: 'Bundle', blurb: 'Growth website plus the AI assistant.', from: 'From', price: 38000, lead: 'Set up to work together', note: AI_NOTE,
        features: [Y('Everything in the Growth website plan'), Y('The AI enquiry assistant on WhatsApp'), Y('Website and WhatsApp enquiries land in one lead tracker'), Y('Follow-up reminders and a daily summary')] }
    ]
  };
  var ROWS = [
    ['Mobile-friendly website in your brand style', 1, 1, 1], ['Pages', '5 core pages', 'Plus a page per service', 'Plus FAQ and blog'],
    ['Smart finder for visitors', 0, 1, 1], ['Enquiries saved to a Google Sheet', 0, 1, 1], ['Secure online payments', 0, 1, 1],
    ['Domain name', 'Billed separately', 'Included', 'Included'], ['Monthly maintenance', 'Billed separately', 'Not included', 'Included'],
    ['Google Business Profile setup', 0, 1, 1], ['Premium, luxe custom design', 0, 0, 1], ['Local search (SEO) setup', 0, 0, 1], ['Priority support', 0, 0, 1]
  ];
  var WORK = [
    ['Café one-pager', 'https://cafe-site-unbranded.vercel.app/', 'cafe-site-unbranded.vercel.app', 'cafe'],
    ['Commons Festival Night', 'https://commons-festival-night.vercel.app/', 'commons-festival-night.vercel.app', 'commons'],
    ['Mira Skin Concept', 'https://mira-skin-concept.vercel.app/', 'mira-skin-concept.vercel.app', 'mira'],
    ['Eksaath', 'https://eksaath-mauve.vercel.app/', 'eksaath-mauve.vercel.app', 'eksaath'],
    ['Melthouse', 'https://melthouse.vercel.app/', 'melthouse.vercel.app', 'melthouse'],
    ['NOSPL', 'https://nospl-site.vercel.app/', 'nospl-site.vercel.app', 'nospl'],
    ['Sovran: The Descent', 'https://sovran-descent.vercel.app/', 'sovran-descent.vercel.app', 'sovran']
  ];

  /* ---------- static fills ---------- */
  $('cmpBody').innerHTML = ROWS.map(function (r) {
    var c = function (v) { return v === 1 ? '<td class="yes">Yes</td>' : v === 0 ? '<td class="no">No</td>' : '<td>' + esc(v) + '</td>'; };
    return '<tr><th scope="row">' + esc(r[0]) + '</th>' + c(r[1]) + c(r[2]) + c(r[3]) + '</tr>';
  }).join('');
  $('workList').innerHTML = WORK.map(function (w, i) {
    return '<li style="--i:' + i + '"><a href="' + w[1] + '" target="_blank" rel="noopener noreferrer" data-world="' + w[3] + '"><img class="thumb" src="img/' + w[3] + '-small.webp" alt="" loading="lazy" width="800" height="500"><span class="t voice">' + esc(w[0]) + '</span><span class="d">' + esc(w[2]) + '<span class="sr"> (opens in a new tab)</span></span></a></li>';
  }).join('');

  /* the eye that opens the comparison */
  $('sw').addEventListener('click', function () {
    var on = $('sw').getAttribute('aria-checked') !== 'true';
    $('sw').setAttribute('aria-checked', String(on)); $('cmp').classList.toggle('open', on);
    setTimeout(Tick.remeasure, 1150);
  });

  /* ---------- plans ---------- */
  var state = { tab: 'web', plan: { web: 'growth', ai: 'bundle' } }, shownPrice = 0, t1, t2, raf;
  function idxOf(tab, id) { for (var i = 0; i < DATA[tab].length; i++) if (DATA[tab][i].id === id) return i; return 0; }
  function moveInd(box, ind) {
    var b = box.querySelector('button[aria-selected="true"]'); if (!b) return;
    ind.style.width = b.offsetWidth + 'px';
    ind.style.transform = 'translateX(' + b.offsetLeft + 'px)';
  }
  function syncTop() {
    Array.prototype.forEach.call($('topTabs').querySelectorAll('button'), function (b) {
      var on = b.getAttribute('data-tab') === state.tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
    moveInd($('topTabs'), $('topInd'));
  }
  function buildPlanTabs() {
    $('planTabs').innerHTML = '<div class="ind" id="planInd" aria-hidden="true"></div>' + DATA[state.tab].map(function (p) {
      return '<button role="tab" data-plan="' + p.id + '">' + esc(p.name) + (p.tag === 'Recommended' || p.tag === 'Best value' ? '<span class="dot" aria-hidden="true"></span><span class="sr"> (' + p.tag.toLowerCase() + ')</span>' : '') + '</button>';
    }).join('');
    syncPlan();
  }
  function syncPlan() {
    Array.prototype.forEach.call($('planTabs').querySelectorAll('button'), function (b) {
      var on = b.getAttribute('data-plan') === state.plan[state.tab]; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
    moveInd($('planTabs'), $('planInd'));
  }
  function fmt(n) { return Math.round(n).toLocaleString('en-IN'); }
  function countTo(to) {
    cancelAnimationFrame(raf);
    var from = shownPrice, start = performance.now(), d = reduce ? 0 : 900;
    (function step(now) {
      var k = d ? Math.min(1, (now - start) / d) : 1, e = 1 - Math.pow(1 - k, 4);
      shownPrice = from + (to - from) * e; $('cPrice').innerHTML = '<small>₹</small>' + fmt(shownPrice);
      if (k < 1) raf = requestAnimationFrame(step);
    })(start);
  }
  function fill(p) {
    $('cTag').textContent = p.tag; voice($('cName'), p.name); $('cBlurb').textContent = p.blurb;
    $('cFrom').textContent = p.from; $('cNote').textContent = p.note; $('cLead').textContent = p.lead;
    var t = $('cCtaT'); t.textContent = 'Choose ' + p.name; t.setAttribute('data-t', 'Choose ' + p.name);
    $('cCta').href = 'mailto:sameershourya22@gmail.com?subject=' + encodeURIComponent('Going with the ' + p.name + ' plan');
    var ul = $('cFeats'); ul.classList.remove('go');
    ul.innerHTML = p.features.map(function (f, i) {
      return '<li class="' + (f.ok ? '' : 'no') + '" style="--i:' + i + '"><span>' + (f.ok ? '' : '<span class="sr">Not included: </span>') + esc(f.t) + '</span></li>';
    }).join('');
    void ul.offsetWidth; ul.classList.add('go');
    countTo(p.price);
    window.dispatchEvent(new CustomEvent('plan', { detail: { tab: state.tab, id: p.id } }));
  }
  function find(tab, id) { return DATA[tab][idxOf(tab, id)]; }
  function swap(tab, id) {
    if (tab === state.tab && id === state.plan[tab]) return;
    var changed = tab !== state.tab;
    state.tab = tab; state.plan[tab] = id;
    try { history.replaceState(null, '', '#plan-' + tab + '-' + id); } catch (e) {}
    syncTop(); if (changed) buildPlanTabs(); else syncPlan();
    clearTimeout(t1); clearTimeout(t2);
    if (reduce) { fill(find(tab, id)); return; }
    var c = $('content'); c.classList.add('shut');
    t1 = setTimeout(function () { fill(find(tab, id)); }, 650);
    t2 = setTimeout(function () { c.classList.remove('shut'); }, 900);
  }
  $('topTabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-tab]'); if (b) swap(b.getAttribute('data-tab'), state.plan[b.getAttribute('data-tab')]); });
  $('planTabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-plan]'); if (b) swap(state.tab, b.getAttribute('data-plan')); });
  function arrows(box, attr, pick) {
    box.addEventListener('keydown', function (e) {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) < 0) return;
      var bs = Array.prototype.slice.call(box.querySelectorAll('button[' + attr + ']')), i = bs.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault();
      var n = e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length;
      var v = bs[n].getAttribute(attr); pick(v);
      var nb = box.querySelector('button[' + attr + '="' + v + '"]'); if (nb) nb.focus();
    });
  }
  arrows($('topTabs'), 'data-tab', function (t) { swap(t, state.plan[t]); });
  arrows($('planTabs'), 'data-plan', function (id) { swap(state.tab, id); });
  (function () {
    var m = location.hash.match(/^#plan-(web|ai)-([a-z]+)$/);
    if (m && idxOf(m[1], m[2]) === DATA[m[1]].map(function (p) { return p.id; }).indexOf(m[2])) { state.tab = m[1]; state.plan[m[1]] = m[2]; }
  })();
  syncTop(); buildPlanTabs(); fill(find(state.tab, state.plan[state.tab]));
  window.addEventListener('resize', function () { moveInd($('topTabs'), $('topInd')); moveInd($('planTabs'), $('planInd')); });
  if (document.fonts) document.fonts.ready.then(function () { moveInd($('topTabs'), $('topInd')); moveInd($('planTabs'), $('planInd')); });

  /* ---------- reveals ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });

  /* ---------- scroll: reads come from measure(), writes happen only when something changed ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) { var id = a.getAttribute('href'); if (id.length > 1 && document.querySelector(id)) { e.preventDefault(); Scroll.to(id === '#top' ? 0 : id); } });
  });
  var nav = $('nav'), secs = [].slice.call(document.querySelectorAll('[data-sec]')), boxes = [], page = 1, here = null, wasY = 0, mcta = $('mcta'), bead = $('rail').querySelector('i');
  Tick.measure(function () { boxes = secs.map(Tick.box); page = Math.max(1, root.scrollHeight - Tick.H); here = null; });
  function flag(el, name, on) { if (el['_' + name] !== on) { el['_' + name] = on; el.classList.toggle(name, on); } }
  function seen(id) { var b = boxes[secs.indexOf($(id))]; return b.y < Tick.y + Tick.H && b.y + b.h > Tick.y; }
  Tick.add(function () {
    var y = Tick.y, k = 0;
    if (Math.abs(y - wasY) < .5 && here) return;
    flag(nav, 'hide', (y > wasY && y > Tick.H * .9) || root.classList.contains('in-world')); flag(nav, 'moved', y > 40); wasY = y;
    bead.style.transform = 'translate3d(0,' + (y / page * 100).toFixed(2) + 'vh,0)';
    boxes.forEach(function (b, i) { if (b.y < y + Tick.H / 2) k = i; });
    if (secs[k] !== here) { here = secs[k]; $('railName').textContent = here.dataset.sec; window.dispatchEvent(new CustomEvent('section', { detail: here })); }
    flag(mcta, 'show', k > 0 && !seen('ask') && !seen('plans') && !seen('name') && !seen('contact'));
  }, 20);

  /* ---------- clock and copy ---------- */
  function tick() { try { $('clock').textContent = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'; } catch (e) {} }
  tick(); setInterval(tick, 30000);
  $('copy').addEventListener('click', function () {
    var mail = 'sameershourya22@gmail.com', done = function () { $('copied').textContent = 'Copied'; setTimeout(function () { $('copied').textContent = ''; }, 1800); }, open = function () { location.href = 'mailto:' + mail; };
    if (navigator.clipboard) navigator.clipboard.writeText(mail).then(done, open); else open();
  });

  /* the name in the footer always spans the page */
  function fitMark() { var m = $('mark'); m.style.fontSize = '100px'; var w = 0; [].forEach.call(m.children, function (c) { w += c.getBoundingClientRect().width; }); m.style.fontSize = Math.floor(100 * m.clientWidth / w * .995 * 10) / 10 + 'px'; }
  Tick.measure(fitMark);

  window.Plans = { find: find, fmt: fmt, swap: swap };

  /* ---------- arrival: wait for the craft and the fonts, but never long ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    var loader = $('loader'), num = $('lnum'), from = performance.now(), ready = false, gone = false;
    function start() {
      if (gone) return; gone = true;
      root.classList.add('loaded'); window.dispatchEvent(new Event('hero-ready'));
      setTimeout(function () { loader.remove(); }, reduce ? 0 : 1600);
    }
    if (reduce) { start(); return; }
    Promise.all([document.fonts.ready, window.Flight ? Flight.ready : 0]).then(function () { ready = true; }, function () { ready = true; });
    (function count(now) {
      var t = now - from, k = Math.min(ready ? 1 : .92, 1 - Math.pow(1 - Math.min(1, t / 1200), 3)), v = Math.round(k * 100);
      num.textContent = (v < 10 ? '0' : '') + v;
      if ((ready && t > 1200) || t > 4500) setTimeout(start, 120); else requestAnimationFrame(count);
    })(from);
  });
})();
