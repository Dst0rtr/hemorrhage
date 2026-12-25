#version 450
struct Quad { vec4 rect; vec4 uv; vec4 color; vec4 param; };
layout(std430, set = 0, binding = 0) readonly buffer QuadBuf { Quad q[]; } quad_buf;
layout(std140, set = 1, binding = 0) uniform UiU { vec4 res; } u;
layout(location = 0) out vec2 o_uv;
layout(location = 1) out vec4 o_col;
layout(location = 2) out vec4 o_param;
layout(location = 3) out vec4 o_local;
const vec2 C[6] = vec2[6](vec2(0,0), vec2(1,0), vec2(0,1), vec2(0,1), vec2(1,0), vec2(1,1));
void main() {
  Quad q = quad_buf.q[gl_VertexIndex / 6];
  vec2 c = C[gl_VertexIndex % 6];
  vec2 p = q.rect.xy + q.rect.zw * c;
  float s = sin(q.param.w), k = cos(q.param.w);
  vec2 m = q.rect.xy + q.rect.zw * 0.5, d = p - m;
  p = m + vec2(d.x * k - d.y * s, d.x * s + d.y * k);
  o_uv = mix(q.uv.xy, q.uv.zw, c);
  o_col = q.color; o_param = q.param;
  o_local = vec4((c - 0.5) * q.rect.zw, q.rect.zw * 0.5);
  gl_Position = vec4(p.x / u.res.x * 2.0 - 1.0, 1.0 - p.y / u.res.y * 2.0, 0.0, 1.0);
}
