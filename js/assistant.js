/* The assistant demo. Scripted, runs in the browser, and quotes the same prices as the plans above it in the page. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, plans = window.Plans;
  var log = $('log'), form = $('askform'), input = $('askin'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var asked = [], wants = '', queue = Promise.resolve();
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

  function add(cls, text) {
    var p = document.createElement('p'), swarm = window.Swarm && Swarm.ready(); p.className = 'msg ' + cls;
    if (cls === 'bot wait') { p.setAttribute('aria-hidden', 'true'); p.innerHTML = '<i></i><i></i><i></i>'; }
    else if (swarm && cls === 'bot') p.dataset.ms = Swarm.write(p, text);       // the swarm writes it (swarm.js)
    else p.textContent = text;
    log.append(p); size(); log.scrollTo({ top: log.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
    return p;
  }
  function set(id, value) {
    var d = $(id); if (d.textContent === value) return;
    d.textContent = value; d.classList.remove('new'); void d.offsetWidth; d.classList.add('new');
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }
  function clock() { return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'; }

  function ask(text) {
    var said = add('you', text), swarm = window.Swarm && Swarm.ready();
    queue = queue.then(function () { if (swarm) Swarm.read(said); return wait(swarm ? 620 : 250); }).then(function () {
      var dots = add('bot wait'); if (swarm) Swarm.think(dots);
      return wait(swarm ? 1150 : 800).then(function () {
        var t = text.toLowerCase(), hit = TOPICS.filter(function (x) { return x[0].test(t); })[0];
        dots.remove(); var answer = add('bot', hit ? hit[2] : LOST); if (swarm) Swarm.say(answer, hit ? hit[1] || 'hello' : 'lost');
        if (hit && hit[1] && asked.indexOf(hit[1]) < 0) asked.push(hit[1]);
        if (!hit) asked.push('“' + text.slice(0, 80) + '”');
        if (hit && hit[3]) wants = hit[3];
        set('sTime', clock());
        set('sAsk', asked.join(', ') || 'Just said hello');
        set('sWant', wants || 'Not said yet');
        set('sNext', hit ? 'Follow up with a quote' : 'Needs a reply from you');
        $('sSend').href = 'mailto:sameershourya22@gmail.com?subject=' + encodeURIComponent('Enquiry from your website') +
          '&body=' + encodeURIComponent('Hi Sameer,\n\nI asked about: ' + (asked.join(', ') || 'your plans') + (wants ? '\nInterested in: ' + wants : '') + '\n\nMy business: ');
        return wait(swarm ? +answer.dataset.ms + 900 : 0);                       // let it finish before it hears the next one
      });
    });
  }
  /* The wheel and the finger move the page, also over the chat. The chat scrolls by itself only when there is more of it than fits, and
     with the wheel only when the page stood still before: whoever is just passing through never gets caught in it. */
  var calm = 0, turned = 0, mine = false;
  new ResizeObserver(size).observe(log);
  function size() { log.classList.toggle('long', log.scrollHeight > log.clientHeight + 4); }
  if (window.Tick) Tick.add(function (dt) { calm = Math.abs(Tick.vy) < 4 ? calm + dt : 0; }, 9);
  log.addEventListener('wheel', function (e) {
    var now = performance.now(), room = e.deltaY > 0 ? log.scrollHeight - log.clientHeight - log.scrollTop > 2 : log.scrollTop > 2;
    if (now - turned > 220) mine = calm > .3;
    turned = now; mine = mine && room && !e.ctrlKey; log.toggleAttribute('data-lenis-prevent', mine);
  }, { passive: true, capture: true });

  $('chips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) ask(b.textContent); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value.trim(); if (v) { input.value = ''; ask(v); } });
})();
