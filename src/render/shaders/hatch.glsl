// Pen strokes that stay stuck to a surface. `p` is a place on it, `n` which way it faces there,
// `tone` how much light it has (0..1), `size` strokes a metre at one metre away.
float stroke(vec2 q, float w, float seed) {
  // every line is ruled by hand: it wanders, and lifts off now and then
  float id = floor(q.y), wob = vnoise(vec2(q.x * 0.35 + id * 7.3, seed)) - 0.5;
  float y = abs(fract(q.y + wob * 0.55) - 0.5), aa = clamp(fwidth(q.y), 0.02, 0.5);
  float press = 0.65 + 0.7 * vnoise(vec2(q.x * 0.9 + seed, id * 3.1));
  return 1.0 - smoothstep(w * press * 0.5 - aa * 0.5, w * press * 0.5 + aa * 0.5, y);
}
float strokes(vec2 q, float tone) {
  float a = 0.0;
  float w1 = clamp((0.62 - tone) * 1.35, 0.0, 0.8), w2 = clamp((0.36 - tone) * 1.7, 0.0, 0.7), w3 = clamp((0.17 - tone) * 3.0, 0.0, 0.7);
  if (w1 > 0.0) a = max(a, stroke(vec2(q.x * 0.80 + q.y * 0.60, q.y * 0.80 - q.x * 0.60), w1, 1.0));
  if (w2 > 0.0) a = max(a, stroke(vec2(q.x * 0.72 - q.y * 0.69, q.y * 0.72 + q.x * 0.69), w2, 5.0));
  if (w3 > 0.0) a = max(a, stroke(vec2(q.x * 0.17 + q.y * 0.98, q.y * 0.17 - q.x * 0.98), w3, 9.0));
  return a;
}
float hatch(vec3 p, vec3 n, float tone, float dist, float size) {
  vec3 b = abs(n); vec2 q = b.y > b.x && b.y > b.z ? p.xz : (b.x > b.z ? p.zy : p.xy);
  // keep strokes about as wide on the page however far off they are
  float o = log2(size / max(dist, 0.3)), lo = floor(o), f = smoothstep(0.35, 0.65, o - lo);
  float a = f < 1.0 ? strokes(q * exp2(lo), tone) : 0.0, c = f > 0.0 ? strokes(q * exp2(lo + 1.0), tone) : 0.0;
  return mix(a, c, f);
}
