#version 450
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "noise.glsl"
#include "sky.glsl"
#include "shade.glsl"
#include "hatch.glsl"
#include "face.glsl"
layout(set = 2, binding = 0) uniform sampler2DShadow shadow_map;
layout(set = 2, binding = 1) uniform sampler2DArray mat_a; // colour, height
layout(set = 2, binding = 2) uniform sampler2DArray mat_b; // slope, roughness, occlusion
layout(std140, set = 3, binding = 0) uniform FrameU { FRAME_BLOCK } u;
layout(location = 0) in vec3 i_pos;
layout(location = 1) in vec3 i_nrm;
layout(location = 2) in vec4 i_col;
layout(location = 3) in vec4 i_param; // emissive, flash, world surface (1) or body (0), rim
layout(location = 4) in vec4 i_tex;
layout(location = 5) in vec4 i_tnrm;
layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_surf; // normal, roughness
layout(location = 2) out float o_dist;
//                          cobble ashlar brick wood  slate iron  cloth leath skin  steel plaster
const float SIZE[11] = float[11](1.9, 2.6, 1.5, 1.1, 1.8, 0.7, 0.30, 0.34, 0.30, 0.5, 1.6);
const float BUMP[11] = float[11](1.0, 1.0, 1.0, 1.0, 1.0, 0.7, 0.8, 0.8, 0.45, 0.5, 0.9);
const float METAL[11] = float[11](0., 0., 0., 0., 0., .75, 0., 0., 0., 1., 0.);
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d); }
vec3 light(vec3 n, vec3 v, vec3 l, vec3 c, vec3 dif, vec3 f0, float a) {
  float nl = dot(n, l);
  vec3 h = normalize(l + v);
  float nv = max(dot(n, v), 0.02), nh = max(dot(n, h), 0.0), k = a * 0.5 + 0.02, m = max(nl, 0.0);
  float vis = 0.25 / ((nv * (1.0 - k) + k) * (m * (1.0 - k) + k));
  vec3 f = f0 + (1.0 - f0) * pow(1.0 - max(dot(v, h), 0.0), 5.0);
  // a lone grazing pixel must not outshine the moon
  return (dif * m + min(ggx(nh, a) * vis * f * m, vec3(3.0))) * c;
}
void main() {
  if (i_param.w < 0.0) {
    // a print of where someone was, torn into strips as it goes
    if (h21(vec2(floor(i_pos.y * 46.0), 3.0)) > i_col.a) discard;
    o_color = vec4(vec3(1.0, 0.10, 0.12) * 0.8, 5.0); o_surf = vec4(0, 1, 0, 1); o_dist = length(u.cam.xyz - i_pos); return;
  }
  if (i_col.a < 1.0) {
    const float B[16] = float[16](0.03, 0.53, 0.16, 0.66, 0.78, 0.28, 0.91, 0.41, 0.22, 0.72, 0.09, 0.59, 0.97, 0.47, 0.84, 0.34);
    ivec2 c = ivec2(gl_FragCoord.xy) / 2 & 3;
    if (B[c.y * 4 + c.x] > i_col.a) discard;
  }
  float blood = u.cam.w;
  vec3 to = u.cam.xyz - i_pos; float dist = length(to);
  vec3 v = to / dist, n = normalize(i_nrm);
  if (dot(n, v) < 0.0) n = -n;
  vec3 gn = n;
  int mat = int(i_tex.w + 0.5);
  vec3 base = i_col.rgb; float rough = 0.6, metal = 0.0, ao = i_tnrm.w;
  o_dist = dist;
  float drawn = 0.0, seam = 1.0;
  int hand = int(u.sun.w + 0.5);
  if (mat < 11) {
    // the texture is laid on from three sides and follows the body it is stuck to
    vec3 tn = normalize(i_tnrm.xyz), b = pow(abs(tn), vec3(8.0)); b /= b.x + b.y + b.z;
    vec3 q = i_tex.xyz / SIZE[mat];
    vec4 A = vec4(0), S = vec4(0); vec3 bump = vec3(0);
    vec2 gx = dFdx(q.zy), gy = dFdy(q.zy);
    if (b.x > 0.04) { vec3 c = vec3(q.zy, mat); vec4 s = textureGrad(mat_b, c, gx, gy); A += textureGrad(mat_a, c, gx, gy) * b.x; S += s * b.x; bump += vec3(0, s.y * 2. - 1., s.x * 2. - 1.) * b.x; }
    gx = dFdx(q.xz); gy = dFdy(q.xz);
    if (b.y > 0.04) { vec3 c = vec3(q.xz, mat); vec4 s = textureGrad(mat_b, c, gx, gy); A += textureGrad(mat_a, c, gx, gy) * b.y; S += s * b.y; bump += vec3(s.x * 2. - 1., 0, s.y * 2. - 1.) * b.y; }
    gx = dFdx(q.xy); gy = dFdy(q.xy);
    if (b.z > 0.04) { vec3 c = vec3(q.xy, mat); vec4 s = textureGrad(mat_b, c, gx, gy); A += textureGrad(mat_a, c, gx, gy) * b.z; S += s * b.z; bump += vec3(s.x * 2. - 1., s.y * 2. - 1., 0) * b.z; }
    base *= A.rgb * A.rgb * 4.0;
    rough = S.z; ao *= S.w; metal = METAL[mat];
    if (hand > 0) {
      // a drawing leaves out the grain and keeps the joints
      base = i_col.rgb * mix(vec3(0.95), A.rgb * A.rgb * 4.0, i_param.z > 0.5 ? 0.45 : 0.10);
      seam = i_param.z > 0.5 ? smoothstep(0.30, 0.62, S.w) : 1.0;
    }
    // carry the bump from the material's space to the world's by the turn between the two normals
    vec3 ax = cross(tn, i_nrm); float co = clamp(dot(tn, normalize(i_nrm)), -0.999, 1.0);
    vec3 bw = bump * co + cross(ax, bump) + ax * dot(ax, bump) / (1.0 + co);
    n = normalize(n + bw * BUMP[mat] * 1.25);
    if (i_param.z > 0.5) {
      // rain has just stopped: stone is dark and slick, and water lies in the hollows
      float broad = fbm(i_pos.xz * 0.42 + 4.0), grime = fbm(vec2(i_pos.x + i_pos.z, i_pos.y * 0.35) * 1.3);
      float flat_ = smoothstep(0.75, 0.95, gn.y);
      base *= mix(0.62 + 0.62 * grime, 0.86, flat_);
      // damp and soot climb from the ground
      base *= mix(1.0, 0.55, (1.0 - flat_) * exp(-i_pos.y * 0.9));
      float pool = flat_ * smoothstep(0.47, 0.62, broad + (0.55 - A.a) * 0.16 * exp(-dist * 0.15));
      rough = mix(rough * mix(0.80, 0.52, flat_), 0.045, pool);
      base *= mix(1.0, 0.45, pool);
      n = normalize(mix(n, gn, pool * 0.97));
      ao = mix(ao, 1.0, pool);
    }
  } else if (mat == 20) {
    // window glass, leaded into small panes; most of the light comes from low inside
    vec2 g = (abs(gn.x) > abs(gn.z) ? i_pos.zy : i_pos.xy) * vec2(5.2, 4.2);
    vec2 r = vec2(g.x + g.y, g.x - g.y) * 0.7, e = abs(fract(r) - 0.5);
    float lead = smoothstep(0.40, 0.46, max(e.x, e.y));
    float each = h21(floor(r) + 7.0);
    float glow = (0.45 + 0.75 * each) * (1.0 - lead * 0.94);
    o_color = vec4(i_col.rgb * glow * 0.62 + vec3(0.010, 0.014, 0.024) * (1.0 - lead) + sky(reflect(-v, n), u.moon.xyz, blood, u.misc.x, false) * 0.35, 0.0);
    o_surf = vec4(gn, 0.9);
    return;
  } else if (mat >= 22 && mat <= 24) {
    // a face, painted on; its colour is carried as a place on the head
    vec4 f = face(i_col.rgb, mat - 22);
    base = f.rgb; drawn = f.a; rough = 0.6;
  } else if (mat == 25) { rough = 0.30; } else { rough = 0.16; ao = 1.0; }
  // where the surface turns faster than the pixels can follow, blur the shine instead of sparkling
  float slick = rough; // what the reflections go by
  vec3 nx = dFdx(n), ny = dFdy(n);
  rough = sqrt(min(rough * rough + min((dot(nx, nx) + dot(ny, ny)) * 0.35, 0.30), 1.0));
  float a = max(rough * rough, 0.0025);
  vec3 f0 = mix(vec3(0.04), base, metal), dif = base * (1.0 - metal);
  float rot = ign(gl_FragCoord.xy) * 6.2832;
  float sh = shadow_at(shadow_map, u.svp, i_pos, gn, rot, 12, 0.0011);
  vec3 moon = mix(vec3(0.62, 0.74, 1.0), vec3(1.0, 0.16, 0.11), blood) * 1.15;
  vec3 lit = light(n, v, u.sun.xyz, moon * sh, dif, f0, a);
  // cold light from above, a little warmth thrown back off the street
  vec3 up = mix(vec3(0.040, 0.054, 0.090), vec3(0.075, 0.030, 0.042), blood), dn = mix(vec3(0.018, 0.018, 0.024), vec3(0.030, 0.012, 0.015), blood);
  lit += dif * mix(dn, up, n.y * 0.5 + 0.5) * ao;
  vec3 r = reflect(-v, n);
  float fr = pow(1.0 - max(dot(n, v), 0.0), 5.0);
  // puddles get true reflections later; everything else borrows the sky
  float wet = i_param.z * step(slick, 0.32) * step(0.75, gn.y);
  vec3 env = mix(haze_tint(blood) * 1.0, sky(vec3(r.x, abs(r.y) * 0.8 + 0.1, r.z), u.moon.xyz, blood, u.misc.x, false), 1.0 - rough);
  lit += env * (f0 + (1.0 - f0) * fr * (1.0 - rough) * (1.0 - rough)) * ao * (1.0 - wet) * mix(1.0, 1.7, metal);
  for (int i = 0; i < int(u.misc.y); i++) {
    vec4 l = u.lights[i * 2]; vec3 c = u.lights[i * 2 + 1].rgb;
    vec3 d = l.xyz - i_pos; float r2 = dot(d, d);
    if (r2 > l.w * l.w) continue;
    float win = 1.0 - r2 * r2 / (l.w * l.w * l.w * l.w);
    vec3 ld = d / sqrt(r2 + 1e-5);
    lit += light(n, v, ld, c * win * win / (0.9 + r2 * 0.60) * 1.25, dif, f0, max(a, 0.02));
    lit += dif * c * win * win / (1.0 + r2) * 0.05 * ao;
  }
  float mark = 0.0;
  if (hand > 0) {
    // light in steps, as a pen would see it
    bool world = i_param.z > 0.5;
    vec3 m = world ? normalize(mix(gn, n, 0.35)) : gn;
    float nl = dot(m, u.sun.xyz), e = max(fwidth(nl), 0.01);
    float key = (0.45 * smoothstep(0.02 - e, 0.02 + e, nl) + 0.55 * smoothstep(0.42 - e, 0.42 + e, nl)) * smoothstep(0.35, 0.65, sh);
    vec3 fire = vec3(0);
    for (int i = 0; i < int(u.misc.y); i++) {
      vec4 l = u.lights[i * 2]; vec3 d = l.xyz - i_pos; float r2 = dot(d, d);
      if (r2 > l.w * l.w) continue;
      float win = 1.0 - r2 * r2 / (l.w * l.w * l.w * l.w);
      fire += u.lights[i * 2 + 1].rgb * win * win / (0.9 + r2 * 0.60) * 1.25 * smoothstep(-0.05, 0.55, dot(m, d / sqrt(r2 + 1e-5)));
    }
    float fl = dot(fire, vec3(0.3, 0.6, 0.1)), fe = max(fwidth(fl), 0.01);
    float fq = 0.10 * smoothstep(0.05 - fe, 0.05 + fe, fl) + 0.24 * smoothstep(0.20 - fe, 0.20 + fe, fl) + 0.55 * smoothstep(0.60 - fe, 0.60 + fe, fl) + 1.1 * smoothstep(1.6 - fe, 1.6 + fe, fl);
    fire *= fq / max(fl, 1e-3);
    vec3 amb = mix(dn, up, m.y * 0.5 + 0.5) * (world ? 1.0 : 1.9);
    vec3 keep = lit;
    lit = base * (amb + moon * key * 0.80 + fire);
    if (world) lit += keep * 0.12 * step(slick, 0.32);
    // one hard glint on steel, hair and leather
    vec3 h = normalize(u.sun.xyz + v);
    float shine = pow(max(dot(world ? gn : n, h), 0.0), metal > 0.5 ? 30.0 : 70.0);
    if (!world) lit += smoothstep(0.50, 0.56, shine) * (metal > 0.5 || mat == 25 ? 0.75 : rough < 0.45 ? 0.16 : 0.0) * mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.4, 0.3), blood);
    float tone = clamp(key * 0.75 + min(fq, 1.0) * 0.85 + 0.16 * ao + 0.05 * m.y, 0.0, 1.0);
    if (!world) tone = clamp(tone + 0.33, 0.0, 1.0);
    mark = hatch(world ? i_pos : i_tex.xyz, world ? gn : normalize(i_tnrm.xyz), tone, dist, world ? 190.0 : 150.0);
    // contact shadows and mortar are filled solid
    mark = max(mark * 0.92, 1.0 - smoothstep(0.16, 0.34, ao));
    mark = max(mark, (1.0 - seam) * 0.9);
    if (i_param.x > 0.0 || mat == 21) mark = 0.0;
    if (drawn > 0.0) { lit = mix(lit, base * 0.55, drawn); mark *= 1.0 - drawn; }
    if (mat >= 22 && mat <= 24) mark *= 0.0;
  }
  if (i_param.z < 0.5) {
    // bodies are cut out of the dark: a hard edge toward the moon, and a faint light from the eye
    float edge = pow(1.0 - max(dot(n, v), 0.0), 2.6);
    float side = smoothstep(-0.35, 0.75, dot(n, normalize(vec3(u.moon.x, 0.45, u.moon.z))));
    if (hand > 0) edge = smoothstep(0.30, 0.36, edge) * 0.8 * (1.0 - drawn);
    lit += mix(vec3(0.50, 0.66, 1.0), vec3(1.0, 0.22, 0.15), blood) * edge * side * i_param.w * (mat == 25 ? 0.30 : 0.85) * (0.35 + 0.65 * sh);
    lit += dif * max(dot(n, v), 0.0) * mix(vec3(0.052, 0.054, 0.062), vec3(0.070, 0.044, 0.046), blood) * ao;
  }
  lit += i_col.rgb * i_param.x;
  lit = mix(lit, vec3(3.2, 2.6, 2.2), i_param.y);
  if (i_param.y > 0.5) mark = 0.0;
  o_color = vec4(lit, mark + (i_col.a < 1.0 ? 7.0 : i_param.z < 0.5 && i_param.x <= 0.0 && i_param.y <= 0.5 && mat != 21 ? 2.0 : 0.0));
  o_surf = vec4(n, i_param.z > 0.5 ? slick : max(rough, 0.5));
}
