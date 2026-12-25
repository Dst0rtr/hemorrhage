#version 450
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "noise.glsl"
#include "sky.glsl"
// Puts the picture together: occlusion, reflections in standing water, then the air in front of it all.
layout(set = 2, binding = 0) uniform sampler2D scene;
layout(set = 2, binding = 1) uniform sampler2D surf_map;
layout(set = 2, binding = 2) uniform sampler2D dist_map;
layout(set = 2, binding = 3) uniform sampler2D ao_map;
layout(set = 2, binding = 4) uniform sampler2D air_map;
layout(std140, set = 3, binding = 0) uniform FrameU { FRAME_BLOCK } u;
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
void main() {
  vec3 c = texture(scene, i_uv).rgb;
  float d = texture(dist_map, i_uv).r;
  vec2 px = 1.0 / vec2(textureSize(ao_map, 0));
  // gather the half-size maps from texels at a like distance
  float ao = 0.0, ws = 0.0; vec4 air = vec4(0);
  vec2 org = floor(i_uv / px - 0.5) + 0.5;
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
    vec2 uv = (org + vec2(x, y)) * px;
    float w = 1.0 / (0.02 + abs(texture(dist_map, uv - 0.5 / vec2(textureSize(dist_map, 0))).r - d) / max(d, 0.1));
    ao += texture(ao_map, uv).r * w; air += texture(air_map, uv) * w; ws += w;
  }
  ao /= ws; air /= ws;
  float lum = dot(c, vec3(0.3, 0.6, 0.1));
  c *= mix(ao, 1.0, smoothstep(0.35, 1.6, lum));
  vec4 s = texture(surf_map, i_uv);
  if (s.w < 0.32 && s.y > 0.5) {
    vec4 h = u.inv * vec4(i_uv.x * 2.0 - 1.0, 1.0 - i_uv.y * 2.0, 1.0, 1.0);
    vec3 v = normalize(h.xyz / h.w - u.cam.xyz), p = u.cam.xyz + v * d;
    // slight ripples keep the water from being a mirror
    vec2 rp = vec2(vnoise(p.xz * 9.0 + u.misc.x * 0.7), vnoise(p.xz * 9.0 + 40.0 - u.misc.x * 0.6)) - 0.5;
    vec3 n = normalize(mix(s.xyz, vec3(0, 1, 0), smoothstep(5.0, 16.0, d)) + vec3(rp.x, 0, rp.y) * 0.012 / (1.0 + d * 0.15));
    vec3 r = reflect(v, n); r.y = abs(r.y);
    float jit = ign(gl_FragCoord.xy), t = 0.06 + 0.03 * jit, step_ = 0.09;
    vec3 hit = vec3(0); float got = 0.0;
    for (int i = 0; i < 52; i++) {
      vec3 q = p + r * t; vec4 k = u.vp * vec4(q, 1.0);
      if (k.w < 0.05) break;
      vec2 uv = vec2(k.x / k.w * 0.5 + 0.5, 0.5 - k.y / k.w * 0.5);
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
      float at = length(q - u.cam.xyz), there = texture(dist_map, uv).r;
      if (at > there && at - there < step_ * 1.6 + 0.25) {
        // close in on where the ray met it
        float lo = t - step_, hi = t;
        for (int b = 0; b < 5; b++) {
          float m = (lo + hi) * 0.5; vec3 o = p + r * m; vec4 z = u.vp * vec4(o, 1.0);
          vec2 w = vec2(z.x / z.w * 0.5 + 0.5, 0.5 - z.y / z.w * 0.5);
          if (length(o - u.cam.xyz) > texture(dist_map, w).r) { hi = m; uv = w; } else lo = m;
        }
        vec2 e = smoothstep(vec2(0.0), vec2(0.08), uv) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - uv);
        float blur = 0.0015 + s.w * 0.02;
        hit = (texture(scene, uv).rgb * 2.0 + texture(scene, uv + vec2(blur, blur * 2.0)).rgb + texture(scene, uv - vec2(blur, blur * 2.0)).rgb) * 0.25;
        got = e.x * e.y; break;
      }
      t += step_; step_ *= 1.082;
    }
    vec3 back = sky(r, u.moon.xyz, u.cam.w, u.misc.x, false);
    // far off, the moon seen through railings turns to stripes; let it go
    back = min(back, vec3(mix(2.6, 0.22, smoothstep(9.0, 15.0, d))));
    float f = 0.035 + 0.965 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
    c += min(mix(back, hit, got), vec3(2.6)) * f * (1.0 - smoothstep(0.05, 0.31, s.w)) * mix(0.55, 1.0, ao);
  }
  o_color = vec4(c * air.a + air.rgb, 1.0);
}
