// The night: a vast low moon, cloud torn across it, and a glow that follows the horizon.
vec3 moon_tint(float blood) { return mix(vec3(1.0, 0.90, 0.74), vec3(1.0, 0.115, 0.055), blood); }
vec3 haze_tint(float blood) { return mix(vec3(0.0125, 0.0175, 0.0320), vec3(0.034, 0.0050, 0.0075), blood); }
vec3 sky(vec3 d, vec3 m, float blood, float time, bool sharp) {
  float up = max(d.y, 0.0);
  vec3 c = mix(haze_tint(blood) * 1.5, mix(vec3(0.0022, 0.0034, 0.0085), vec3(0.0075, 0.0012, 0.0030), blood), pow(clamp(up * 1.5, 0.0, 1.0), 0.55));
  float near = max(dot(d, m), 0.0);
  vec3 tint = moon_tint(blood);
  c += tint * (0.012 * pow(near, 6.0) + 0.035 * pow(near, 40.0) + 0.085 * pow(near, 160.0));
  // a red breath along the rooftops even on the first night
  c += vec3(0.030, 0.0045, 0.0040) * exp(-up * 9.0) * (0.35 + 0.65 * pow(near, 3.0));
  vec3 r = normalize(cross(vec3(0, 1, 0), m)), u = cross(m, r);
  vec2 q = vec2(dot(d, r), dot(d, u)) / 0.100;
  float rr = length(q);
  float disc = near > 0.5 ? 1.0 - smoothstep(0.985, 1.0, rr) : 0.0;
  if (sharp && disc < 1.0) {
    vec2 g = d.xz / (d.y + 0.35) * 90.0; vec2 id = floor(g);
    float s = h21(id);
    if (s > 0.985) { vec2 o = fract(g) - 0.3 - 0.4 * h22(id); c += (1.0 - disc) * vec3(0.7, 0.8, 1.0) * smoothstep(0.10, 0.0, length(o)) * (s - 0.985) * 40.0 * smoothstep(0.05, 0.35, up) * (0.7 + 0.3 * sin(time * 2.0 + s * 900.0)); }
  }
  if (disc > 0.0) {
    float z = sqrt(max(1.0 - rr * rr, 0.0));
    float sea = smoothstep(0.42, 0.62, fbm(q * 1.7 + 3.0));
    float pock = fbm(q * 6.0 + 9.0);
    float crater = 0.0;
    for (int i = 0; i < 3; i++) { vec2 k = q * (2.2 + 1.9 * float(i)) + float(i) * 7.7; vec2 id = floor(k); vec2 o = fract(k) - 0.5 - 0.5 * (h22(id) - 0.5); float l = length(o); crater += (smoothstep(0.20, 0.16, l) - smoothstep(0.26, 0.20, l) * 1.4) * step(0.45, h21(id + 4.0)) * 0.10; }
    float lum = (1.25 - 0.62 * sea + 0.25 * (pock - 0.5) + crater) * (0.62 + 0.38 * z);
    c = mix(c, tint * lum * mix(0.95, 1.0, blood), disc);
  }
  // cloud in long torn bands, lit from behind near the moon
  vec2 w = d.xz / (up + 0.16);
  float n = fbm(w * vec2(0.55, 1.5) + vec2(time * 0.006, time * 0.002));
  if (sharp) n = mix(n, fbm(w * vec2(2.1, 5.2) - vec2(time * 0.010, 0.0)), 0.30);
  float cl = smoothstep(0.46, 0.78, n) * smoothstep(0.0, 0.10, up);
  vec3 lit = haze_tint(blood) * 0.9 + tint * (0.13 * pow(near, 26.0) + 0.010 * pow(near, 3.0)) * (1.0 - 0.6 * smoothstep(0.6, 0.85, n));
  return mix(c, lit, cl * 0.88);
}
