// The leads' masks. `q` is in head space in metres: x to the character's left, y up from the neck, z out.
// Returns colour in rgb and how much of it is ink or glow (which light must not touch) in a.
// Shapes are few, big and black: they have to read when the whole head is thirty pixels high.
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
// Below zero inside the corner-cut shape a, b, c, wound either way.
float tri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c; float w = sign(e0.y * e2.x - e0.x * e2.y);
  vec2 v0 = p - a, v1 = p - b, v2 = p - c;
  return max(max(w * (v0.x * e0.y - v0.y * e0.x) / length(e0), w * (v1.x * e1.y - v1.y * e1.x) / length(e1)), w * (v2.x * e2.y - v2.y * e2.x) / length(e2));
}
vec4 face(vec3 q, int who) {
  vec2 f = q.xy * 100.0, p = vec2(abs(f.x), f.y); // centimetres
  float aa = max(fwidth(f.y), 0.02), pen = aa * 0.45; // from afar, strokes keep a pen's width
  vec3 ink = vec3(0.004, 0.003, 0.006), bone = vec3(0.86, 0.84, 0.80), iron = vec3(0.050, 0.046, 0.058);
  vec4 o = vec4(who == 1 ? iron : bone, 0.0);
  vec4 pale = vec4(0.80, 0.78, 0.74, 1.0), dark = vec4(ink, 1.0), hot = vec4(2.6, 0.03, 0.03, 1.0);
  // eyes: a blade's cut, high at the outside
  float eye = tri(p, vec2(1.25, 11.6), vec2(8.0, 14.9), vec2(5.4, 10.1));
  float hole = smoothstep(aa, -aa, eye - 0.10);
  if (who == 0) {
    o = mix(o, dark, hole);
    o = mix(o, hot, smoothstep(aa, -aa, seg(p, vec2(3.3, 11.75), vec2(5.7, 12.75)) - max(0.27, pen * 1.3)));
    // the hour hand, brow to chin, with its spade
    float hand = abs(f.x) - mix(0.10, 0.42, smoothstep(3.0, 16.0, f.y)) - pen * 0.5;
    hand = min(hand, abs(f.x) * 1.5 + abs(f.y - 15.6) * 0.62 - 1.25);
    o = mix(o, dark, smoothstep(aa, -aa, hand));
    // cracked, on one side only
    float c = min(min(seg(f, vec2(5.2, 10.4), vec2(4.2, 9.3)), seg(f, vec2(4.2, 9.3), vec2(5.0, 8.1))), seg(f, vec2(5.0, 8.1), vec2(3.5, 5.0)));
    c = min(c, seg(f, vec2(5.0, 8.1), vec2(6.6, 7.4)));
    o = mix(o, dark, smoothstep(aa, -aa, c - max(0.13, pen)));
  } else if (who == 1) {
    // black iron, lit from inside, and a grin of nails
    o = mix(o, hot, smoothstep(aa, -aa, eye + 0.35));
    float saw = abs(fract(p.x * 0.62) - 0.5) * 2.0, mid = 6.9 + p.x * 0.42;
    float teeth = abs(f.y - mid) - 1.05 * (1.0 - 0.75 * saw) * smoothstep(4.9, 3.4, p.x);
    o = mix(o, pale, smoothstep(aa, -aa, teeth) * step(p.x, 4.9));
  } else {
    // blindfolded in lacquer; an organ's pipes for a mouth
    float band = abs(f.y - 13.3 - p.x * 0.12) - 1.75;
    o = mix(o, dark, smoothstep(aa, -aa, band));
    o = mix(o, hot, smoothstep(aa, -aa, abs(f.x) * 1.7 + abs(f.y - 13.5) - 1.15));
    float pipe = abs(fract(p.x * 0.80 + 0.5) - 0.5) / 0.80 - 0.26;
    o = mix(o, dark, smoothstep(aa, -aa, max(pipe, max(f.y - 9.0 + p.x * 0.35, 4.4 + p.x * 0.42 - f.y))) * step(p.x, 4.4));
  }
  return o;
}
