import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['gold', 'gold2', 'blood', 'blood2', 'bg', 'ok'],
  frag: `
float veia(vec2 q) {
  float n = fbm3(q);
  float r = 1.0 - abs(n * 2.0 - 1.0);
  return smoothstep(0.965, 0.997, r);
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.55 + 0.45 * ag);
  float apaga = 1.0 - 0.6 * luto();
  vec2 w = vec2(fbm3(p * 1.3 + vec2(t * 0.02, 0.0)), fbm3(p * 1.3 + vec2(5.2, -t * 0.015)));
  vec2 q = p * 4.2 + w * 0.7;
  float rede = max(veia(q), veia(q * 1.9 + 11.0) * 0.5);
  rede *= 0.45 + 0.55 * (1.0 - smoothstep(0.1, 0.95, uv.y));
  vec2 coracao = vec2(sin(t * 0.05) * 0.35, -0.6);
  float d = length(p - coracao);
  float x = (fract(d * 0.9 - t * 0.12) - 0.12) * 7.0;
  float pulso = exp(-x * x);
  float bate = 0.14 + 0.86 * pulso + combate() * 0.3;
  float nuvem = fbm(p * 1.1 + w * 0.8 + vec2(-t * 0.01, t * 0.008));
  vec4 r = camada(u_cor[2], smoothstep(0.45, 0.9, nuvem) * 0.36 * apaga);
  float base = 1.0 - smoothstep(0.0, 0.55, uv.y);
  r = sobre(r, camada(mix(u_cor[5], u_cor[0], 0.5), base * 0.12 * (0.7 + 0.3 * sin(t * 0.4))));
  r = sobre(r, camada(mix(u_cor[0], u_cor[1], pulso), rede * 0.22 * bate * apaga));
  float esp = poeira(p, t * 0.5, 11.0, 0.9) + 0.6 * poeira(p * 1.7 + 3.0, t * 0.35, 9.0, 0.93);
  vec3 tom = mix(u_cor[1], u_cor[3], step(0.6, hash(floor(p * 7.0))));
  r = sobre(r, camada(tom, esp * 0.5 * apaga));
  r = sobre(r, camada(u_cor[4], (1.0 - vinheta(uv, 0.45)) * 0.5));
  return r;
}
`,
}

export default ceu
