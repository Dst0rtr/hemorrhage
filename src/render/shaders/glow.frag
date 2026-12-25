#version 450
layout(location = 0) in vec2 i_uv;
layout(location = 1) in vec4 i_col;
layout(location = 2) in vec4 i_param; // x strength, y shape (0 disc, 1 trail), z trail alpha at y=0, w at y=1; 2 a drawn line, 3 a drawn flame
layout(location = 0) out vec4 o_color;
float h11(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
// Fire as a pen draws it: bare paper in the heart, red round that, an ink edge. `d` is 0 at the rim, 1 inside.
void drawn(float d) {
  float w = fwidth(d) + 0.004;
  vec3 c = mix(vec3(0.004), vec3(0.62, 0.012, 0.020), smoothstep(0.24 - w, 0.24 + w, d));
  c = mix(c, vec3(3.0, 2.6, 2.1), smoothstep(0.66 - w, 0.66 + w, d));
  float a = smoothstep(0.0, w, d);
  o_color = vec4(c * a, a);
}
void main() {
  if (i_param.y > 2.5) {
    // the tongue of a muzzle flash, in ragged spikes
    float l = i_uv.y + 0.5, s = abs(i_uv.x) * 2.0, side = i_uv.x < 0.0 ? 0.0 : 7.0;
    float t = l * 4.0 + i_param.z, f = fract(t);
    float edge = (0.35 + 0.65 * h11(floor(t) + side)) * f * (1.0 - l * 0.55) + 0.30 * (1.0 - l) * smoothstep(0.0, 0.08, l);
    drawn(min((edge - s) * 1.6, (1.0 - l) * 6.0)); return;
  }
  if (i_param.y > 1.5) { drawn(1.0 - abs(i_uv.x) * 2.0); return; }
  if (i_param.w > 0.5 && i_param.y < 0.5) {
    // the same fire seen from behind the gun: a jagged star
    float r = length(i_uv) * 2.0, t = (atan(i_uv.y, i_uv.x) / 6.28319 + 0.5) * 9.0, c = floor(t);
    drawn((mix(0.30, 0.55 + 0.42 * h11(c + i_param.z), pow(1.0 - abs(fract(t) - 0.5) * 2.0, 1.6)) - r) * 1.9); return;
  }
  float a;
  if (i_param.z > 0.5 && i_param.y < 0.5) {
    // a drawn impact: uneven rays, hollow where the blow landed so it hides nobody
    float r = length(i_uv) * 2.0, t = (atan(i_uv.y, i_uv.x) / 6.28319 + 0.5) * 19.0, c = floor(t);
    float h = fract(sin(c * 12.9898 + i_param.z) * 43758.5453), f = 1.0 - abs(fract(t) - 0.5) * 2.0;
    float w = f - mix(0.25, 0.98, smoothstep(0.30, 0.45 + 0.55 * h, r));
    a = smoothstep(0.0, fwidth(w) + 0.01, w) * smoothstep(0.24, 0.30, r + 0.08 * h) * step(r, 0.45 + 0.55 * h);
  } else if (i_param.y < 0.5) {
    a = pow(clamp(1.0 - 2.0 * length(i_uv), 0.0, 1.0), 2.0);
  } else {
    float across = i_uv.x + 0.5;
    // dry brush: the stroke breaks into bristles toward its inner edge
    float br = 0.62 + 0.38 * sin(across * 61.0 + sin(across * 23.0) * 2.0);
    a = across * across * mix(br, 1.0, across * across) * smoothstep(1.0, 0.93, across) * mix(i_param.z, i_param.w, i_uv.y + 0.5);
  }
  o_color = vec4(i_col.rgb * i_param.x * a, 0.0);
}
