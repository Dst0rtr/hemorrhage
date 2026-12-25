#version 450
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "noise.glsl"
#include "sky.glsl"
layout(std140, set = 3, binding = 0) uniform FrameU { FRAME_BLOCK } u;
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_surf;
layout(location = 2) out float o_dist;
void main() {
  vec4 p = u.inv * vec4(i_uv.x * 2.0 - 1.0, 1.0 - i_uv.y * 2.0, 1.0, 1.0);
  o_color = vec4(sky(normalize(p.xyz / p.w - u.cam.xyz), u.moon.xyz, u.cam.w, u.misc.x, true), 0.0); // no pen strokes on the sky
  o_surf = vec4(0, 0, 0, 1);
  o_dist = 1000.0;
}
