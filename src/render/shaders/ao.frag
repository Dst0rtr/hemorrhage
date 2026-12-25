#version 450
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "noise.glsl"
layout(set = 2, binding = 0) uniform sampler2D dist_map;
layout(set = 2, binding = 1) uniform sampler2D surf_map;
layout(std140, set = 3, binding = 0) uniform FrameU { FRAME_BLOCK } u;
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
vec3 ray(vec2 uv) { vec4 h = u.inv * vec4(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 1.0, 1.0); return normalize(h.xyz / h.w - u.cam.xyz); }
void main() {
  // the middle of a half-size texel is a corner between four pixels; lean to one so every pass picks the same
  vec2 at = i_uv - 0.5 / vec2(textureSize(dist_map, 0));
  float d = texture(dist_map, at).r;
  if (d > 60.0) { o_color = vec4(1); return; }
  vec3 p = u.cam.xyz + ray(at) * d, n = normalize(texture(surf_map, at).xyz);
  float rot = ign(gl_FragCoord.xy) * 6.2832, occ = 0.0;
  vec2 asp = vec2(1.0, float(textureSize(dist_map, 0).x) / float(textureSize(dist_map, 0).y));
  float reach = 0.62 / d * 0.62;
  for (int i = 0; i < 14; i++) {
    float r = (float(i) + 0.6) / 14.0, a = float(i) * 2.39996 + rot;
    vec2 uv = at + vec2(cos(a), sin(a)) * asp * r * r * min(reach, 0.16);
    vec3 q = u.cam.xyz + ray(uv) * texture(dist_map, uv).r - p;
    float l2 = dot(q, q);
    occ += max(dot(q, n) - 0.03 - d * 0.0012, 0.0) / (l2 + 0.012) * smoothstep(0.9, 0.2, sqrt(l2)) * 0.36;
  }
  o_color = vec4(pow(clamp(1.0 - occ / 14.0 * 2.4, 0.0, 1.0), 1.5));
}
