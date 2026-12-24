/* Then Plant It: pictures drawn by the graphics chip, so that a land can change its colours and glass can bend the light. No libraries.
   tpi.paint(canvas, 'land') draws the flight film: green land, dry land, green again, evening with lamps.
   tpi.paint(canvas, 'glass') draws the pictures behind the hadith.
   In both, panes of glass lie on the picture: clear in the middle, bent at the rounded edge, with a fine line of light. That works in every browser, on the iPhone too.
   Where the graphics chip cannot be used the answer is null: then the page shows the film or the photo as it is, and the glass of the stylesheet. */
(() => {
  'use strict';
  const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p, 0., 1.); }`;

  /* ---------- shared: the glass. All lengths are in points of the screen ---------- */
  const GLASS = `
uniform vec2 screen; uniform vec4 view;            // size of the screen; where the canvas lies on it: left, top, width, height
uniform vec4 pane; uniform vec4 body; uniform vec4 tint; uniform vec2 sun; // the pane: middle and half size | corner, bevel, thickness, frost | the light in it: least, more, colour, how clear the edge is
float box(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
vec2 outward(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r, s = vec2(q.x < 0. ? -1. : 1., q.y < 0. ? -1. : 1.); return s * (min(d.x, d.y) > 0. ? normalize(d) : (d.x > d.y ? vec2(1., 0.) : vec2(0., 1.))); }
// how far a glass of that slope and height moves the light (Snell, n = 1.5)
float bend(float n, float h, float s){ float e = 1./n, c1 = 1./sqrt(1. + s*s), s1 = s*c1, c2 = sqrt(1. - e*e*s1*s1); return h * s1 * (c2 - e*c1) / (c1*c2 + e*s1*s1); }
// the picture seen through the glass: taken from the point "at - move" and softened. Where the edge squeezes many points of the picture into one, all of them count, or it would glitter.
// Red is bent a little less than blue, that is "split"
vec3 gather(vec2 at, vec2 move, float soft, float squeeze, float split); vec3 outside(vec2 at);
const int RAYS = 12;
vec2 ray(int i){ float f = float(i), a = f*2.39996; return vec2(cos(a), sin(a))*sqrt((f + .5)/float(RAYS)); }
// the edge of moulded glass: nearly flat for a long time, then round and steep. u goes from 0 on the flat top to 1 at the rim. Gives height and slope
vec2 mould(float u){ float w = u*u, k = sqrt(sqrt(1. - w*w)); return vec2(k, w*u/(k*k*k)); }
vec3 glass(vec3 c, vec2 at){
  if (pane.z < 1.) return c;
  vec2 q = at - pane.xy; float r = body.x, d = -box(q, pane.zw, r), far = length(pane.zw);
  if (d < -70.) return c;
  // the lamp hangs a little outside the pane. Its light glints on the near edge, goes through the glass and gathers at the far edge
  vec2 on = outward(q, pane.zw, r), to = sun*far*1.02 - q, un = -sun*far*1.02 - q; float a = length(to)/far, b = length(un)/far;
  float near = max(dot(on, to)/(a*far), 0.)/(1. + 1.5*a*a), away = max(dot(on, un)/(b*far), 0.)/(1. + 1.8*b*b);
  if (d < 0.) c = c*(1. - .20*smoothstep(-64., 6., -box(q - vec2(0., 16.), pane.zw, r))) + c*(.95*away)*exp(d/13.); // the shadow under it, and the gathered light
  if (d < -.75) return c;
  float u = 1. - clamp(d/body.y, .002, 1.), v = min(u + .03, .9985); vec2 m = mould(u), next = mould(v);
  float move = bend(1.5, body.z*(.35 + .65*m.x), m.y), then = bend(1.5, body.z*(.35 + .65*next.x), next.y), squeeze = v > u + .002 ? min(abs(1. - (then - move)/((v - u)*body.y)), 14.) : 14.;
  vec3 g = gather(at, on*move, body.w*(1. - .66*u), squeeze, smoothstep(.03, .45, u));
  // light glass: the middle is lifted into the light, so dark words can be read, and the colours shine through. Towards the edge it is clear
  float y = dot(g, vec3(.2126, .7152, .0722)), brown = smoothstep(.0, .10, g.r - g.g)*smoothstep(.0, .10, g.g - g.b)*(1. - smoothstep(.16, .40, g.r - g.g)); vec3 milk = clamp(vec3(tint.x + tint.y*pow(max(y, 0.), .8) + .02*brown) + (g - y)*tint.z*(1. - .58*brown), 0., 1.);
  vec3 clear = clamp(mix(vec3(y), g, 1.14)*1.34 + .07, 0., 1.);
  g = mix(milk, clear, smoothstep(.12, 1., u)*tint.w);
  g += (1. - g)*(.46 + .34*near + .16*away)*exp(-d/(body.y*.17))*smoothstep(0., .5, u);
  // the rim mirrors what lies outside, and carries the brightest light
  if (d < 14.) g = mix(g, outside(at + on*(8. + 2.2*max(d, 0.)))*1.15 + .04, exp(-max(d, 0.)/3.2)*.5);
  g = mix(g, vec3(1.), clamp((1. - smoothstep(.4, 1.7 + 3.4*near + away, d))*(.24 + 2.6*near + 1.5*away), 0., .97));
  return mix(c, g, clamp(d + .75, 0., 1.));
}`;

  const HEAD = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;`;

  /* ---------- the land ---------- */
  const LAND = `${HEAD}
uniform sampler2D film; uniform vec4 cover; uniform vec2 texel; uniform float ratio, line, evening, shade, low; uniform vec3 heal; uniform vec4 lamps[14];
${GLASS}
float hash(vec2 q){ q = fract(q*vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x*q.y); }
float noise(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 q){ return noise(q)*.5 + noise(q*2.03 + 7.1)*.25 + noise(q*4.1 + 3.7)*.125 + noise(q*8.3 + 1.9)*.0625; }
vec3 raw(vec2 q, float lod){ return textureLod(film, cover.xy + clamp(q, vec2(.001), vec2(.999))*cover.zw, lod).rgb; }
vec3 at(vec2 q){ return raw(q, 0.); }
float light(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
// the colours of dry earth, from its shadows to its light
vec3 earth(float y){ vec3 a = vec3(.070, .054, .044), b = vec3(.262, .200, .150), c = vec3(.560, .455, .345), d = vec3(.900, .825, .715); return y < .24 ? mix(a, b, y/.24) : y < .56 ? mix(b, c, (y - .24)/.32) : mix(c, d, clamp((y - .56)/.4, 0., 1.)); }
float under(vec2 sc){ return ratio < 1. ? smoothstep(mix(.52, .36, low), mix(.76, .62, low), sc.y) : smoothstep(.26, .62, sc.y + (.4 - sc.x)*.10)*mix(1. - .62*smoothstep(.36, .92, sc.x), 1., low); }
vec3 change(vec3 c, vec2 q, float shade){
  float y = light(c); vec2 sc = view.xy + q*view.zw; sc /= screen; vec2 w = q*vec2(ratio, 1.);
  float grain = 0., fine = 0., leaf = (y - .36)*.5; if (line > -.079 || heal.z > 0.) { grain = fbm(w*7.) - .47; fine = fbm(w*46.) - .47; }   // every edge follows the crowns of the trees
  float wild = ratio < 1. ? 2.4 : 1., gone = smoothstep(-.014*wild, .016*wild, (line - sc.x) + (grain*.062 + fine*.046 + leaf*.05)*wild);
  float far = length((q - heal.xy)*vec2(ratio, 1.)) + grain*.20 + fine*.16 + leaf*.07, back = heal.z <= 0. ? 0. : 1. - smoothstep(heal.z - .07, heal.z, far), edge = (far - heal.z + .035)/.045;
  // only what grows turns dry. Mist, sky, roofs and roads keep their colour
  float green = smoothstep(.015, .13, c.g - max(c.r*.93, c.b)), mist = smoothstep(.62, .86, y)*(1. - green), veg = max(green, .88*(1. - smoothstep(.46, .78, y))*(1. - smoothstep(.02, .10, c.r - c.g)))*(1. - mist);
  vec3 dead = mix(earth(clamp(y*1.04, 0., 1.)), vec3(y) + (c - vec3(y))*vec3(.9, .2, .5), .12);
  float left = line > -.079 ? (1. - gone)*(1. - back)*smoothstep(-.08, .3, line) : 0.; c = mix(c, clamp(mix(vec3(y), c, 1.16)*1.03, 0., 1.), left);   // what is left glows a little
  c = mix(c, mix(mix(vec3(y), c, .72)*vec3(.98, .93, .85), dead, veg), gone*(1. - back));
  // where the green comes back it is a little stronger, and a soft light runs along its edge
  c = mix(c, clamp(mix(vec3(y), c, 1.14)*1.03, 0., 1.), back);
  if (heal.z > 0.) c += vec3(.20, .30, .06)*exp(-edge*edge)*gone*(.25 + y)*(1. - mist);
  // evening: golden light from the left, blue shade on the right
  if (evening > 0.) { float sun = clamp(1.12 - sc.x*.95 - sc.y*.30, 0., 1.); vec3 e = pow(c, vec3(1.10))*mix(vec3(.30, .36, .62), vec3(1.12, .76, .44), sun); e.r += c.g*.24*sun*(1. - mist); e *= 1. - .34*smoothstep(.42, .80, y)*(1. - mist)*(1. - green); e += vec3(1., .52, .24)*(.05 + y*.55)*(.55*mist + .12)*sun + vec3(.42, .34, .56)*mist*(1. - sun)*.42; c = mix(c, e, evening); }
  // behind the words the picture goes into a calm shade: full where the first line stands, soft above it. The right side stays bright unless a number stands there
  return mix(c, vec3(.018, .100, .080), shade*(ratio < 1. ? .74 : .66)*under(sc));
}
// the lamps. Where many stand together their light adds up softly and never burns out
vec3 homes(vec3 c, vec2 q){
  vec3 g = vec3(0.); for (int i = 0; i < 14; i++) { vec4 l = lamps[i]; if (l.w > 0.) { float r = length((q - l.xy)*vec2(ratio, 1.))/l.z; g += vec3(exp(-r*3.6), exp(-r*r*460.), exp(-r*8.))*l.w; } }
  g = vec3(1. - exp(-g.x*.80), min(g.y, 1.), 1. - exp(-g.z*.75))*(1. - shade*.9*under((view.xy + q*view.zw)/screen)); return c*(1. + vec3(1.25, .74, .26)*g.x) + vec3(1., .84, .54)*g.y*1.25 + vec3(1., .58, .24)*g.z*.17;
}
vec2 back(vec2 at){ return (at - view.xy)/view.zw; }
vec3 gather(vec2 at, vec2 move, float soft, float squeeze, float split){
  vec3 c = vec3(0.); vec2 s = move*.014*split; float l = max(0., log2(max(soft*.62, squeeze*.8)*float(textureSize(film, 0).x)*cover.z/view.z));
  for (int i = 0; i < RAYS; i++) { vec2 p = at - move + ray(i)*soft; if (split > 0.) c += vec3(raw(back(p + s), l).r, raw(back(p), l).g, raw(back(p - s), l).b); else c += raw(back(p), l); }
  return change(c/float(RAYS), back(at - move), shade*.25);
}
vec3 outside(vec2 at){ return change(raw(back(at), 1.), back(at), shade); }
void main(){
  // a little crisper than the film itself, never brighter or darker than its neighbours
  vec3 c = at(uv), n = at(uv + vec2(0., -texel.y)), s = at(uv + vec2(0., texel.y)), e = at(uv + vec2(texel.x, 0.)), w = at(uv - vec2(texel.x, 0.));
  c = clamp(c + (c - (n + s + e + w)*.25)*.5, min(min(n, s), min(min(e, w), c)) - .03, max(max(n, s), max(max(e, w), c)) + .03);
  c = homes(change(clamp(c, 0., 1.), uv, shade), uv);
  c = glass(c, view.xy + uv*view.zw);
  o = vec4(clamp(c, 0., 1.), 1.);
}`;

  /* ---------- the pictures behind the hadith. The new picture comes out of a word: a drop of clear glass that grows until it fills the screen ---------- */
  const PHOTOS = `${HEAD}
uniform sampler2D one, two; uniform vec4 oneAt, twoAt; uniform vec4 drop; uniform float deep, shade; // drop: middle, how far it has grown, how wide its rim is
${GLASS}
vec3 pic(sampler2D t, vec4 a, vec2 at, float lod){ vec2 q = at/screen; return textureLod(t, clamp(a.xy + q*a.zw, vec2(.001), vec2(.999)), max(0., deep + lod)).rgb; }
vec3 dim(vec3 c, vec2 at){ return mix(c, vec3(.020, .105, .085), shade*smoothstep(.35, 1.05, at.y/screen.y + (.5 - at.x/screen.x)*.35)); }
vec3 both(vec2 at){
  if (drop.z <= 0.) return dim(pic(one, oneAt, at, -deep), at);
  vec2 v = at - drop.xy; float far = length(v), inside = drop.z - far;
  if (inside < -60.) return dim(pic(one, oneAt, at, -deep), at);
  if (inside > drop.w) return dim(pic(two, twoAt, at, -deep), at);
  vec2 dir = v/max(far, .001); float u = 1. - clamp(inside/drop.w, .002, 1.); vec2 m = mould(u), move = dir*bend(1.5, drop.w*(.45 + .75*m.x), m.y);
  vec3 old = pic(one, oneAt, at, -deep)*(1. - .45*exp(min(inside, 0.)/15.)), new = vec3(pic(two, twoAt, at - move*.94, -deep).r, pic(two, twoAt, at - move, -deep).g, pic(two, twoAt, at - move*1.07, -deep).b);
  float lit = dot(dir, sun); new = new*(1. - .14*u*u) + (.03 + .22*max(lit, 0.) + .08*max(-lit, 0.))*u*u*u;
  if (inside < 16.) new = mix(new, pic(one, oneAt, at + dir*(9. + 2.*max(inside, 0.)), 1.)*1.2 + .05, exp(-max(inside, 0.)/4.2)*.6);
  new = mix(new, vec3(1.), clamp((1. - smoothstep(.5, 2.8, inside))*(.22 + .78*pow(max(lit, 0.), 1.4) + .62*pow(max(-lit, 0.), 2.)), 0., 1.)*.92);
  return dim(mix(old, new, smoothstep(-.8, .8, inside)), at);
}
vec3 plain(vec2 at, float lod){
  if (drop.z <= 0.) return pic(one, oneAt, at, lod);
  vec2 v = at - drop.xy; float far = length(v), inside = drop.z - far; vec2 m = mould(1. - clamp(inside/drop.w, .002, 1.));
  return mix(pic(one, oneAt, at, lod), pic(two, twoAt, at - v/max(far, .001)*bend(1.5, drop.w*(.45 + .75*m.x), m.y), lod), smoothstep(-1., 1., inside));
}
vec3 gather(vec2 at, vec2 move, float soft, float squeeze, float split){
  vec3 c = vec3(0.); vec2 s = move*.014*split; float l = log2(max(max(soft*.62, squeeze*.9), 1.6));
  for (int i = 0; i < RAYS; i++) { vec2 p = at - move + ray(i)*soft; if (split > 0.) c += vec3(plain(p + s, l).r, plain(p, l).g, plain(p - s, l).b); else c += plain(p, l); }
  return c/float(RAYS);
}
vec3 outside(vec2 at){ return dim(plain(at, 1.), at); }
void main(){ vec2 at = uv*screen; vec3 c = both(at); c = glass(c, at); o = vec4(clamp(c, 0., 1.), 1.); }`;

  const make = (canvas, kind) => {
    let gl, later, program, places, textures = {}, lost = false, on = false; const kept = new Map();
    const build = () => {
      gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return false; later = gl.getExtension('KHR_parallel_shader_compile');
      const part = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
      program = gl.createProgram(); const a = part(gl.VERTEX_SHADER, VERT), b = part(gl.FRAGMENT_SHADER, kind === 'land' ? LAND : PHOTOS); gl.attachShader(program, a); gl.attachShader(program, b); gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
      return true;
    };
    const ready = () => {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program) || 'paint.js: no shader'); return false; }
      gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      places = {}; for (let i = 0, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name, type } = gl.getActiveUniform(program, i), id = name.replace('[0]', ''); places[id] = [gl.getUniformLocation(program, name), type]; }
      textures = {}; ['film', 'one', 'two'].filter((n) => places[n]).forEach((n, i) => gl.uniform1i(places[n][0], i)); gl.uniform2f(places.sun[0], -.543, -.84);
      return true;
    };
    if (!build()) return null;
    const wait = () => { if (lost || gl.isContextLost()) return; if (later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) { setTimeout(wait, 16); return; } if (!ready()) { me.gone?.(); return; } on = true; for (const [n, p] of kept) me.picture(n, p); me.back?.(); };
    const me = {
      get ok() { return on && !lost && !gl.isContextLost(); },
      size: (w, h) => { if (!on) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); },
      /* a picture goes to the graphics chip once, a film again and again. look(0, name) puts it in front of the first eye of the shader, look(1, name) of the second */
      picture: (name, source) => { if (!on) return; if (kind === 'land') kept.set(name, source); gl.activeTexture(gl.TEXTURE7); const known = textures[name], t = (textures[name] ??= gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t);
        if (!known) for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); if (kind === 'land') me.look(0, name); },
      has: (name) => Boolean(textures[name]),
      look: (eye, name) => { gl.activeTexture(gl.TEXTURE0 + eye); gl.bindTexture(gl.TEXTURE_2D, textures[name]); },
      set: (name, ...v) => { const p = on && places[name]; if (!p) return; const [at, type] = p; if (v[0]?.length) gl.uniform4fv(at, v[0]); else if (type === gl.FLOAT) gl.uniform1f(at, v[0]); else if (type === gl.FLOAT_VEC2) gl.uniform2f(at, ...v); else if (type === gl.FLOAT_VEC3) gl.uniform3f(at, ...v); else gl.uniform4f(at, ...v); },
      draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
      /* asked right after a drawing: is there nothing but black? Then the browser had no picture ready yet, and the photo below stays in view */
      dark: () => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, dot = new Uint8Array(4); let light = 0; for (const [x, y] of [[.2, .3], [.5, .2], [.8, .4], [.5, .6], [.35, .8]]) { gl.readPixels(Math.floor(x * w), Math.floor(y * h), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); light += dot[0] + dot[1] + dot[2]; } return light < 12; },
      back: null, gone: null,
    };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; on = false; canvas.classList.remove('is-here'); me.gone?.(); });
    canvas.addEventListener('webglcontextrestored', () => { if (!build()) return; lost = false; wait(); });
    setTimeout(wait, 0);
    return me;
  };
  window.tpi.paint = (canvas, kind) => { try { return make(canvas, kind); } catch { return null; } };
})();
