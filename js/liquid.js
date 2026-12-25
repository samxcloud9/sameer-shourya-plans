/* Liquid glass for the reel. Draws up to two sites: one behind, and one inside a lens that bends, splits light at its
   edge and melts together with a drop that follows the pointer. The drop looks through the page at the site behind it. */
window.Liquid = function (canvas, pictures) {
  var how = { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }, off = /[?&]gl=0/.test(location.search);
  var gl = off ? null : canvas.getContext('webgl2', how), fine = !!gl; if (!gl && !off) gl = canvas.getContext('webgl', how);
  if (!gl) return null;
  var FRAG = `precision highp float;
    uniform vec2 size, imA, imB, drop; uniform vec4 boxB; uniform vec3 rim;
    uniform float dpr, hasA, zoomA, zoomB, rB, openB, dropR, wave, time;
    uniform sampler2D A, B;
    float box(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    float melt(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
    float wob(vec2 p) { return wave * (sin(p.x * .021 + time * 5.) + sin(p.y * .027 - time * 4.) + sin((p.x + p.y) * .013 + time * 3.)) * 5.; }
    float lens(vec2 p) { return box(p - boxB.xy, boxB.zw, rB); }
    float bead(vec2 p) { vec2 q = (p - drop) * 2.3 / max(dropR, 1.); return length(p - drop) - dropR * (1. + .02 * (sin(q.x + time * 1.6) + sin(q.y * 1.2 - time * 1.3))); }
    float shape(vec2 p) { float d = lens(p); if (dropR > 1.) d = melt(d, bead(p), 70.); return d + wob(p) * (1. - openB); }
    vec2 cover(vec2 p, vec2 im) { float s = max(size.x / im.x, size.y / im.y); return vec2((p.x - size.x * .5) / (im.x * s) + .5, p.y / (im.y * s)); }
    vec3 film(float x) { vec3 s = sin(3.1416 * x * vec3(1., 1.222, 1.444)); return s * s; }
    vec3 metal(vec2 n, float l, vec2 p) { // polished liquid metal: a soft sky above, black in the middle, oil colours at the edge
      float v = n.y + .22 * n.x * n.x; vec3 f = film(.5 + .4 * sin(p.x * .009 + p.y * .012 - time * .4) + (1. - l) * 3.5);
      vec3 c = vec3(.015) + smoothstep(.04, .52, v + vec3(-.02, 0., .02)) * (1. - smoothstep(.63, .7, v)) + smoothstep(.45, .8, abs(n.x)) * (1. - smoothstep(.2, .7, abs(n.y))) * .7;
      return 1. - exp(-(c + smoothstep(.72, .96, l) * mix(f, vec3(1.), .24) * (.8 + .4 * n.y) + smoothstep(.3, .7, -n.y) * .3 * f) * 1.9);
    }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr;
      float d = shape(p), e = 1.5;
      vec2 n = normalize(vec2(shape(p + vec2(e, 0.)) - shape(p - vec2(e, 0.)), shape(p + vec2(0., e)) - shape(p - vec2(0., e))) + 1e-5);
      vec4 under = vec4(0.);
      if (hasA > .5) {
        vec2 q = (p - n * exp(-max(d, 0.) / 60.) * 38. * (1. - openB) - size * .5) / zoomA + size * .5;
        under = vec4(texture2D(A, cover(q, imA), -.6).rgb * (1. - .35 * exp(-max(d, 0.) / 90.) * (1. - openB)), 1.);
      }
      float live = 1. - pow(openB, 6.);
      float inBead = dropR > 1. ? clamp(.5 + .5 * (lens(p) - bead(p)) / 70., 0., 1.) : 0.;
      /* the pill and the drop stand off the page, the bigger the higher: one shadow close by, one further away and softer */
      if (d > -2. && d < 90. && openB < .98) {
        float high = mix(clamp(boxB.w * .5, 6., 30.), clamp(dropR * .4, 6., 34.), inBead); vec2 fall = vec2(.55, .83) * high;
        float shade = (.46 * (1. - smoothstep(-.8, 1., shape(p - fall) / high)) + .44 * (1. - smoothstep(-.5, 1., shape(p - fall * .32) / (high * .32)))) * (1. - openB);
        under = under * (1. - shade) + vec4(.012, .02, .17, 1.) * shade;
      }
      float w = mix(clamp(min(boxB.z, boxB.w) * .42, 7., 120.), dropR * .5, inBead);
      float edge = exp(min(d, 0.) / w) * live, bend = edge * edge * mix(w * .95, dropR * .8, inBead);
      vec2 seen = mix((p - boxB.xy) / zoomB + size * .5, (p - drop) * .8 + drop, inBead);
      float k = mix(1. / zoomB, 1., inBead);
      vec2 push = n * bend * k;
      vec3 c = vec3(texture2D(B, cover(seen - push * .93, imB), -.6).r, texture2D(B, cover(seen - push, imB), -.6).g, texture2D(B, cover(seen - push * 1.08, imB), -.6).b);
      float shine = pow(max(dot(n, normalize(vec2(-.5, -.85))), 0.), 3.) + .45 * pow(max(dot(n, normalize(vec2(.6, .8))), 0.), 5.);
      c += shine * edge * edge * .42;
      /* the drop is mercury: the site shows in it as in a mirror ball, upside down */
      float deep = clamp(1. + d / max(dropR, 1.), 0., 1.); vec2 up = vec2(n.x, -n.y);
      vec3 ball = metal(up * deep, deep, p) + texture2D(B, vec2(.5) - vec2(n.x, n.y) * deep * .42).rgb * .55 * (1. - deep * deep);
      c = mix(c, ball, smoothstep(.45, .75, inBead));
      /* and the window is held by a rolled rim of the same metal, touched by the site's colour */
      float line = clamp(boxB.w * .1, 4., 13.), t = clamp(1. + 2. * d / line, -1., 1.);
      c = mix(c, metal(up * t, abs(t), p) + rim * .22 * (1. - t * t), smoothstep(-line - .7, -line + .7, d) * live * (1. - smoothstep(.45, .75, inBead)));
      float inside = smoothstep(.7, -.7, d);
      gl_FragColor = mix(under, vec4(c, 1.), inside);
    }`;
  function shader(type, code) { var s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); gl.useProgram(prog); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var at = {}; function u(n) { return at[n] || (at[n] = gl.getUniformLocation(prog, n)); }
  gl.uniform1i(u('A'), 0); gl.uniform1i(u('B'), 1);

  var looks = pictures.map(function (img) {
    var t = { tex: gl.createTexture(), w: 16, h: 10 }, c = parseInt(((img.closest('.shot') || {}).dataset || {}).top ? img.closest('.shot').dataset.top.slice(1) : '191c15', 16);      // until it is here: the site's own colour
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([c >> 16, c >> 8 & 255, c & 255]));
    function load() {                                                           // unpacked away from the page's own thread, so that nothing stutters
      var src = img.currentSrc; function ok(b) { if (src === img.currentSrc) put(b); if (b.close) b.close(); }
      if (window.createImageBitmap) createImageBitmap(img).then(ok, function () { put(img); }); else put(img);
    }
    function put(pic) {
      gl.bindTexture(gl.TEXTURE_2D, t.tex); t.w = img.naturalWidth; t.h = img.naturalHeight;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, fine ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
      if (fine) gl.generateMipmap(gl.TEXTURE_2D);                              // so that a site stays crisp and calm when it is small
      window.dispatchEvent(new Event('letters'));
    }
    img.addEventListener('load', load); if (img.complete && img.naturalWidth) load();
    return t;
  });
  return function (f) {
    var dpr = Math.min(window.devicePixelRatio || 1, f.W < 800 ? 2 : 1.75) * Tick.quality, w = Math.round(f.W * dpr), h = Math.round(f.H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    var b = looks[f.b];
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.uniform2f(u('imB'), b.w, b.h);
    gl.uniform1f(u('hasA'), f.a < 0 ? 0 : 1);
    if (f.a >= 0) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, looks[f.a].tex); gl.uniform2f(u('imA'), looks[f.a].w, looks[f.a].h); }
    gl.uniform2f(u('size'), f.W, f.H); gl.uniform1f(u('dpr'), dpr);
    gl.uniform4f(u('boxB'), f.x + f.w / 2, f.y + f.h / 2, f.w / 2, f.h / 2); gl.uniform1f(u('rB'), Math.min(f.r, f.w / 2, f.h / 2));
    gl.uniform1f(u('zoomA'), f.zoomA); gl.uniform1f(u('zoomB'), Math.max(.001, f.w / f.W, f.h / f.H)); gl.uniform1f(u('openB'), f.open);
    gl.uniform2f(u('drop'), f.dx, f.dy); gl.uniform1f(u('dropR'), f.dr); gl.uniform1f(u('wave'), f.wave); gl.uniform1f(u('time'), f.time);
    gl.uniform3f(u('rim'), f.rim[0] / 255, f.rim[1] / 255, f.rim[2] / 255);
    /* before anything opens only the pill and the drop are painted, so waiting costs next to nothing */
    function patch(l, t, r, b) {
      l = Math.max(0, Math.floor(l * dpr)); r = Math.min(w, Math.ceil(r * dpr)); t = Math.max(0, Math.floor(t * dpr)); b = Math.min(h, Math.ceil(b * dpr));
      if (r > l && b > t) { gl.scissor(l, h - b, r - l, b - t); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    }
    gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
    if (f.a >= 0 || f.open > .3) return patch(0, 0, f.W, f.H);
    var m = 40, p = [f.x - m, f.y - m, f.x + f.w + m + 14, f.y + f.h + m + 24], g = f.dr * 1.1 + m, q = [f.dx - g, f.dy - g, f.dx + g + 14, f.dy + g + 24];
    if (f.dr <= 1) patch.apply(null, p);
    else if (p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]) patch(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3]));
    else { patch.apply(null, p); patch.apply(null, q); }
  };
};
