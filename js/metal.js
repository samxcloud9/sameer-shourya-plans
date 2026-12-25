/* The visitor's name, grown in living metal. Every letter is an actor with a place, an alien sign and an English shape.
   All of them pour into one height field on the GPU, so they melt, bridge and part like mercury; a second pass reads the slope
   of that field and a last one paints the mirror. At rest only the last one runs. No pixel is ever touched on the CPU. */
(function () {
  var T = window.Tick, $ = function (id) { return document.getElementById(id); };
  var sec = $('magic'), canvas = $('grown'), form = $('bizForm'), input = $('biz'), go = $('bizGo'), label = $('bizT'), seat = sec.querySelector('.seat');
  var REST = 'Your name', FACE = 'Unbounded,"Mona Sans",system-ui,sans-serif', BODY = 400;
  var MID = .355, LEAD = .98;                                   // the middle of a letter above its baseline, and the step between two lines, in em
  var GROW = .4, HOLD = .36, TURN = .8, GATHER = .9, HANG = .5; // seconds
  var V = { x: 0, y: 0, w: 0, h: 0 }, zone = { w: 0, h: 0, y: 0 }, hang = { x: 0, y: 0 }, size = 100, word = REST, blank = true;
  var cast = [], line = [], act = 'sleep', clock = 0, flow = 2, ready = false, on = false, still = false, stale = true, flat = null;

  /* ---------- words ---------- */
  function typed() { return input.value.trim().replace(/\s+/g, ' '); }
  function offer() {
    var n = typed();
    label.textContent = n ? (T.W < 800 ? 'Build it' : 'Build ' + n) : 'Build my site';
    label.dataset.t = label.textContent;
    go.href = 'mailto:sameershourya22@gmail.com?subject=' + encodeURIComponent(n ? 'Let\u2019s build the ' + n + ' website' : 'Let\u2019s build my site');
  }
  /* What can move on its own: a letter; a word, in scripts whose letters lean on each other; the whole line, when it runs from right to left. */
  var leaning = /[\u0900-\u0eff\u1000-\u109f\u1780-\u18af]/, leftward = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
  var cutter = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  function pieces(s) {
    if (leftward.test(s)) return [s];
    if (leaning.test(s)) return s.split(/(\s+)/).filter(Boolean);
    return cutter ? Array.from(cutter.segment(s), function (g) { return g.segment; }) : Array.from(s);
  }
  /* the letter whose sign it wears, accents set aside; nothing when the script has no sign for it */
  function sign(s) { var b = s.normalize('NFD').charAt(0); return /[a-z0-9.,'\-:!?&]/i.test(b) ? b : ''; }

  /* ---------- places ---------- */
  var ruler = document.createElement('canvas').getContext('2d');
  function wide(s) { return ruler.measureText(s).width / 100; }
  function fit(lines) {
    var w = .4; lines.forEach(function (l) { w = Math.max(w, wide(l)); });
    return Math.min(zone.w / w, zone.h / (lines.length * LEAD), zone.w * .3);
  }
  function arrange(s) {
    ruler.font = BODY + ' 100px ' + FACE;
    var words = s.split(' '), best = [s], em = fit(best), out = [], tall = zone.h > zone.w * .8, i, j;
    function join(a, b) { return words.slice(a, b).join(' '); }
    function attempt(lines) { var k = fit(lines); if (k > em * (lines.length > best.length ? 1.2 : 1)) { best = lines; em = k; } }   // more lines only when the name gets clearly bigger
    for (i = 1; i < words.length; i++) attempt([join(0, i), join(i)]);
    if (tall) for (i = 1; i < words.length - 1; i++) for (j = i + 1; j < words.length; j++) attempt([join(0, i), join(i, j), join(j)]);
    if (em < 30 && words.length === 1 && !leftward.test(s)) { i = pieces(s); j = Math.ceil(i.length / 2); attempt([i.slice(0, j).join(''), i.slice(j).join('')]); } // one endless word on a phone
    best.forEach(function (l, n) {
      var all = wide(l), before = '';
      pieces(l).forEach(function (c) {
        before += c; if (!c.trim()) return;
        out.push({ s: c, n: n, em: em, x: zone.x + (wide(before) - wide(c) / 2 - all / 2) * em, y: zone.y + (n - (best.length - 1) / 2) * em * LEAD });
      });
    });
    size = em; out.lines = best; return out;
  }

  /* ---------- letters ---------- */
  function Letter(w, x, y) {
    this.s = w.s; this.cell = null; this.x = x; this.y = y; this.em = w.em; this.tx = w.x; this.ty = w.y; this.tem = w.em; this.n = w.n;
    this.age = 0; this.turn = HOLD; this.p = 0; this.mass = 0; this.melt = 1; this.ball = 0; this.px = 0; this.py = 0; this.gone = 0; this.hidden = false; this.grow = GROW; this.time = TURN; this.back = false;
    this.seed = Math.random() * 6; this.sx = x; this.sy = y; this.sem = w.em; this.far = 0;
  }
  /* The wanted word changed: what stays makes room, what goes melts into its neighbour, what is new begins as a sign. */
  function write(s, fresh) {
    var want = arrange(s), n = line.length, m = want.length, a = 0, z = 0, next = [];
    if (!fresh) {
      while (a < n && a < m && line[a].s === want[a].s) a++;
      while (z < n - a && z < m - a && line[n - 1 - z].s === want[m - 1 - z].s) z++;
    }
    var from = drops[0].r > 4 && !n ? drops[0] : null;
    want.forEach(function (w, i) {
      var l = i < a ? line[i] : i >= m - z ? line[n - m + i] : null, by = next[i - 1];
      if (!l) { l = from ? new Letter(w, from.x, from.y) : by && by.n === w.n ? new Letter(w, by.tx + w.em * .3, w.y) : new Letter(w, w.x, w.y); cast.push(l); }
      l.tx = w.x; l.ty = w.y; l.tem = w.em; l.n = w.n; next.push(l);
    });
    for (var i = a, to; i < n - z; i++) {
      to = next[Math.min(Math.max(0, a - 1 + (m > n ? 1 : 0)), next.length - 1)];
      line[i].gone = .001; if (to) { line[i].tx = to.tx; line[i].ty = to.ty; line[i].tem = to.tem * .7; }
    }
    line = next; word = s; still = false; stale = true;
  }
  /* everything where it belongs, at once */
  function settle() {
    cast = line.slice(); dry(); act = 'rest'; stale = true;
    cast.forEach(function (l) { l.x = l.tx; l.y = l.ty; l.em = l.tem; l.age = 9; l.turn = -9; l.p = 1; l.mass = 1; l.melt = l.ball = l.px = l.py = 0; l.hidden = false; });
  }

  /* ---------- the pour ---------- */
  var drops = [0, 1, 2].map(function () { return { x: 0, y: 0, r: 0, to: 0, px: 0, py: 0, tear: 0, sx: 0, sy: 0 }; }), runs = [0, 1, 2].map(function () { return { a: 0, b: 0, y: 0, n: 0 }; });
  var full = 60, rows = 1, sung = 0;
  function dry() { for (var n = 0; n < 3; n++) drops[n].r = drops[n].to = drops[n].px = drops[n].py = 0; }
  function pour() {
    act = 'gather'; clock = 0; full = Math.min(Math.max(size * .2 * Math.cbrt(line.length), Math.min(V.w * .095, 58)), zone.h * .27); dry();
    drops[0].x = hang.x; drops[0].y = hang.y;
    cast.forEach(function (l) { l.sx = l.x; l.sy = l.y; l.sem = l.em; l.far = Math.min(1, Math.abs(l.x - hang.x) / (V.w * .45)); l.hidden = false; });
  }
  function gathering() {
    var came = 0, n = cast.length, to = full * 5 / Math.cbrt(n) * .8, d = drops[0];
    for (var i = 0; i < n; i++) {
      var l = cast[i], k = T.smooth((clock / GATHER - .2 * (1 - l.far)) / .8), q = 1 - k, ox = l.x, oy = l.y, cx = T.mix(l.sx, hang.x, .82);
      l.x = q * q * l.sx + 2 * k * q * cx + k * k * hang.x; l.y = q * q * l.sy + 2 * k * q * T.mix(l.sy, zone.y, .5) + k * k * hang.y;
      l.em = T.mix(l.sem, to, T.smooth(k * 1.5)); l.ball = T.smooth(k * 1.9); l.melt = Math.max(l.melt, T.smooth(k * 5));
      if (l.age < l.grow) l.age = l.grow; l.mass = 1 - T.smooth((k - .84) / .16); stretch(l, ox, oy, .05); came += T.smooth((k - .6) / .32);
    }
    d.r = d.to = full * Math.cbrt(came / Math.max(1, n)); d.x = hang.x; d.y = hang.y; d.tear = T.smooth((clock / GATHER - .5) * 2);
    aim(hang.x, T.mix(zone.y, hang.y, T.smooth(clock / GATHER)), full * 1.6);
    if (clock > GATHER) { act = 'hang'; clock = 0; cast = []; line = []; if (window.Flight && Flight.pulse) Flight.pulse(1); }
  }
  function hanging() {
    var d = drops[0]; d.r = d.to = full; d.tear = 1; d.y = hang.y + full * .16 * T.smooth(clock / HANG); aim(d.x, d.y, full * 1.6);
    if (clock < HANG) return;
    cast = line = arrange(word).map(function (w) { var l = new Letter(w, w.x, w.y); l.hidden = true; l.grow = .26; l.time = 1.15; return l; });
    rows = line.length ? line[line.length - 1].n + 1 : 1; act = 'pour'; clock = 0; sung = 0; flow = T.clamp(1.5 + line.length / rows * .05, 1.7, 2.3);
    for (var n = 0; n < 3; n++) {
      var r = runs[n], own = line.filter(function (l) { return l.n === n; }), a = own[0], b = own[own.length - 1], e = drops[n]; if (!a) continue;
      r.n = own.length; r.y = a.ty; r.a = Math.max(a.tx - a.tem * .45, full * 1.5); r.b = Math.min(b.tx + b.tem * .15, V.w - full); e.x = e.sx = d.x; e.y = e.sy = d.y; e.r = e.to = full * Math.cbrt(r.n / line.length);
    }
  }
  /* The beam carries the drop along the line, and the drop leaves the signs behind it. Two lines: it parts in two. */
  function pouring(dt) {
    var s = clock / flow, bx = 0, by = 0, x = 0, i, l;
    for (var n = 0; n < rows; n++) {
      var d = drops[n], r = runs[n], ox = d.x, oy = d.y, k, q;
      if (s < .3) {                                             // down from the craft, round, and into the line
        k = s / .3; k = k * k * (1.4 - .4 * k); q = 1 - k; d.x = q * q * d.sx + 2 * k * q * Math.max(r.a - size * .5, full * .9) + k * k * r.a; d.y = q * q * d.sy + 2 * k * q * T.mix(d.sy, r.y, .8) + k * k * r.y;
      } else {
        k = Math.min(1, (s - .3) / .7); k = .5 * (k - 2 * k * k + k * k * k) + k * k * (3 - 2 * k) + .5 * (k * k * k - k * k);
        d.x = T.mix(r.a, r.b, k); d.y = r.y; d.to = full * Math.cbrt(r.n / line.length) * Math.cbrt(Math.max(.02, 1 - k)); d.r = T.damp(d.r, d.to, 14);
        for (i = 0; i < line.length; i++) { l = line[i]; if (l.hidden && l.n === n && d.x > l.tx - l.tem * .8) { l.hidden = false; l.turn = .62; sing(); } }
      }
      d.tear = T.damp(d.tear, 0, 5); stretch(d, ox, oy, .03, d.r * 5); bx += d.x / rows; by += d.y / rows;
    }
    aim(bx, by, size * 1.1);
    if (s >= 1) { act = 'rest'; for (i = 0; i < line.length; i++) line[i].hidden = false; }
  }
  function sing() { if (window.Sound && Sound.on && Sound.note) Sound.note(5 + Math.round(12 * sung / Math.max(1, line.length - 1)), .5); sung++; }
  /* what moves fast is drawn out along its way */
  function stretch(o, ox, oy, much, em) {
    var k = much / T.dt / (em || o.em || 1); o.px = T.damp(o.px, T.clamp((o.x - ox) * k, -.7, .7), 10); o.py = T.damp(o.py, T.clamp((o.y - oy) * k, -.7, .7), 10);
  }

  /* ---------- the craft's beam: asked for only while something grows ---------- */
  var beam = { x: 0, y: 0, spread: 100, power: 0 }, aimed = false, ax = 0, ay = 0, as = 100, lamp = { x: 0, y: 0, s: 1, p: 0 };
  function aim(x, y, s) { aimed = true; ax = x; ay = y; as = s; }
  function shine() {
    if (aimed) {
      if (window.Beam !== beam) { if (beam.power < .05) { beam.x = V.x + ax; beam.y = V.y - T.y + ay; beam.spread = as; } window.Beam = beam; }
      beam.x = T.damp(beam.x, V.x + ax, 11); beam.y = T.damp(beam.y, V.y - T.y + ay, 11); beam.spread = T.damp(beam.spread, as, 6);
    }
    beam.power = T.damp(beam.power, aimed ? 1 : 0, aimed ? 5 : 2.5);
    if (!aimed && beam.power < .03) release();
    var f = window.Flight && Flight.beam, x = f ? f.x : beam.x, p = f ? f.power : beam.power;
    lamp.x = p > .02 ? x - V.x : lamp.x; lamp.p = p; lamp.s = Math.max(size * 1.2, beam.spread * 1.4);
  }
  function release() { beam.power = 0; if (window.Beam === beam) window.Beam = null; }

  /* ---------- the magnet: metal rises to the pointer, and a drop goes with it ---------- */
  var mag = window.Grown = { x: 0, y: 0, r: 0, pull: 0 }, L = 0, R = 0;
  function magnet() {
    var grip = window.Alive && Alive.me.on ? 22 : 6;           // the living pointer hands over to this drop, so it has to keep up
    var x = T.px - V.x, y = T.py + T.y - V.y, top = zone.y - zone.h * .5 - size * .1, low = zone.y + zone.h * .5 + size * .1;
    var near = act === 'rest' && T.pointer && y > top && y < low && x > L - size * .7 && x < R + size * .7;
    if (mag.r < .5 && near) { mag.x = T.clamp(x, L, R); mag.y = zone.y; }
    mag.x = T.damp(mag.x, near ? x : T.clamp(mag.x, L, R), near ? grip : 2.5); mag.y = T.damp(mag.y, near ? y : zone.y, near ? grip : 2.5);
    mag.pull = T.damp(mag.pull, near ? 1 : 0, near ? 4 : 2); mag.r = T.damp(mag.r, near ? size * .105 : 0, near ? 5 : 2.2); if (!near && mag.pull < .01) mag.pull = mag.r = 0;
  }

  /* ---------- one frame ---------- */
  function live(l, dt) {
    if (l.hidden) return;
    if (!l.cell) { still = false; return; }                     // its shape is still being cast
    var ox = l.x, oy = l.y, rate = l.gone ? 5 : 6.5, busy = l.gone > 0 || l.age < 1 || l.turn > -l.time - .1 || l.back || Math.abs(l.x - l.tx) + Math.abs(l.y - l.ty) + Math.abs(l.em - l.tem) > .06;
    if (!busy) { if (l.melt || l.px || l.py) { l.x = l.tx; l.y = l.ty; l.em = l.tem; l.melt = l.px = l.py = 0; still = false; } return; }
    still = false; l.age += dt; if (l.back) { l.turn += dt; if (l.turn > .45) l.back = false; } else if (act !== 'sleep') l.turn -= dt; if (l.gone) l.gone += dt;
    l.x = T.damp(l.x, l.tx, rate); l.y = T.damp(l.y, l.ty, rate); l.em = T.damp(l.em, l.tem, rate); l.ball = T.damp(l.ball, 0, 7);
    stretch(l, ox, oy, .05);
    l.mass = T.smooth(l.age / l.grow) * (l.gone ? 1 - T.smooth(l.gone / .5) : 1); l.p = T.clamp(-l.turn / l.time);
    l.melt = Math.max(l.gone ? 1 : 0, 1 - T.smooth((l.age - .12) / .5), Math.min(.6, Math.hypot(l.px, l.py) * 1.6));
    if (!l.gone && !l.back && l.turn < .3 && l.turn > -l.time * .8 && act === 'rest') { hx += l.x; hy += l.y; hn++; }
  }
  /* The metal remembers. Left alone, now and then one letter slips back into its own language, until the craft's light finds it. */
  var calm = 0, slip = 7, last = -1;
  function remember(dt) {
    calm = still && !mag.pull ? calm + dt : Math.min(calm, slip - 3); if (calm < slip || !line.length) return;
    var i = Math.floor(Math.random() * line.length); if (i === last) i = (i + 1) % line.length;
    last = i; calm = 0; slip = 9 + Math.random() * 5; if (sign(line[i].s)) { line[i].time = 1.3; line[i].turn = -1.3; line[i].back = true; }
  }
  var hx = 0, hy = 0, hn = 0;
  function step(dt) {
    on = ready && V.y - T.y < T.H && V.y + V.h > T.y;
    if (!on) { if (act !== 'sleep' && act !== 'rest') settle(); if (window.Beam === beam) release(); return; }
    if (T.reduce || flat) return;
    clock += dt; aimed = false; still = act === 'rest' || act === 'sleep'; hx = hy = hn = 0;
    if (act === 'sleep') {                                      // it waits as signs until you are here and the heading has been read out
      if (V.y + zone.y - T.y > T.H * .8 || !line.length) clock = 0;
      else if (clock > .5 && (!window.Beam || clock > 2)) { act = 'rest'; line.forEach(function (l, i) { l.turn = .2 + i * .13; l.time = 1.15; }); }
    }
    if (act === 'gather') gathering(); else if (act === 'hang') hanging(); else if (act === 'pour') pouring(dt);
    if (act !== 'gather') for (var i = cast.length; i--;) { live(cast[i], dt); if (cast[i].gone > .5) cast.splice(i, 1); }
    for (var n = 0; n < 3; n++) { var d = drops[n]; if (act === 'rest' && d.r) { d.r = T.damp(d.r, 0, 7); if (d.r < 1) d.r = 0; still = false; } }
    if (hn) aim(hx / hn, hy / hn, size * 1.1);
    shine(); magnet(); if (act === 'rest') remember(dt);
  }

  /* ---------- the metal, on the GPU ---------- */
  var gl, lost = false, dpr = 1, fine = 1, EMT = 128, ROW = 200, AW = 2048, AH = 1000, cells = {}, shelf = { x: 0, y: 0 }, wiped = false, atlas, tmpA, tmpB, slopeA, slopeB, blur, field, slope, metal, bare, crowd, buffer, ink, inkTex;
  var MAX = 72, STRIDE = 14, pool = new Float32Array(MAX * STRIDE), count = 0, spots = new Float32Array(9), box = { a: 0, b: 0, c: 0, d: 0 };
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
  var ALL = HEAD + 'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}';
  /* casts one letter: r its sharp English shape, g the same as a soft swell, b and a the sign */
  var BLUR = HEAD + 'uniform sampler2D uA,uB;uniform vec2 uStep,uAt,uIn,uTwo,uCell;uniform float uS;uniform int uMode;out vec4 o;' +
    'vec2 rd(vec2 p){p=clamp(p,vec2(.5),uCell-.5);return uMode==0?vec2(texture(uA,p/uIn).a,texture(uA,(p+uTwo)/uIn).a):texture(uA,p/uIn).rg;}' +
    'void main(){vec2 p=gl_FragCoord.xy-uAt,s=vec2(0);float n=0.;for(float i=-12.;i<12.5;i++){float w=exp(-.5*i*i/(uS*uS));s+=w*rd(p+uStep*i);n+=w;}s/=n;' +
    'if(uMode==2){vec2 f=texture(uB,p/uIn).rg;o=vec4(f.x,s.x,f.y,s.y);}else o=vec4(s,0.,1.);}';
  var CROWD = HEAD + 'layout(location=0)in vec4 aBox;layout(location=1)in vec4 aCell;layout(location=2)in vec4 aState;layout(location=3)in vec2 aOut;uniform vec2 uSize;' +
    'out vec2 q;flat out vec4 vBox,vCell,vState;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c*vec2(aCell.z,.78);float l=length(aOut);vec2 d=l>1e-4?aOut/l:vec2(0),e=vec2(-d.y,d.x);' +
    'vec2 g=l>1e-4?d*dot(q,d)*(1.+l)+e*dot(q,e)/(1.+l*.7):q;vBox=aBox;vCell=aCell;vState=aState;gl_Position=vec4((aBox.xy+g*aBox.z)/uSize*2.-1.,0.,1.);}';
  /* r the body whose edge is at .5, g its swell, b how many bodies share that swell, a how much metal is about. The sign turns English from the top down, soft in between, like a thing melting under light. */
  var FIELD = HEAD + 'in vec2 q;flat in vec4 vBox,vCell,vState;uniform sampler2D uA;uniform vec2 uIn;uniform float uEm;out vec4 o;void main(){float F=0.,D=0.,W=0.,N=0.,ball=vState.z;' +
    'if(ball<1.){float y=(q.y+.78)/1.56,k=smoothstep(0.,1.,vState.x*1.6-.6*y),m=max(vState.y,4.*k*(1.-k));vec2 u=q+m*.03*vec2(sin(q.y*8.+vState.w),cos(q.x*7.+vState.w*1.7));' +
    'vec4 a=texture(uA,(vCell.xy+u*vCell.w)/uIn);float s=mix(a.z,a.x,k),w=mix(a.w,a.y,k),g=1.+2.*k*(1.-k);F=mix(s,w,m)*g;D=(w+.12*s*(1.-m))*(1.+.8*k*(1.-k));W=w*g;N=smoothstep(0.,.35,W);}' +
    'if(ball>0.){float tear=vCell.w>0.?0.:vState.w,up=max(0.,-q.y);vec2 v=vec2(q.x*(1.+tear*up*up*14.),q.y*(1.-tear*.42*smoothstep(0.,.34,up)));' +
    'float r=length(v),b=1./(1.+exp((r-.2)/.03)),h=.8*log(1.+exp(4.*(1.5-r*r*25.)))*.25;F=mix(F,b,ball);D=mix(D,h,ball);W=mix(W,b,ball);N=mix(N,1.-smoothstep(.27,.36,r),ball);}' +
    'o=vec4(F,D*vBox.z/uEm,N,W)*vBox.w;}';
  var SLOPE = HEAD + 'uniform sampler2D uA;uniform vec2 uTex;uniform float uK;out vec4 o;void main(){vec2 v=gl_FragCoord.xy*uTex;vec4 m=texture(uA,v);float a=texture(uA,v-uTex).g,b=texture(uA,v+uTex*vec2(1,-1)).g,c=texture(uA,v+uTex*vec2(-1,1)).g,d=texture(uA,v+uTex).g;' +
    'o=vec4(m.r,vec2(a+c-b-d,c+d-a-b)*.25*uK/max(1.,m.b),m.a);}';
  var METAL = HEAD + 'uniform sampler2D uA;uniform vec2 uSize,uRes;uniform float uPx,uT,uEm,uBig;uniform vec4 uMag,uLamp;uniform vec3 uDrops[3];out vec4 o;' +
    'vec3 film(float x){vec3 s=sin(3.1416*x*vec3(1.,1.222,1.444));return s*s;}' +
    'float pearl(vec3 k,vec2 p){vec2 e=p-k.xy;e.y*=e.y<0.?.6:1.;return k.z>1.?1.-smoothstep(1.,1.3,length(e)/k.z):0.;}' +
    'float strip(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)-smoothstep(b-s,b+s,x);}' +
    'void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uPx,d=p-uMag.xy;float r=length(d),R=uMag.z,near=uMag.w*exp(-r*r/(uEm*uEm*.16));' +
    'vec2 z=p/uEm,sw=vec2(sin(z.y*5.1+uT*.7+sin(z.x*2.3-uT*.31)*1.4),cos(z.x*4.3-uT*.53+sin(z.y*3.7+uT*.23)*1.7));vec4 f=texture(uA,(p+d*near*.26+sw*uEm*.006)/uSize);float F=f.r+near*.25*f.a,b=0.;vec2 t=f.gb;' +
    'if(R>1.){b=1./(1.+exp((r-R)/(R*.17)));t=(t*F+vec2(d.x,-d.y)/R*b)/max(1.,F+b);F+=b;}' +
    'float w=max(fwidth(F),.002),a=clamp((F-.5)/w+.5,0.,1.);' +
    /* what it throws on the wall behind: one shadow close by, one further down and to the right */
    'float sh=0.;if(a<1.){vec2 L=vec2(.55,.83)*uEm;float s=texture(uA,(p-L*.17)/uSize).a,c=texture(uA,(p-L*.05)/uSize).a,k=R>1.?1./(1.+exp((length(d-L*.2)-R)/(R*.2))):0.;' +
    'sh=1.-(1.-smoothstep(.04,.6,s+k)*.74)*(1.-smoothstep(.1,.5,c+b)*.5);}if(a<=0.){o=vec4(0.,0.,0.,sh);return;}' +
    'float e=1.-smoothstep(.5,.94,F),l=length(t);vec2 u=l>1e-4?t/l:vec2(0,1);l=min(l,1.);l=mix(l,1.,e*e);' +
    'vec2 n=u*l+sw*.1*(1.-l*l);' +
    'float q=(p.x-uLamp.x)/uLamp.z,hot=uLamp.w*exp(-q*q),v=n.y+.22*n.x*n.x;vec3 vv=v+vec3(-.02,0.,.02);' +
    'float big=max(max(pearl(uDrops[0],p),b*.7),max(pearl(uDrops[1],p),pearl(uDrops[2],p))),side=1.-big;vec3 white=vec3(.93,.97,1.);' +
    'vec3 col=vec3(.012,.014,.016)+side*smoothstep(.04,.52,vv)*(1.-smoothstep(.63,.68,vv))*(1.+.6*hot);' +
    /* light from the sides, for upright strokes */
    'col+=side*(strip(n.x,-.78,-.46,.06)*(1.-smoothstep(.2,.66,abs(n.y)))*.85+strip(n.x,.54,.7,.04)*(1.-smoothstep(.2,.5,abs(n.y)))*.5)*white;' +
    /* on a drop: a seam of light over the top and a faint one below, both closing to nothing */
    'float an=atan(n.x,n.y),ln=length(n),arc=max(0.,cos(an*1.25)),un=max(0.,cos((3.1416-abs(an))*1.5));' +
    'col+=big*(smoothstep(.62-.24*arc,.70-.06*arc,ln)*(1.-smoothstep(.70+.05*arc,.725+.05*arc,ln))*arc*(1.1+.5*hot)*white+smoothstep(.1,.9,n.y)*.10);' +
    'float x=.5+.42*(.5+.5*sin(z.x*1.9+sin(z.y*2.7+uT*.17)*1.3-uT*.11))+(1.-l)*4.4;vec3 c=film(x);' +
    'col+=big*strip(ln,.7-.05*un,.74+.08*un,.03)*un*.5*mix(film(x*.5+.62),white,.3);' +
    'col+=side*strip(-n.y,.44,.76,.09)*(1.-smoothstep(.3,.85,abs(n.x)))*.34*mix(c,vec3(.6,.5,1.),.5);' +
    'col+=smoothstep(mix(.76,.86,big),mix(.92,.97,big),l)*mix(c,vec3(1.),.24)*(.74+.4*n.y+.25*abs(n.x)+.5*hot);col+=side*(1.-uBig)*.3*smoothstep(-.55,.75,n.y)*white;' +
    'col=1.-exp(-col*1.9);o=vec4(col*a,mix(sh,1.,a));}';

  function program(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); gl.attachShader(p, h); });
    gl.linkProgram(p); return { p: p };
  }
  function learn(o) {
    if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error('metal: ' + gl.getProgramInfoLog(o.p) + gl.getAttachedShaders(o.p).map(function (s) { return gl.getShaderInfoLog(s); }).join(' '));
    for (var i = 0, n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); i < n; i++) { var u = gl.getActiveUniform(o.p, i).name; o[u] = gl.getUniformLocation(o.p, u); }
  }
  function target(old, w, h) {
    if (old && old.w === w && old.h === h) return old;
    var t = old || { t: gl.createTexture(), f: gl.createFramebuffer() }; t.w = w; t.h = h;
    gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); smoothTex();
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0); return t;
  }
  function smoothTex() { [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); }); }
  function into(t, x, y, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(x, y, w, h); }
  function tex(i, t) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }

  /* Draws a letter and its sign once, small, and keeps them. A new letter costs one small upload and four tiny passes. */
  function castCell(s) {
    if (cells[s]) return cells[s];
    ruler.font = BODY + ' 100px ' + FACE;
    var own = wide(s), k = Math.min(1, AW / ((own + .5) * EMT)), em = EMT * k, hw = Math.max(.5, own / 2 + .24), w = Math.min(AW, Math.ceil(hw * 2 * em)), h = ROW, g = sign(s), c = ink.canvas;
    if (shelf.x + w > AW) { shelf.x = 0; shelf.y += ROW; }
    if (shelf.y + ROW > AH) { cells = {}; shelf.x = shelf.y = 0; wiped = true; }
    c.width = w * 2; c.height = h; ink.fillStyle = '#fff'; ink.textBaseline = 'alphabetic'; ink.textAlign = 'center';
    ink.font = BODY + ' ' + em + 'px ' + FACE; ink.fillText(s, w / 2, h / 2 + MID * em); if (!g) ink.fillText(s, w * 1.5, h / 2 + MID * em);
    if (g) { ink.font = em + 'px Xeno'; ink.lineWidth = .062 * em; ink.lineJoin = 'round'; ink.strokeStyle = '#fff'; ink.fillText(g, w * 1.5, h / 2 + MID * em); ink.strokeText(g, w * 1.5, h / 2 + MID * em); }
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(bare); gl.useProgram(blur.p);
    if (tmpA.w < w) { tmpA = target(tmpA, w, ROW); tmpB = target(tmpB, w, ROW); }
    tex(0, inkTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.uniform1i(blur.uA, 0); gl.uniform1i(blur.uB, 1); gl.uniform2f(blur.uTwo, w, 0); gl.uniform2f(blur.uCell, w, h); gl.uniform2f(blur.uAt, 0, 0);
    function pass(mode, from, to, x, y, sx, sy, sig) {
      tex(0, from); gl.uniform1i(blur.uMode, mode); gl.uniform2f(blur.uStep, sx, sy); gl.uniform1f(blur.uS, sig); gl.uniform2f(blur.uAt, x, y);
      gl.uniform2f(blur.uIn, mode ? tmpA.w : w * 2, mode ? tmpA.h : h); into(to, x, y, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    var sharp = .0175 * EMT, soft = .058 * EMT / 2;
    tex(1, null); pass(0, inkTex, tmpA, 0, 0, 1, 0, sharp); pass(1, tmpA.t, tmpB, 0, 0, 0, 1, sharp); pass(1, tmpB.t, tmpA, 0, 0, 2, 0, soft);
    tex(1, tmpB.t); pass(2, tmpA.t, atlas, shelf.x, shelf.y, 0, 2, soft); tex(1, null);
    cells[s] = { x: shelf.x + w / 2, y: shelf.y + h / 2, w: hw, em: em }; shelf.x += w; return cells[s];
  }

  function put(x, y, em, mass, cx, cy, cw, ce, a, b, c, d, px, py) {
    if (count >= MAX) return;
    var i = count++ * STRIDE, e = em * (1 + Math.abs(px) + Math.abs(py)), w = cw * e; pool[i] = x; pool[i + 1] = y; pool[i + 2] = em; pool[i + 3] = mass; pool[i + 4] = cx; pool[i + 5] = cy; pool[i + 6] = cw; pool[i + 7] = ce;
    pool[i + 8] = a; pool[i + 9] = b; pool[i + 10] = c; pool[i + 11] = d; pool[i + 12] = px; pool[i + 13] = py;
    box.a = Math.min(box.a, x - w); box.b = Math.min(box.b, y - e * .8); box.c = Math.max(box.c, x + w); box.d = Math.max(box.d, y + e * .8);
  }
  function gatherField() {
    var i, l, casts = 3, c; count = 0; box.a = box.b = 1e6; box.c = box.d = -1e6;
    for (i = 0; i < cast.length; i++) if (!cast[i].cell && (T.reduce || casts-- > 0)) cast[i].cell = castCell(cast[i].s);
    if (wiped) { wiped = false; for (i = 0; i < cast.length; i++) cast[i].cell = castCell(cast[i].s); }   // the store was full: what is on stage moves over at once, so nothing blinks
    for (i = 0; i < cast.length; i++) { l = cast[i]; c = l.cell; if (c && !l.hidden && l.mass > .01) put(l.x, l.y, l.em, l.mass, c.x, c.y, c.w, c.em, l.p, l.melt, l.ball, l.seed, l.px, l.py); }
    L = box.a + size * .3; R = box.c - size * .3;
    for (i = 0; i < 3; i++) { l = drops[i]; if (l.r > 1) put(l.x, l.y, l.r * 5, 1, 0, 0, .78, 0, 0, 0, 1, l.tear, l.px, l.py); }
    if (!count) { box.a = box.b = box.c = box.d = 0; }
    var A = slopeA, B = slopeB; gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); into(B, 0, 0, B.w, B.h); gl.clear(gl.COLOR_BUFFER_BIT); into(A, 0, 0, A.w, A.h); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST); clip(A.w / V.w, A.w, A.h, true);
    if (count) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(field.p); gl.bindVertexArray(crowd); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pool, 0, count * STRIDE);
      tex(0, atlas.t); gl.uniform1i(field.uA, 0); gl.uniform2f(field.uSize, V.w, V.h); gl.uniform2f(field.uIn, atlas.w, atlas.h); gl.uniform1f(field.uEm, size);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); gl.disable(gl.BLEND);
    }
    into(B, 0, 0, B.w, B.h); gl.useProgram(slope.p); gl.bindVertexArray(bare); tex(0, A.t); gl.uniform1i(slope.uA, 0); gl.uniform2f(slope.uTex, 1 / A.w, 1 / A.h); gl.uniform1f(slope.uK, size * A.w / V.w / 7.4); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /* only where there is metal; the box is kept in CSS px, y down */
  function clip(k, w, h, down) {
    var g = size * .12, m = mag.r > .5 ? mag.r * 2.4 : 0, a = box.a - g, b = box.b - g, c = box.c + g, d = box.d + g;
    if (m) { a = Math.min(a, mag.x - m); b = Math.min(b, mag.y - m); c = Math.max(c, mag.x + m); d = Math.max(d, mag.y + m); }
    a = Math.max(0, Math.floor(a * k)); b = Math.max(0, Math.floor(b * k)); c = Math.min(w, Math.ceil(c * k)); d = Math.min(h, Math.ceil(d * k));
    gl.scissor(a, down ? b : h - d, Math.max(0, c - a), Math.max(0, d - b));
  }
  function paint() {
    gl.enable(gl.SCISSOR_TEST); clip(dpr, canvas.width, canvas.height, false); into(null, 0, 0, canvas.width, canvas.height);
    gl.useProgram(metal.p); gl.bindVertexArray(bare); tex(0, slopeB.t); gl.uniform1i(metal.uA, 0); gl.uniform2f(metal.uSize, V.w, V.h); gl.uniform2f(metal.uRes, canvas.width, canvas.height);
    gl.uniform1f(metal.uPx, dpr); gl.uniform1f(metal.uT, T.reduce ? 4 : T.t); gl.uniform1f(metal.uEm, size); gl.uniform1f(metal.uBig, T.clamp((size * .13 * dpr - 7) / 14));
    gl.uniform4f(metal.uMag, mag.x, mag.y, mag.r, mag.pull); gl.uniform4f(metal.uLamp, lamp.x, lamp.y, lamp.s, lamp.p);
    for (var n = 0; n < 3; n++) { spots[n * 3] = drops[n].x; spots[n * 3 + 1] = drops[n].y; spots[n * 3 + 2] = drops[n].r; } gl.uniform3fv(metal['uDrops[0]'], spots); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function draw() {
    if (!on || lost) return;
    if (flat) { if (stale) plain(); stale = false; return; }
    if (T.reduce) { if (!stale) return; settle(); }
    if (stale || !still) { stale = false; gatherField(); }
    paint();
  }

  /* without WebGL: the name in plain light */
  function plain() {
    var k = canvas.width / V.w; flat.setTransform(k, 0, 0, k, 0, 0); flat.clearRect(0, 0, V.w, V.h); flat.fillStyle = '#eef3ec'; flat.textAlign = 'center'; flat.font = '300 ' + size + 'px ' + FACE;
    line.forEach(function (l) { flat.fillText(l.s, l.tx, l.ty + MID * size); });
  }

  /* ---------- sizes ---------- */
  var room = '';
  function measure() {
    var s = T.box(sec), c = T.box(seat), f = T.box(form), y = c.y + c.h / 2, h = Math.max(120, f.y - y), gap = T.clamp(s.h * .045, 18, 50), top = c.h / 2 + gap, low = h - gap * .6;
    V.x = s.x; V.y = y; zone.x = s.w / 2; zone.w = s.w * .88; zone.h = Math.max(60, low - top); zone.y = (top + low) / 2; hang.x = c.x + c.w / 2 - s.x;
    if (V.w !== s.w || Math.abs(V.h - h) > .5 || V.q !== T.quality) {
      V.q = T.quality;
      V.w = s.w; V.h = h; canvas.style.top = (y - s.y).toFixed(2) + 'px'; canvas.style.height = h.toFixed(2) + 'px'; if (ready) resize();
    }
    hang.y = c.h / 2 + Math.min(zone.h * .27, 80) * 1.25;
    var now = [s.w, h, zone.h, zone.y].join(); if (!ready || (now === room && line.length)) return;
    room = now; if (act !== 'sleep') act = 'rest'; write(word); if (T.reduce || act === 'sleep') place();
  }
  function place() { line.forEach(function (l) { l.x = l.tx; l.y = l.ty; l.em = l.tem; }); }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, T.touch ? 2 : 1.5) * T.quality; canvas.width = Math.max(1, Math.round(V.w * dpr)); canvas.height = Math.max(1, Math.round(V.h * dpr)); stale = true;
    if (flat) return;
    fine = T.clamp(1100 / V.w, .7, dpr * (T.touch ? 1 : .8)); slopeA = target(slopeA, Math.round(V.w * fine), Math.round(V.h * fine)); slopeB = target(slopeB, Math.round(V.w * fine), Math.round(V.h * fine));
  }

  /* ---------- waking up, in idle moments, long before anyone gets here ---------- */
  function near() { return Math.abs(V.y - T.y) < T.H * 2; }
  function idle(f) { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: near() ? 40 : 1200 }); else setTimeout(f, 40); }
  function giveUp() {
    if (gl) { var c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; gl = null; }
    flat = canvas.getContext('2d'); open();
  }
  function open() {
    ready = true; V.w = 0; room = ''; T.remeasure(); line = []; cast = []; stale = true; blank = !typed(); word = typed() || REST;
  }
  function boot() {
    gl = /[?&]gl=0/.test(location.search) ? null : canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return giveUp();
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return giveUp();
    if (T.touch) { EMT = 96; ROW = 150; AW = 1536; AH = 750; }
    BODY = T.W < 760 ? 480 : 400;
    var later = gl.getExtension('KHR_parallel_shader_compile'); cells = {}; shelf.x = shelf.y = 0; atlas = tmpA = tmpB = slopeA = slopeB = null;
    blur = program(ALL, BLUR); field = program(CROWD, FIELD); slope = program(ALL, SLOPE); metal = program(ALL, METAL);
    idle(function wait() {
      if (later && [blur, field, slope, metal].some(function (o) { return !gl.getProgramParameter(o.p, later.COMPLETION_STATUS_KHR); })) return idle(wait);
      [blur, field, slope, metal].forEach(learn);
      bare = gl.createVertexArray(); crowd = gl.createVertexArray(); buffer = gl.createBuffer(); gl.bindVertexArray(crowd); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, pool.byteLength, gl.DYNAMIC_DRAW);
      [[0, 4, 0], [1, 4, 16], [2, 4, 32], [3, 2, 48]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, STRIDE * 4, a[2]); gl.vertexAttribDivisor(a[0], 1); });
      ink = ink || document.createElement('canvas').getContext('2d'); inkTex = gl.createTexture(); tex(0, inkTex); smoothTex();
      atlas = target(null, AW, AH); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return giveUp();
      tmpA = target(null, 256, ROW); tmpB = target(null, 256, ROW);
      var warm = Array.from(new Set(pieces((typed() || REST).replace(/ /g, ''))));
      idle(function one() { if (lost) return; if (warm.length) { castCell(warm.pop()); return idle(one); } open(); idle(function () { if (!on && line.length && slopeA) { gatherField(); paint(); stale = true; } }); });
    });
  }
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; ready = false; });
  canvas.addEventListener('webglcontextrestored', function () { lost = false; boot(); });

  /* ---------- the visitor ---------- */
  var asked = {};
  function sound() { var l = line[line.length - 1]; if (window.Sound && Sound.on) Sound.letter(input.value.length, l ? V.x + l.tx : undefined); }
  input.addEventListener('input', function () {
    offer(); if (!ready) return sound();
    var s = typed(), was = blank; blank = !s;
    if (act !== 'rest') { if (act === 'pour') line.forEach(function (l) { l.hidden = false; }); act = 'rest'; }
    write(s || REST, was !== blank); if (T.reduce) settle(); calm = 0; sound();
    /* letters beyond English live in another file of the font: draw them again once it is here */
    Array.from(s).forEach(function (c) {
      if (c < '\u007f' || asked[c] || !document.fonts) return; asked[c] = 1;
      document.fonts.load(BODY + ' 40px Unbounded', c).then(function (got) { if (!got.length) return; for (var k in cells) if (k.indexOf(c) >= 0) delete cells[k]; cast.forEach(function (l) { if (l.s.indexOf(c) >= 0) l.cell = null; }); write(word); });
    });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (T.touch) input.blur();
    ask();
  });
  function ask() { if (ready && on && act === 'rest' && !flat && !T.reduce && line.length) pour(); }
  sec.addEventListener('click', function (e) { var y = e.clientY + T.y - V.y; if (e.target === sec && y > zone.y - zone.h / 2 && y < zone.y + zone.h / 2) { if (blank) input.focus({ preventScroll: true }); else ask(); } });   // touch the metal: it asks for a name, or pours yours

  T.measure(measure); T.add(step, 12); T.add(draw, 90); offer();
  var begun = false;
  function begin() {
    if (begun) return; begun = true;
    var faces = document.fonts ? Promise.all([document.fonts.load(BODY + ' 40px Unbounded', REST), document.fonts.load('40px Xeno', 'a')]) : Promise.resolve(), go = function () { setTimeout(function () { idle(boot); }, near() ? 0 : 600); };
    faces.then(go, go);
  }
  window.addEventListener('hero-ready', begin); setTimeout(begin, 6000);
})();
