#version 450
layout(set = 2, binding = 0) uniform sampler2D src;
layout(location = 0) in vec2 i_uv;
layout(location = 0) out vec4 o_color;
void main() {
  vec2 p = 1.0 / vec2(textureSize(src, 0)); vec3 c = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture(src, i_uv + vec2(x, y) * p).rgb * float((2 - abs(x)) * (2 - abs(y)));
  o_color = vec4(c / 16.0, 1.0);
}
