import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'gold2', 'fg2', 'bg'],
  escala: 0.75,
  frag: `
vec4 lua(vec2 p, vec2 centro, float raio, float t) {
  vec2 d = (p - centro) / raio;
  float r = length(d);
  float disco = smoothstep(1.0, 0.985, r);
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec2 superficie = d / (1.0 + z) * 2.2;
  float mares = fbm(superficie * 1.6 + 4.0);
  float poros = fbm3(superficie * 7.0);
  float tom = 0.72 + 0.28 * smoothstep(0.35, 0.75, mares) - 0.1 * smoothstep(0.55, 0.8, poros);
  float borda = pow(z, 0.35);
  vec3 cor = mix(u_cor[4], u_cor[3], tom) * (0.55 + 0.45 * borda);
  float dia = mix(1.0, 0.3, u_claro);
  float halo = exp(-max(0.0, r - 1.0) * 2.4) * (1.0 - disco) * dia;
  vec4 c = camada(u_cor[3], halo * 0.3);
  c = sobre(c, camada(u_cor[2], exp(-max(0.0, r - 1.0) * 0.6) * (1.0 - disco) * 0.12));
  return sobre(c, camada(cor, disco * 0.95 * dia));
}
vec4 cena(vec2 uv, vec2 p) {
  float t = u_t;
  float aspecto = u_res.x / u_res.y;
  float faixa = fbm(vec2((p.x + p.y * 0.6) * 1.2, (p.y - p.x * 0.4) * 4.0) + 2.0);
  float via = smoothstep(0.5, 0.85, faixa) * exp(-((p.y - p.x * 0.35 - 0.1) * (p.y - p.x * 0.35 - 0.1) * 4.84));
  vec4 r = camada(mix(u_cor[1], u_cor[4], 0.4), via * 0.18);
  float e1 = pontos(p, 70.0, 0.93, t * 1.4);
  float e2 = pontos(p + 3.0, 34.0, 0.965, t);
  float e3 = pontos(p + 9.0, 18.0, 0.985, t * 0.7);
  float estrelas = e1 * 0.5 + e2 * 0.8 + e3;
  r = sobre(r, camada(u_cor[3], estrelas * (1.0 - 0.8 * u_claro) * (0.55 + 0.45 * smoothstep(0.0, 0.8, uv.y))));
  vec2 centro = vec2(aspecto * 0.5 - 0.22, 0.3);
  r = sobre(r, lua(p, centro, 0.075, t));
  vec2 q = vec2(p.x * 1.4 - t * 0.012, p.y * 3.0);
  float nuvem = fbm(q + vec2(fbm3(q * 1.3 + t * 0.01), 0.0) * 0.8);
  float corpo = smoothstep(0.5, 0.82, nuvem);
  float luar = exp(-pow(length(p - centro) * 2.0, 2.0));
  vec3 cn = mix(u_cor[5], u_cor[4], 0.25 + 0.5 * luar);
  r = sobre(r, camada(cn, corpo * (0.36 + 0.25 * u_clima.w) * smoothstep(-0.1, 0.7, uv.y)));
  float bruma = fbm3(vec2(p.x * 1.2 + t * 0.02, uv.y * 2.0));
  r = sobre(r, camada(u_cor[0], smoothstep(0.35, 0.0, uv.y) * smoothstep(0.35, 0.75, bruma) * 0.4));
  return r;
}
`,
}

export default ceu
