#version 450
layout(set = 2, binding = 0) uniform sampler2D src;
layout(std140, set = 3, binding = 0) uniform StepU { vec4 a; } u; // first pass
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
vec3 g(vec2 o, vec2 px) { vec3 c = min(texture(src, i_uv + o * px).rgb, vec3(24.0)); return u.a.x > 0.5 ? c / (1.0 + dot(c, vec3(0.3, 0.6, 0.1)) * 0.25) : c; }
void main() {
  vec2 p = 1.0 / vec2(textureSize(src, 0));
  vec3 c = g(vec2(0), p) * 0.125;
  c += (g(vec2(-1, -1), p) + g(vec2(1, -1), p) + g(vec2(-1, 1), p) + g(vec2(1, 1), p)) * 0.125;
  c += (g(vec2(-2, 0), p) + g(vec2(2, 0), p) + g(vec2(0, -2), p) + g(vec2(0, 2), p)) * 0.0625;
  c += (g(vec2(-2, -2), p) + g(vec2(2, -2), p) + g(vec2(-2, 2), p) + g(vec2(2, 2), p)) * 0.03125;
  if (u.a.x > 0.5) { float l = dot(c, vec3(0.3, 0.6, 0.1)); c *= smoothstep(0.10, 0.9, l); }
  o_color = vec4(c, 1.0);
}
