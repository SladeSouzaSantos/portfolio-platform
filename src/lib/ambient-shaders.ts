// Campo de value noise e domain warping originais: nenhuma textura ou paleta embutida.
export const vertexShader = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() { v_uv = a_position * .5 + .5; gl_Position = vec4(a_position, 0., 1.); }
`;

export const fragmentShader = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_presence;
uniform float u_time;
uniform float u_scale;
uniform float u_distortion;
uniform float u_strength;
uniform vec3 u_base;
uniform vec3 u_ink;
uniform vec3 u_soft;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float field(vec2 p) { return .64*noise(p)+.26*noise(p*2.03+7.1)+.1*noise(p*4.01-3.4); }
void main() {
  vec2 aspect=vec2(u_resolution.x/u_resolution.y,1.);
  vec2 p=(v_uv-.5)*aspect*u_scale;
  vec2 cursor=u_pointer*aspect*u_scale*.5;
  float influence=exp(-dot(p-cursor,p-cursor)*.6)*u_presence;
  float t=u_time;
  vec2 warp=vec2(field(p*.85+vec2(t*.23,-t*.17)),field(p*.8+vec2(4.2-t*.19,t*.21)));
  p+=(warp-.5)*u_distortion;
  p+=(p-cursor)*influence*.24+vec2(cursor.y,-cursor.x)*influence*.12;
  float a=field(p+vec2(t*.12,-t*.16));
  float b=field(p*.7+vec2(-t*.14,6.3+t*.13));
  float cloud=smoothstep(.31,.73,a)*smoothstep(.22,.82,b);
  float fold=smoothstep(.35,.76,field(p*.8+warp*1.8+vec2(5.2,t*.1)));
  vec3 pigment=mix(u_soft,u_ink,smoothstep(.3,.8,a));
  float density=clamp(cloud*.9+fold*.35,0.,1.)*u_strength;
  gl_FragColor=vec4(mix(u_base,pigment,density),1.);
}
`;
