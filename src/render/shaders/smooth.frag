#version 450
// Edge smoothing on the finished picture (after Timothy Lottes' FXAA).
layout(set = 2, binding = 0) uniform sampler2D src;
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
float L(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec2 p = 1.0 / vec2(textureSize(src, 0));
  vec3 m = texture(src, i_uv).rgb;
  float nw = L(texture(src, i_uv + vec2(-1, -1) * p).rgb), ne = L(texture(src, i_uv + vec2(1, -1) * p).rgb);
  float sw = L(texture(src, i_uv + vec2(-1, 1) * p).rgb), se = L(texture(src, i_uv + vec2(1, 1) * p).rgb), c = L(m);
  float lo = min(c, min(min(nw, ne), min(sw, se))), hi = max(c, max(max(nw, ne), max(sw, se)));
  if (hi - lo < max(0.03, hi * 0.10)) { o_color = vec4(m, 1.0); return; }
  vec2 d = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
  float red = max((nw + ne + sw + se) * 0.03125, 0.0078);
  d = clamp(d / (min(abs(d.x), abs(d.y)) + red), -8.0, 8.0) * p;
  vec3 a = 0.5 * (texture(src, i_uv + d * (1.0 / 3.0 - 0.5)).rgb + texture(src, i_uv + d * (2.0 / 3.0 - 0.5)).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture(src, i_uv - d * 0.5).rgb + texture(src, i_uv + d * 0.5).rgb);
  float l = L(b);
  o_color = vec4(l < lo || l > hi ? a : b, 1.0);
}
