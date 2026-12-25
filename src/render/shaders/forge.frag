#version 450
#extension GL_GOOGLE_include_directive : require
// Paints one material layer: every surface in the city starts here, once, at launch.
layout(std140, set = 3, binding = 0) uniform ForgeU { vec4 a; } u; // layer
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_a;
layout(location = 1) out vec4 o_b;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p, vec2 w) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(mod(i, w)), h1(mod(i + vec2(1, 0), w)), f.x), mix(h1(mod(i + vec2(0, 1), w)), h1(mod(i + vec2(1, 1), w)), f.x), f.y); }
// tiling noise: `n` cells across at the coarsest
float fb(vec2 uv, vec2 n, int o) { float a = .5, s = 0.; for (int i = 0; i < o; i++) { s += a * vn(uv * n + float(i) * 0.0, n); n *= 2.; a *= .5; } return s / (1. - a * 2.) * 1.0; }
// blocks in courses: distance to the joint, and which block
vec3 course(vec2 uv, vec2 n, float shift, float vary) {
  vec2 q = uv * n; float row = floor(q.y); q.x += shift * mod(row, 2.) + vary * (h1(vec2(mod(row, n.y), 3.)) - .5);
  vec2 id = vec2(mod(floor(q.x), n.x), mod(row, n.y)), f = fract(q), e = min(f, 1. - f) / n; return vec3(min(e.x, e.y) * n.y, id);
}
struct Mat { float h; vec3 c; float r; };
Mat surf(int k, vec2 uv) {
  Mat m; float fine = fb(uv, vec2(32), 5), mid = fb(uv, vec2(6), 5);
  if (k == 0) { // setts, each worn round
    vec2 n = vec2(11, 15); vec2 q = uv * n; float row = floor(q.y); q.x += .5 * mod(row, 2.) ; q += (vec2(vn(uv * 24., vec2(24)), vn(uv * 24. + 9., vec2(24))) - .5) * .16;
    vec2 id = mod(floor(vec2(q.x, q.y)), n), f = fract(q) - .5; float rnd = h1(id);
    vec2 e = abs(f) - (.5 - vec2(.13, .15)); float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
    float dome = smoothstep(.13, -.16, d); m.h = dome * (.62 + .30 * rnd) + (fine - .5) * .16 + (mid - .5) * .1;
    m.c = mix(vec3(.17), vec3(.34 + .22 * rnd) * mix(vec3(1), vec3(1.10, 1., .88), h1(id + 5.)), smoothstep(.15, .5, dome)) * (.75 + .5 * fine); m.r = mix(.86, .42 + .12 * rnd, dome);
  } else if (k == 1) { // big dressed blocks, chipped and streaked
    vec3 b = course(uv, vec2(4, 7), .5, .0); float rnd = h1(b.yz + 2.); float d = b.x + (fb(uv, vec2(20), 4) - .5) * .06;
    float j = smoothstep(.012, .065, d); float pit = smoothstep(.60, .74, fb(uv + .37, vec2(26), 4));
    m.h = j * (.72 + .13 * rnd) + (mid - .5) * .30 * j + (fine - .5) * .14 - pit * .16; m.c = vec3(.50 + .20 * rnd) * mix(.40, 1., j) * (.62 + .76 * mid) * mix(vec3(1), vec3(.94, 1.03, .90), smoothstep(.5, .8, fb(uv + .7, vec2(5), 4))); m.r = .78 - .16 * mid;
  } else if (k == 2) { // brick
    vec3 b = course(uv, vec2(6, 18), .5, 0.); float rnd = h1(b.yz + 8.); float d = b.x + (fb(uv, vec2(40), 3) - .5) * .10; float j = smoothstep(.06, .17, d);
    m.h = j * (.62 + .24 * rnd) + (fine - .5) * .22; m.c = mix(vec3(.52, .56, .60) * .72, vec3(.46 + .34 * rnd) * mix(vec3(1.12, .92, .86), vec3(.8, .82, .9), h1(b.yz + 1.)), j) * (.7 + .6 * mid); m.r = .84;
  } else if (k == 3) { // planks along v
    float n = 6., x = uv.x * n, id = mod(floor(x), n), f = fract(x); float gap = smoothstep(.0, .05, min(f, 1. - f));
    float g = fb(vec2(uv.x + h1(vec2(id, 1.)) * 1., uv.y), vec2(64, 3), 4), ring = .5 + .5 * sin((g * 9. + uv.x * 62.8318) ); float knot = fb(uv + id * .13, vec2(9, 4), 4);
    m.h = gap * (.66 + .16 * h1(vec2(id, 4.))) + (g - .5) * .28 + (ring - .5) * .06; m.c = vec3(.36 + .24 * h1(vec2(id, 2.))) * (.62 + .60 * g) * mix(.35, 1., gap) * (.80 + .4 * knot); m.r = .70 + .14 * g;
  } else if (k == 4) { // fish-scale slates
    vec2 n = vec2(9, 12); float best = 0.; vec2 who = vec2(0);
    for (int i = 1; i >= 0; i--) { vec2 q = uv * n; float row = floor(q.y) + float(i); float sx = .5 * mod(row, 2.); vec2 c = vec2(floor(q.x + sx) + .5 - sx, row); vec2 o = q - c; o.y = -o.y; float d = max(abs(o.x) - .47, length(vec2(o.x, max(o.y - .55, 0.))) - .5);
      if (d < 0. && o.y > -.2) { best = .35 + .45 * (o.y + .2) / 1.3; who = mod(vec2(floor(q.x + sx), row), n); break; } }
    float rnd = h1(who + 3.); m.h = best + (fine - .5) * .12 + rnd * .08; m.c = vec3(.34 + .34 * rnd) * (.7 + .6 * mid) * mix(.4, 1., smoothstep(.0, .3, best)); m.r = .46 + .2 * rnd;
  } else if (k == 5) { // iron: hammered, rusting
    float ham = fb(uv, vec2(14), 3), rust = smoothstep(.52, .70, fb(uv + .21, vec2(7), 5)); m.h = .5 + (ham - .5) * .5 + rust * (fine - .4) * .5;
    m.c = mix(vec3(.52 + .2 * fine), vec3(.66, .36, .22) * (.6 + .7 * fine), rust * .75); m.r = mix(.40, .88, rust) + (ham - .5) * .2;
  } else if (k == 6) { // heavy wool
    vec2 q = uv * 64.; float w = sin(q.x * 6.2832) * sin(q.y * 6.2832), tw = .5 + .5 * sin((q.x + q.y) * 6.2832); float worn = fb(uv, vec2(5), 5);
    m.h = .5 + w * .10 + tw * .14 + (fb(uv, vec2(24), 3) - .5) * .5; m.c = vec3(.50) * (.72 + .30 * tw) * (.62 + .76 * worn); m.r = .92;
  } else if (k == 7) { // leather: creased and scuffed
    vec2 q = uv * 22., i = floor(q), f = fract(q); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); float d = length(g + h2(mod(i + g, 22.)) - f); if (d < a) { b = a; a = d; } else b = min(b, d); }
    float cr = smoothstep(.0, .16, b - a), sc = smoothstep(.55, .75, fb(uv + .5, vec2(8, 14), 5)); m.h = .3 + cr * .38 + (mid - .5) * .5; m.c = vec3(.46) * (.55 + .45 * cr) * (.7 + .6 * mid) + sc * .13; m.r = .46 + .18 * mid + sc * .16;
  } else if (k == 8) { // skin: pores and blotches
    float bl = fb(uv, vec2(5), 5); m.h = .5 + (fb(uv, vec2(48), 3) - .5) * .5 + (mid - .5) * .4; m.c = mix(vec3(.54, .50, .47), vec3(.50, .33, .31), smoothstep(.45, .75, bl)) * (.82 + .36 * mid); m.r = .54 + .14 * fine;
  } else if (k == 9) { // steel: drawn, nicked, stained
    float br = fb(uv, vec2(3, 90), 4), st = smoothstep(.55, .78, fb(uv + .6, vec2(6), 5)), nick = smoothstep(.72, .80, fb(uv + .1, vec2(40, 9), 3));
    m.h = .5 + (br - .5) * .25 - nick * .3; m.c = mix(vec3(.52), vec3(.40, .31, .26), st * .7) * (.82 + .36 * br); m.r = .26 + .18 * br + st * .28;
  } else { // carved stone: fine, weathered
    float lich = smoothstep(.58, .72, fb(uv + .13, vec2(8), 5)); m.h = .5 + (mid - .5) * .55 + (fine - .5) * .34; m.c = vec3(.50) * (.60 + .80 * mid) * (.8 + .4 * fine) * mix(vec3(1), vec3(.86, .96, .82), lich); m.r = .80;
  }
  return m;
}
void main() {
  int k = int(u.a.x + .5); float e = 1.0 / 1024.0; vec2 uv = i_uv;
  Mat m = surf(k, uv);
  float hx = surf(k, uv + vec2(e, 0)).h - surf(k, uv - vec2(e, 0)).h, hy = surf(k, uv + vec2(0, e)).h - surf(k, uv - vec2(0, e)).h;
  float soft = 0.0; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; soft += surf(k, uv + vec2(cos(a), sin(a)) * .012).h; } soft /= 8.0;
  vec2 s = -vec2(hx, hy) * (k == 0 ? 13.0 : k == 1 ? 11.0 : 9.0);
  s /= sqrt(1.0 + dot(s, s));
  o_a = vec4(sqrt(clamp(m.c, 0., 1.)), clamp(m.h, 0., 1.));
  o_b = vec4(s * .5 + .5, clamp(m.r, .05, 1.), clamp(1.0 - max(soft - m.h, 0.) * 2.6, .25, 1.));
}
