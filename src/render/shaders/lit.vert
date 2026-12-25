#version 450
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
// Static meshes, instanced parts and skinned bodies share this; base.z picks which.
layout(std430, set = 0, binding = 0) readonly buffer VtxBuf { Vtx v[]; } vtx_buf;
layout(std430, set = 0, binding = 1) readonly buffer InstBuf { Inst i[]; } inst_buf;
layout(std430, set = 0, binding = 2) readonly buffer BoneBuf { vec4 b[]; } bone_buf;
layout(std140, set = 1, binding = 0) uniform FrameU { FRAME_BLOCK } u;
layout(std140, set = 1, binding = 1) uniform DrawU { uvec4 base; vec4 col; vec4 param; } d;
layout(location = 0) out vec3 o_pos;
layout(location = 1) out vec3 o_nrm;
layout(location = 2) out vec4 o_col;
layout(location = 3) out vec4 o_param;
layout(location = 4) out vec4 o_tex;   // where the material is stuck, and which it is
layout(location = 5) out vec4 o_tnrm;  // the same for its normal, and baked occlusion
void main() {
  Vtx v = vtx_buf.v[gl_VertexIndex];
  vec4 p = vec4(v.pos.xyz, 1.0);
  vec3 w = v.pos.xyz, n = v.nrm.xyz;
  o_col = vec4(v.col.rgb, 1.0) * d.col; o_param = d.param;
  o_tex = v.pos; o_tnrm = v.nrm;
  if (d.base.z == 1u) {
    Inst k = inst_buf.i[gl_InstanceIndex + d.base.x];
    w = vec3(dot(k.r0, p), dot(k.r1, p), dot(k.r2, p));
    vec3 s2 = vec3(dot(vec3(k.r0.x, k.r1.x, k.r2.x), vec3(k.r0.x, k.r1.x, k.r2.x)),
                   dot(vec3(k.r0.y, k.r1.y, k.r2.y), vec3(k.r0.y, k.r1.y, k.r2.y)),
                   dot(vec3(k.r0.z, k.r1.z, k.r2.z), vec3(k.r0.z, k.r1.z, k.r2.z)));
    vec3 q = n / max(s2, vec3(1e-8));
    n = vec3(dot(k.r0.xyz, q), dot(k.r1.xyz, q), dot(k.r2.xyz, q));
    o_col = k.color; o_param = vec4(k.param.xy, 0.0, k.param.w); o_tex.w = k.param.z;
  } else if (d.base.z == 2u) {
    uint ids = uint(v.skin.x), ws = uint(v.skin.y);
    vec4 wt = vec4(float(ws & 255u), float((ws >> 8) & 255u), float((ws >> 16) & 255u), 0.0) / 255.0;
    wt.w = max(1.0 - wt.x - wt.y - wt.z, 0.0);
    // rounding can push the sum past one, which would drag a body away from the origin
    wt /= wt.x + wt.y + wt.z + wt.w;
    vec4 r0 = vec4(0), r1 = vec4(0), r2 = vec4(0);
    for (int i = 0; i < 4; i++) {
      uint b = d.base.w + ((ids >> (5 * i)) & 31u) * 3u;
      r0 += bone_buf.b[b] * wt[i]; r1 += bone_buf.b[b + 1u] * wt[i]; r2 += bone_buf.b[b + 2u] * wt[i];
    }
    w = vec3(dot(r0, p), dot(r1, p), dot(r2, p));
    n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n));
  }
  if (d.base.z == 3u) { o_tex = vec4(v.skin.xyz, v.pos.w); o_tnrm = vec4(0, 0, 1, v.nrm.w); }
  o_pos = w; o_nrm = n;
  gl_Position = (d.base.y == 1u ? u.svp : u.vp) * vec4(w, 1.0);
}
