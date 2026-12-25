#version 450
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "noise.glsl"
#include "sky.glsl"
#include "shade.glsl"
// Fog, marched through the moon's shadow so its light falls in shafts. rgb is light gained, a what survives.
layout(set = 2, binding = 0) uniform sampler2D dist_map;
layout(set = 2, binding = 1) uniform sampler2DShadow shadow_map;
layout(std140, set = 3, binding = 0) uniform FrameU { FRAME_BLOCK } u;
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
float mist(vec3 p) {
  float t = u.misc.x;
  float n = vnoise(p.xz * 0.23 + vec2(t * 0.10, t * 0.05) + p.y * 0.3) * 0.65 + vnoise(p.xz * 0.71 - vec2(t * 0.13, 0.0) + p.y * 0.9) * 0.35;
  return 0.0075 + 0.075 * exp(-max(p.y, 0.0) * 0.85) * smoothstep(0.25, 0.85, n) + 0.013 * exp(-max(p.y, 0.0) * 0.16);
}
void main() {
  vec4 h = u.inv * vec4(i_uv.x * 2.0 - 1.0, 1.0 - i_uv.y * 2.0, 1.0, 1.0);
  vec3 d = normalize(h.xyz / h.w - u.cam.xyz);
  float full = texture(dist_map, i_uv - 0.5 / vec2(textureSize(dist_map, 0))).r, end = min(full, 46.0), blood = u.cam.w;
  const int N = 28;
  float j = ign(gl_FragCoord.xy), keep = 1.0; vec3 sum = vec3(0);
  float mu = dot(d, u.sun.xyz), g = 0.62;
  float phase = 0.30 + 0.70 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5) * 0.30;
  vec3 moon = mix(vec3(0.50, 0.64, 1.0), vec3(1.0, 0.12, 0.07), blood) * 0.30 * phase;
  vec3 amb = haze_tint(blood) * 1.0;
  float a = 0.0;
  for (int i = 0; i < N; i++) {
    float b = end * pow((float(i) + 1.0) / float(N), 1.6), s = b - a;
    vec3 p = u.cam.xyz + d * (a + s * j);
    float dens = mist(p) * u.misc.w, k = exp(-dens * s);
    vec3 l = amb + moon * shadow_at(shadow_map, u.svp, p, vec3(0), j * 6.28, 1, 0.0006);
    for (int q = 0; q < int(u.misc.y); q++) {
      vec4 e = u.lights[q * 2]; vec3 o = e.xyz - p; float r2 = dot(o, o);
      if (r2 < e.w * e.w) { float w = 1.0 - r2 / (e.w * e.w); l += u.lights[q * 2 + 1].rgb * w * w / (0.5 + r2) * 0.085; }
    }
    sum += keep * (1.0 - k) * l; keep *= k; a = b;
  }
  // past the shadow map the city sinks into plain haze
  if (full > 46.0 && full < 900.0) { float k = exp(-(full - 46.0) * 0.0085); sum += keep * (1.0 - k) * (amb * 1.15 + moon * 0.10); keep *= k; }
  o_color = vec4(sum, keep);
}
