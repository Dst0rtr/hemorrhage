#version 450
#extension GL_GOOGLE_include_directive : require
#include "noise.glsl"
layout(set = 2, binding = 0) uniform sampler2D scene;
layout(set = 2, binding = 1) uniform sampler2D bloom;
layout(std140, set = 3, binding = 0) uniform PostU { vec4 a; vec4 b; } u; // a: res.xy time punch, b: hurt desat fade blood
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
vec3 film(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 q = i_uv - 0.5; float r = dot(q, q), k = u.a.w;
  vec3 c = texture(scene, i_uv).rgb;
  // a heavy blow drags the edges of the picture outward and splits its colour
  if (k > 0.01) {
    vec3 s = vec3(0);
    for (int i = 0; i < 14; i++) { float t = (float(i) + ign(gl_FragCoord.xy)) / 14.0 * k * 0.060 * smoothstep(0.02, 0.30, r); vec2 uv = 0.5 + q * (1.0 - t); s += vec3(texture(scene, uv + q * k * 0.006).r, texture(scene, uv).g, texture(scene, uv - q * k * 0.008).b); }
    c = s / 14.0;
  }
  c += texture(bloom, i_uv).rgb * 0.13;
  c *= 1.0 - smoothstep(0.10, 0.62, r) * 0.72;
  float l = dot(c, vec3(0.3, 0.6, 0.1));
  // shadows lean blue, lights lean gold, red is left alone and allowed to shout
  vec3 cool = mix(vec3(0.92, 0.98, 1.10), vec3(1.08, 0.90, 0.98), u.b.w), warm = vec3(1.07, 1.0, 0.90);
  c *= mix(cool, warm, smoothstep(0.02, 0.55, l));
  float red = clamp((c.r - max(c.g, c.b) * 1.6) / (c.r + 1e-3), 0.0, 1.0);
  c = mix(vec3(l), c, 0.88 + 0.34 * red);
  c = mix(c, vec3(l * 0.9), u.b.y);
  c = mix(max(c, 0.0), vec3(0.55, 0.0, 0.012), smoothstep(0.10, 0.5, r) * u.b.x);
  c = film(max(c, 0.0) * 1.70);
  c = pow(c, vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
  c += (h21(gl_FragCoord.xy + fract(u.a.z) * 531.0) - 0.5) * 0.022;
  o_color = vec4(c * (1.0 - u.b.z), 1.0);
}
