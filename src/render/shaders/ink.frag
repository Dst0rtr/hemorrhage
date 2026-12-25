#version 450
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "noise.glsl"
// Turns the lit picture into a drawn page: outlines, pen strokes, flat tones. sun.w picks the hand.
layout(set = 2, binding = 0) uniform sampler2D scene;
layout(set = 2, binding = 1) uniform sampler2D bloom;
layout(set = 2, binding = 2) uniform sampler2D surf_map;
layout(set = 2, binding = 3) uniform sampler2D dist_map;
layout(set = 2, binding = 4) uniform sampler2D mark_map; // a: strokes in 0..1, plus 2 on a body
layout(std140, set = 3, binding = 0) uniform FrameU { FRAME_BLOCK } u;
layout(std140, set = 3, binding = 1) uniform PostU { vec4 a; vec4 b; } k; // a: res.xy time punch, b: hurt desat fade blood
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
vec3 film(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float lum(vec3 c) { return dot(c, vec3(0.30, 0.59, 0.11)); }
float body(vec2 uv) { float a = texture(mark_map, uv).a; return step(1.5, a) * step(a, 3.5); }
// How far each pixel of a flat wall would be, seen from its neighbours: anything else is an edge.
float bend(float d, float a, float b) { return abs(1.0 / a + 1.0 / b - 2.0 / d) * d; }
float steps(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) + smoothstep(b - s, b + s, v); }
void main() {
  int hand = int(u.sun.w + 0.5);
  vec2 px = 1.0 / k.a.xy; float unit = k.a.y / 900.0, time = k.a.z, punch = k.a.w;
  vec2 at = gl_FragCoord.xy;
  // the pen never quite runs true
  vec2 wob = (vec2(vnoise(at / (17.0 * unit)), vnoise(at / (17.0 * unit) + 50.0)) - 0.5) * px * unit * 1.6;
  vec2 uv = i_uv + wob;
  float d = texture(dist_map, uv).r, me = body(uv);
  vec3 n = texture(surf_map, uv).xyz;
  // outlines, fat round bodies and thin inside them, swelling and thinning along their length
  float swell = 0.65 + 0.7 * vnoise(at / (60.0 * unit) + 9.0);
  float closeness = clamp(5.0 / d, 0.35, 1.15);
  float fat = unit * (hand == 2 ? 2.5 : 2.1) * swell * closeness;
  float line = 0.0, rimb = 0.0, away = 0.0;
  const vec2 D[4] = vec2[4](vec2(1, 0), vec2(0, 1), vec2(0.707, 0.707), vec2(0.707, -0.707));
  for (int i = 0; i < 4; i++) {
    vec2 o = D[i] * px * fat;
    float a = texture(dist_map, uv + o).r, b = texture(dist_map, uv - o).r;
    line = max(line, smoothstep(0.035, 0.075, bend(d, a, b)) * (d < 900.0 || min(a, b) < 900.0 ? 1.0 : 0.0));
    float ba = body(uv + o), bb = body(uv - o);
    rimb = max(rimb, max(abs(ba - me), abs(bb - me)));
    vec2 t = D[i] * px * unit * 1.0;
    vec3 na = texture(surf_map, uv + t).xyz, nb = texture(surf_map, uv - t).xyz;
    line = max(line, smoothstep(0.55, 1.0, length(na - nb)) * (me > 0.5 ? 0.9 : 0.75) * step(d, 60.0) * smoothstep(45.0, 14.0, d));
    vec2 w = D[i] * px * fat * 2.1;
    away = max(away, max(body(uv + w), body(uv - w)));
  }
  line = max(line, rimb);
  // prints left behind have no outline of their own
  float own = texture(mark_map, i_uv).a, print_ = step(3.5, own);
  for (int i = 0; i < 4; i++) if (max(texture(mark_map, uv + D[i] * px * fat).a, texture(mark_map, uv - D[i] * px * fat).a) > 3.5 && me < 0.5) line = 0.0;
  if (print_ > 0.5) line = 0.0;
  float cov = own > 3.5 ? 0.0 : clamp(own - 2.0 * body(i_uv), 0.0, 1.0);
  vec3 c = texture(scene, i_uv).rgb;
  vec2 q = i_uv - 0.5; float r2 = dot(q * vec2(k.a.x / k.a.y, 1.0), q * vec2(k.a.x / k.a.y, 1.0));
  vec3 raw = c + texture(bloom, i_uv).rgb * (hand == 1 ? 0.05 : 0.10);
  // pages are bright in the middle and go to ink at the edges
  raw *= 1.0 - smoothstep(0.16, 0.85, r2) * 0.55;
  c = pow(film(max(raw, 0.0) * 2.1), vec3(1.0 / 2.2));
  float l = lum(c), hot = smoothstep(0.75, 1.0, l);
  float red = smoothstep(0.30, 0.55, (c.r - max(c.g, c.b) * 1.25) / (c.r + 0.02)) * smoothstep(0.06, 0.16, c.r);
  // haze swallows line and stroke with distance
  float near = exp(-max(d - 9.0, 0.0) * 0.030);
  float draw = line * mix(0.25, 1.0, near), mark = cov * mix(0.0, 1.0, near) * (1.0 - hot);
  if (d > 900.0 || print_ > 0.5) mark = 0.0;
  vec3 ink = vec3(0.020, 0.017, 0.022), p;
  float soft = max(fwidth(l), 0.012);
  if (hand == 1) {
    // black ink on old paper; the only colour is red
    if (d > 900.0) {
      // the sky is scored in long strokes, broken by the glow
      float s = abs(fract((i_uv.y * 118.0 + vnoise(vec2(i_uv.x * 5.0, floor(i_uv.y * 118.0))) * 0.5)) - 0.5) * 2.0;
      float lit = smoothstep(0.05, 0.62, l);
      float g = smoothstep(1.0 - lit * 1.15 - 0.15, 1.0 - lit * 1.15 + 0.15, s);
      p = mix(vec3(0.030), vec3(0.93, 0.905, 0.85), l > 0.55 ? smoothstep(0.50, 0.62, l) * 0.5 + 0.5 : g * 0.42);
    } else {
      float t = 0.045 + 0.20 * smoothstep(0.12 - soft, 0.12 + soft, l) + 0.27 * smoothstep(0.27 - soft, 0.27 + soft, l) + 0.40 * smoothstep(0.45 - soft, 0.45 + soft, l);
      p = vec3(0.965, 0.935, 0.875) * t;
    }
    p = mix(p, vec3(0.78, 0.018, 0.035) * (0.45 + 0.55 * smoothstep(0.14, 0.18, l) + 0.35 * smoothstep(0.40, 0.44, l)), red);
    mark *= 1.0 - red * 0.55;
    // bodies are cut out and pasted down: bare paper shows all round the ink
    p = mix(p, vec3(0.93, 0.90, 0.84), (1.0 - body(i_uv)) * away * step(rimb, 0.5) * smoothstep(26.0, 12.0, d) * 0.92);
    mark *= 1.0 - away * (1.0 - me);
  } else if (hand == 2) {
    // painted cels: few flat tones, deep violet shadow, jewel colour
    float t = 0.05 + 0.17 * smoothstep(0.10 - soft, 0.10 + soft, l) + 0.19 * smoothstep(0.23 - soft, 0.23 + soft, l) + 0.24 * smoothstep(0.40 - soft, 0.40 + soft, l) + 0.30 * smoothstep(0.62 - soft, 0.62 + soft, l);
    vec3 hue = c / max(l, 0.03);
    hue = max(mix(vec3(1.0), hue, 1.45), 0.0);
    p = clamp(hue * t, 0.0, 1.0);
    p = mix(p, vec3(0.13, 0.06, 0.24) * (0.5 + t * 2.0), (1.0 - smoothstep(0.08, 0.32, l)) * 0.60 * (1.0 - red));
    if (d > 900.0) p = mix(p, mix(vec3(0.05, 0.03, 0.15), vec3(0.32, 0.20, 0.52), smoothstep(0.08, 0.40, l)), 1.0 - smoothstep(0.42, 0.50, l));
    mark *= 0.80; ink = vec3(0.030, 0.012, 0.055);
  } else {
    // two plates and a dot screen: teal for the moon, hot red for fire and blood, bone for paper
    float warm = smoothstep(-0.02, 0.10, c.r - c.b);
    mat2 m = mat2(0.866, 0.5, -0.5, 0.866);
    vec2 g = m * at / (5.6 * unit); float dot_ = length(fract(g) - 0.5) * 1.414;
    float v = clamp(l * 1.25 - 0.02, 0.0, 0.999) * 3.0, lo = floor(v), f = v - lo;
    float on = smoothstep(-0.08, 0.08, smoothstep(0.12, 0.88, f) * 1.06 - dot_);
    const vec3 C[4] = vec3[4](vec3(0.030, 0.018, 0.070), vec3(0.075, 0.130, 0.330), vec3(0.080, 0.560, 0.600), vec3(0.900, 0.960, 0.860));
    const vec3 W[4] = vec3[4](vec3(0.060, 0.010, 0.050), vec3(0.420, 0.020, 0.130), vec3(0.960, 0.200, 0.130), vec3(1.000, 0.870, 0.560));
    int i0 = int(lo), i1 = min(i0 + 1, 3);
    p = mix(mix(C[i0], C[i1], on), mix(W[i0], W[i1], on), warm);
    p = mix(p, vec3(0.90, 0.03, 0.11), red);
    mark *= 0.35; ink = vec3(0.030, 0.010, 0.055);
    // a cut-out edge of bare paper round every body
    p = mix(p, vec3(0.97, 0.94, 0.86), (1.0 - body(i_uv)) * away * step(rimb, 0.5) * 0.9);
  }
  if (print_ > 0.5 && own < 6.0) p = hand == 1 ? vec3(0.74, 0.020, 0.040) : hand == 2 ? vec3(0.86, 0.06, 0.22) : vec3(0.86, 0.07, 0.06);
  p = mix(p, ink, clamp(mark, 0.0, 1.0));
  if (me < 0.5) draw *= 1.0 - 0.9 * smoothstep(0.93, 0.99, l) * step(d, 900.0);
  p = mix(p, ink, clamp(draw, 0.0, 1.0));
  // a heavy blow: lines burst from the middle, and for an instant the page turns over
  if (punch > 0.05) {
    float a = atan(q.y, q.x * k.a.x / k.a.y) * 38.0, id = floor(a), seed = floor(time * 24.0);
    float len = h21(vec2(id, seed)), w = abs(fract(a) - 0.5) * 2.0;
    float spike = step(0.35, len) * smoothstep(0.0, 0.10, (sqrt(r2) - mix(0.72, 0.40, len * punch)) * 1.3 - w * 0.16);
    p = mix(p, hand == 1 ? vec3(0.02) : (hand == 2 ? vec3(0.03, 0.01, 0.05) : vec3(0.97, 0.94, 0.86)), spike * smoothstep(0.05, 0.4, punch));
    if (punch > 0.93) { float v = step(0.30, lum(p)); p = mix(vec3(0.95, 0.92, 0.86), vec3(0.03, 0.02, 0.03), v); p = mix(p, vec3(0.80, 0.02, 0.05), red); }
  }
  p = mix(p, vec3(lum(p)) * 0.8, k.b.y);
  p = mix(p, vec3(0.55, 0.0, 0.03), smoothstep(0.12, 0.55, r2) * k.b.x);
  // tooth of the paper
  p *= 1.0 - 0.055 * vnoise(at / (1.4 * unit)) * smoothstep(0.1, 0.6, lum(p));
  o_color = vec4(p * (1.0 - k.b.z), 1.0);
}
