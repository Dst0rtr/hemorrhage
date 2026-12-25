float shadow_at(sampler2DShadow m, mat4 svp, vec3 w, vec3 n, float rot, int taps, float wide) {
  vec4 h = svp * vec4(w + n * 0.035, 1.0);
  vec3 p = h.xyz / h.w;
  vec2 uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 || p.z > 1.0) return 1.0;
  float s = 0.0;
  for (int i = 0; i < taps; i++) {
    float r = sqrt((float(i) + 0.5) / float(taps)), a = float(i) * 2.39996 + rot;
    s += texture(m, vec3(uv + vec2(cos(a), sin(a)) * r * wide, p.z - 0.0008));
  }
  return s / float(taps);
}
