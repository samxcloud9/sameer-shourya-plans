/* The one metal, under the one light. Every drop, ring and ball on the page is shaded here, so they all belong together. The light
   comes from the upper left, and whatever stands off the page throws its shadow to the lower right. */
window.METAL = {
  GL: `
    const vec2 FALL = vec2(.55, .83);
    vec3 film(float x) { vec3 s = sin(3.1416 * x * vec3(1., 1.222, 1.444)); return s * s; }
    float strip(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) - smoothstep(b - s, b + s, x); }
    float soft(float d, float s) { return 1. / (1. + exp(clamp(d / s, -20., 20.))); }
    /* u: the way out, l: 0 in the middle and 1 at the edge, air: the colour around it, hot: how much of it is molten in the lead colour */
    vec3 skin(vec2 u, float l, vec2 p, vec3 air, vec3 lead, float hot, float time) {
      vec2 n = vec2(u.x, -u.y) * l; vec3 white = vec3(.93, .97, 1.);
      n += .05 * (1. - l * l) * vec2(sin(p.y * .05 + time * 1.1), cos(p.x * .045 - time * .9));
      vec3 v = n.y + .22 * n.x * n.x + vec3(-.02, 0., .02);
      vec3 c = vec3(.014, .016, .019) + air * .035 + smoothstep(.04, .52, v) * (1. - smoothstep(.63, .68, v));
      c += (strip(n.x, -.78, -.46, .06) * (1. - smoothstep(.2, .66, abs(n.y))) * .85 + strip(n.x, .54, .7, .04) * (1. - smoothstep(.2, .5, abs(n.y))) * .5) * white;
      vec3 f = film(.5 + .42 * (.5 + .5 * sin(p.x * .013 + p.y * .017 - time * .25)) + (1. - l) * 4.4);
      c += strip(-n.y, .44, .76, .09) * (1. - smoothstep(.3, .85, abs(n.x))) * (.16 * mix(f, vec3(.6, .5, 1.), .5) + .42 * air);
      c += smoothstep(.76, .95, l) * mix(f, vec3(1.), .24) * (.74 + .4 * n.y + .25 * abs(n.x));
      c += air * smoothstep(.05, -.85, n.y) * .34 * (1. - .5 * l * l);                                                                   // the page itself, mirrored from below
      c += lead * pow(max(0., dot(n, vec2(.66, -.75))), 5.) * smoothstep(.55, .98, l) * .6;                                              // and a warm light from behind
      c = 1. - exp(-c * 1.9);
      float lit = dot(vec3(n, sqrt(max(0., 1. - dot(n, n)))), vec3(-.41, .62, .67));      // the light itself, seen in it
      c += smoothstep(.95, .995, lit) * .6 + smoothstep(.978, .998, dot(vec3(n, sqrt(max(0., 1. - dot(n, n)))), vec3(.5, -.35, .79))) * .2;
      return mix(c, lead * (.86 + .2 * n.y) * (1. - .25 * l * l * step(n.y, 0.)) + smoothstep(.9, .985, lit) * .8, hot);
    }
    /* The same metal when there is a lot of it, in letters and in what drips: now it mirrors a whole room. White light along the horizon,
       slate above, a dark floor that catches the page, and a horizon that keeps wandering, because nothing liquid is ever flat.
       n: the slope, x to the right and y up, 1 at the edge; z: where on the metal */
    vec3 chrome(vec2 n, vec2 z, vec3 air, vec3 lead, float hot, float time) {
      float l = min(length(n), 1.), top = 1. - l * l; vec3 white = vec3(.97, .99, 1.);
      n += top * vec2(.1 * sin(z.y * 3.1 + time * .6 + 1.2 * sin(z.x * 2.3 - time * .4)), .15 * cos(z.x * 2.7 - time * .5 + 1.5 * sin(z.y * 2.1 + time * .3)));
      float v = n.y + .12 * n.x * n.x + .2 - .2 * smoothstep(.05, .9, n.x);
      vec3 sky = mix(vec3(.94, .97, 1.02), vec3(.26, .32, .5), smoothstep(.12, .95, v)), low = mix(vec3(.012, .015, .035), mix(vec3(.72, .75, .84), air, .2), smoothstep(-.05, -.62, v));
      vec3 c = mix(low, sky, smoothstep(-.03, .04, v)), f = film(.5 + .4 * sin(z.x * 1.7 + z.y * 1.3 - time * .25) + (1. - l) * 4.);
      c += (strip(n.x, -.72, -.5, .06) * (1. - smoothstep(.2, .7, abs(n.y))) * .3 + strip(n.x, .56, .72, .05) * (1. - smoothstep(.2, .6, abs(n.y))) * .5) * white;
      c *= 1. - .7 * strip(l, .78, .88, .05);
      c = mix(c, mix(f, white, .74) * (.8 + .3 * n.y - .16 * n.x), smoothstep(.86, .97, l));
      c += lead * pow(max(0., dot(n, vec2(.66, -.75))), 5.) * smoothstep(.6, .98, l) * .25;
      vec3 s = vec3(n, sqrt(max(0., 1. - dot(n, n)))); float lit = dot(s, vec3(-.41, .62, .67)); c += smoothstep(.93, .985, lit) * .55;
      return mix(c, lead * (.9 + .24 * n.y) * (1. - .3 * l * l * step(n.y, 0.)) + smoothstep(.9, .985, lit) * .8, hot);
    }`,
  /* the colour of a shadow on a surface: a deeper version of the surface, never plain black */
  dusk: function (a) {
    var light = a[0] * .3 + a[1] * .6 + a[2] * .1;
    return light > .75 ? [a[0] * .08, a[1] * .11, a[2] * .42] : a[0] > a[2] * 1.3 ? [a[0] * .3, a[1] * .14, a[2] * .1] : [a[0] * .15, a[1] * .2, a[2] * .24];
  },
  rgb: function (text) { var m = text.match(/[\d.]+/g) || [0, 0, 0]; return [m[0] / 255, m[1] / 255, m[2] / 255]; },
  hex: function (c) { c = c.trim(); return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255; }); },
  /* the first solid colour behind an element */
  around: function (el) { for (var c; el; el = el.parentElement) { c = getComputedStyle(el).backgroundColor; if (!/, 0\)|transparent/.test(c)) return METAL.rgb(c); } return [0, 0, 0]; },
  /* a spring, in small steps so that a slow frame can't make it fly off */
  pull: function (s, to, k, c, dt) { for (var i = Math.ceil(dt / .012), h = dt / i; i--;) { s.v += ((to - s.x) * k - s.v * c) * h; s.x += s.v * h; } },
  program: function (gl, frag) {
    function shader(type, code) { var s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; }
    var prog, at;
    /* phones take the graphics away when you switch apps: ask for them back, and set everything up again when they come */
    gl.canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); }); gl.canvas.addEventListener('webglcontextrestored', make);
    function make() {
      prog = gl.createProgram(); at = {};
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); var f = shader(gl.FRAGMENT_SHADER, frag); gl.attachShader(prog, f);
      gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog), gl.getShaderInfoLog(f)); return false; }
      gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return true;
    }
    if (!make()) return null;
    function u(name) { return name in at ? at[name] : (at[name] = gl.getUniformLocation(prog, name)); }
    u.use = function () { gl.useProgram(prog); }; return u;
  }
};
