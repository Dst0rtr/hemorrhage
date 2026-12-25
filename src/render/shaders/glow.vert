#version 450
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
layout(std430, set = 0, binding = 0) readonly buffer VtxBuf { Vtx v[]; } vtx_buf;
layout(std430, set = 0, binding = 1) readonly buffer InstBuf { Inst i[]; } inst_buf;
layout(std140, set = 1, binding = 0) uniform FrameU { FRAME_BLOCK } u;
layout(std140, set = 1, binding = 1) uniform DrawU { uvec4 base; } d;
layout(location = 0) out vec2 o_uv;
layout(location = 1) out vec4 o_col;
layout(location = 2) out vec4 o_param;
void main() {
  Vtx v = vtx_buf.v[gl_VertexIndex];
  Inst n = inst_buf.i[gl_InstanceIndex + d.base.x];
  vec4 p = vec4(v.pos.xyz, 1.0);
  o_uv = v.pos.xy;
  o_col = n.color;
  o_param = n.param;
  vec3 w = vec3(dot(n.r0, p), dot(n.r1, p), dot(n.r2, p));
  if (n.param.y > 0.5) {
    // a weapon-arc slice carries its four corners instead of a matrix
    vec2 c = v.pos.xy + 0.5;
    w = mix(mix(n.r0.xyz, n.r1.xyz, c.x), mix(n.r2.xyz, vec3(n.r0.w, n.r1.w, n.r2.w), c.x), c.y);
  }
  gl_Position = u.vp * vec4(w, 1.0);
}
