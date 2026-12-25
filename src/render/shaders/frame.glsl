struct Vtx { vec4 pos; vec4 nrm; vec4 col; vec4 skin; };
struct Inst { vec4 r0; vec4 r1; vec4 r2; vec4 color; vec4 param; };
#define FRAME_BLOCK \
  mat4 vp; mat4 svp; mat4 inv; vec4 cam; vec4 sun; vec4 misc; vec4 moon; vec4 lights[32];
// cam.w: how red the moon has turned. misc: time, light count, punch, fog. moon: where it hangs in the sky.
