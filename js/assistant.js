/* The assistant demo. Scripted, runs in the browser, and quotes the same prices as the plans above it in the page. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, plans = window.Plans;
  var log = $('log'), form = $('askform'), input = $('askin'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var asked = [], wants = '', queue = Promise.resolve(), said = {};
  function rs(tab, id) { return '₹' + plans.fmt(plans.find(tab, id).price); }
  var E = rs('web', 'essential'), G = rs('web', 'growth'), P = rs('web', 'premium'), A = rs('ai', 'assistant'), B = rs('ai', 'bundle');

  /* First match wins, so the narrower topics come first. */
  var TOPICS = [
    [/kitn|kitna|kya hai|chahiye|lagega|paisa/, 'Website prices', 'Website ' + E + ' se shuru hoti hai. Growth ' + G + ' ka hai aur Premium ' + P + ' ka. Sab one-time, koi monthly surprise nahi.'],
    [/gst|tax/, 'GST', 'Prices exclude GST where it applies.'],
    [/razorpay|online pay|accept pay|take pay|checkout/, 'Online payments', 'Yes. Secure online payments come with Growth (' + G + ') and Premium (' + P + '). The gateway’s small fee on each payment goes straight from your own account.', 'Growth'],
    [/advance|instal|deposit|upfront|50%|how do i pay|half/, 'Payment terms', '50% to start the work and 50% when the website goes live.'],
    [/how long|how soon|days|weeks|when|fast|time/, 'Timeline', 'Days, not months. Send your logo, your services, prices and a few photos, review the first design, then go live.'],
    [/domain|hosting|mainten|update/, 'Domain and maintenance', 'Essential: both billed separately. Growth: domain included, and you can add maintenance. Premium: both included.'],
    [/upgrade|later|switch|change plan|move/, 'Moving up a plan', 'Yes, you can move to a higher plan or add the AI assistant at any time.'],
    [/seo|google|search|rank|found/, 'Being found on Google', 'Google Business Profile setup comes with Growth. Local search setup, so nearby customers find you, comes with Premium at ' + P + '.', 'Premium'],
    [/whatsapp|\bai\b|bot|assistant|automat|24|night/, 'AI assistant', 'It answers questions about your services and prices on WhatsApp at any hour, collects each customer’s details and hands serious enquiries to you. From ' + A + ', or from ' + B + ' with a Growth website.', 'AI assistant'],
    [/essential|basic|simple|cheap/, 'Essential plan', 'Essential is ' + E + ': home, services, about and contact pages, an enquiry form that emails you, and WhatsApp, call and Maps buttons.', 'Essential'],
    [/growth|lead|enquir/, 'Growth plan', 'Growth is ' + G + '. It adds a page for each service, a smart finder, online payments, your domain, and every enquiry saved to a Google Sheet.', 'Growth'],
    [/premium|lux|animat|best/, 'Premium plan', 'Premium is ' + P + ': custom design with smooth animations, blog and FAQ pages, local search setup, and maintenance included.', 'Premium'],
    [/price|cost|how much|charge|rate|budget|₹|rs/, 'Website prices', 'Websites are a one-time price: Essential ' + E + ', Growth ' + G + ', Premium ' + P + '. The AI assistant starts from ' + A + '.'],
    [/work|portfolio|example|made|built/, 'Past work', 'You scrolled through some of it at the top. The full list is under Recent work, and every one opens.'],
    [/call|phone|email|contact|human|person|talk|sameer/, 'Talking to Sameer', 'Sameer is on 9204171707, or sameershourya22@gmail.com. The button on the enquiry card sends him this chat.'],
    [/^(hi|hello|hey|namaste|hii+)\b/, '', 'Hello! Ask me about prices, timing, payments or the WhatsApp assistant.']
  ];
  var LOST = 'I only know Sameer’s plans, prices and process, so I won’t guess. Send him this chat from the enquiry card and he can answer.';

  /* the rest of the ship, if it is aboard */
  function pulse(k) { if (window.Flight && Flight.pulse) Flight.pulse(k); }
  function speak(text) { if (window.Sound && Sound.on && Sound.speak) Sound.speak(text); }
  function tell(el, text) { if (window.Glyphs && Glyphs.set) Glyphs.set(el, text, { by: 'word', now: true }); else el.textContent = text; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }
  function clock() { return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'; }

  /* ---------- the conversation ---------- */
  var glide = { duration: 1150, easing: 'cubic-bezier(.16,1,.3,1)', composite: 'add' };
  function line(cls) { var p = document.createElement('p'); p.className = 'msg ' + cls; return p; }
  /* puts a line at the foot of the log, in place of another if given; everything above glides up to make room.
     Two reads per message, inside a contained box, never in a frame. */
  function place(p, out) {
    var above = out ? out.previousElementSibling : log.lastElementChild, from = above ? above.offsetTop - log.scrollTop : 0, c = log.children, by, i;
    if (out) out.remove();
    log.append(p); log.scrollTop = 1e7;
    if (reduce || !above || !p.animate) return;
    by = from - (above.offsetTop - log.scrollTop); if (!by) return;
    for (i = Math.max(0, c.length - 10); i < c.length - 1; i++) c[i].animate([{ transform: 'translateY(' + by + 'px)' }, { transform: 'translateY(0)' }], glide);
  }
  /* Screen readers get the sentence once, in plain English; the visible copy may arrive in the ship's own script first. */
  function utter(p, text) {
    var sr = document.createElement('span'), say = document.createElement('span');
    sr.className = 'sr'; say.className = 'say'; say.setAttribute('aria-hidden', 'true'); sr.textContent = say.textContent = text;
    p.replaceChildren(sr, say); return say;
  }
  function answer(text, out) { var p = line('bot'), say = utter(p, text); place(p, out); tell(say, text); speak(text); }
  function question(text) {
    var p = line('you'); p.textContent = text; place(p);
    if (!reduce && p.animate) p.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 1000, easing: glide.easing });
  }
  /* while it thinks, it turns your own first letters over in its script */
  function think(text) {
    var p = line('bot wait'), signs = ((text.toLowerCase().match(/[a-z0-9]/g) || []).join('') + 'sam').slice(0, 3);
    p.setAttribute('aria-hidden', 'true');
    signs.split('').forEach(function (s, n) { var i = document.createElement('i'); i.className = 'xeno'; i.textContent = s; i.style.setProperty('--n', n); p.append(i); });
    place(p); return p;
  }

  /* ---------- the enquiry it writes for the owner ---------- */
  function set(id, value, order) {
    if (said[id] === value) return; said[id] = value;
    wait(order * 170).then(function () { var d = $(id), row = d.parentNode; tell(d, value); row.className = row.className === 'lit' ? 'lit again' : 'lit'; });
  }

  function ask(text) {
    question(text); pulse(.4);
    queue = queue.then(function () { return wait(450); }).then(function () {
      var signs = think(text); pulse(.14);
      return wait(750).then(function () { pulse(.2); return wait(700); }).then(function () {
        var t = text.toLowerCase(), hit = TOPICS.filter(function (x) { return x[0].test(t); })[0];
        answer(hit ? hit[2] : LOST, signs);
        if (hit && hit[1] && asked.indexOf(hit[1]) < 0) asked.push(hit[1]);
        if (!hit) asked.push('“' + text.slice(0, 80) + '”');
        if (hit && hit[3]) wants = hit[3];
        set('sTime', clock(), 0);
        set('sAsk', asked.join(', ') || 'Just said hello', 1);
        set('sWant', wants || 'Not said yet', 2);
        set('sNext', hit ? 'Follow up with a quote' : 'Needs a reply from you', 3);
        $('sSend').href = 'mailto:sameershourya22@gmail.com?subject=' + encodeURIComponent('Enquiry from your website') +
          '&body=' + encodeURIComponent('Hi Sameer,\n\nI asked about: ' + (asked.join(', ') || 'your plans') + (wants ? '\nInterested in: ' + wants : '') + '\n\nMy business: ');
        $('sSend').classList.remove('dark'); // there is something to send now: the lens lights up
      });
    });
  }
  [].forEach.call($('chips').children, function (b) { b.dataset.q = b.textContent; });
  $('chips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { b.classList.add('asked'); ask(b.dataset.q); } });
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value.trim(); if (v) { input.value = ''; ask(v); } else input.focus(); });

  /* it greets you when you first come near */
  var hello = log.querySelector('.msg'), greeting = hello.textContent, say = utter(hello, greeting);
  if (!reduce && window.IntersectionObserver) new IntersectionObserver(function (es, io) {
    if (es[0].isIntersecting) { io.disconnect(); if (log.children.length === 1) { tell(say, greeting); speak(greeting); } }
  }, { threshold: .01 }).observe(hello);

  /* the wheel belongs to the page until the conversation is long enough to scroll */
  function hold() { log.toggleAttribute('data-lenis-prevent', log.scrollHeight > log.clientHeight + 2); }
  Tick.measure(hold); new MutationObserver(hold).observe(log, { childList: true });
})();
