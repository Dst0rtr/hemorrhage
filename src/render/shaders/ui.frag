#version 450
layout(set = 2, binding = 0) uniform sampler2D font;
layout(location = 0) in vec2 i_uv;
layout(location = 1) in vec4 i_col;
layout(location = 2) in vec4 i_param; // x: kind (0 box, 1 glyph, 2 ring), y: radius/softness, z: border/width
layout(location = 3) in vec4 i_local;
layout(location = 0) out vec4 o_color;
void main() {
  float a;
  if (i_param.x == 1.0) {
    float d = texture(font, i_uv).r - 0.5 + i_param.z;
    float w = max(fwidth(d), 1e-4) * (0.75 + i_param.y);
    a = smoothstep(-w, w, d);
  } else {
    float r = i_param.y;
    vec2 q = abs(i_local.xy) - i_local.zw + r;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    if (i_param.x == 2.0) d = abs(d + i_param.z) - i_param.z;
    a = 1.0 - smoothstep(-0.75, 0.75, d);
    if (i_param.x == 3.0) a = pow(clamp(1.0 - length(i_local.xy / i_local.zw), 0.0, 1.0), max(i_param.y, 0.1));
  }
  o_color = vec4(i_col.rgb, i_col.a * a);
}
