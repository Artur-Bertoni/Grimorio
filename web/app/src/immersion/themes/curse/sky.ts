import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'gold', 'gold2', 'bg'],
  frag: `
mat2 roda(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}
float anel(float r, float raio, float larg) {
  return smoothstep(larg, 0.0, abs(r - raio));
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.6 + 0.4 * ag);
  vec2 centro = vec2(0.0, -0.62);
  vec2 q = p - centro;
  float r = length(q);
  float giro = t * 0.04;
  vec2 rq = roda(giro + r * 0.9) * q;
  vec2 w = vec2(fbm3(rq * 1.6 + t * 0.03), fbm3(rq * 1.6 - t * 0.02));
  float miasma = fbm(rq * 1.3 + w * 1.8);
  float borda = 1.0 - vinheta(uv, 0.5);
  float denso = smoothstep(0.45, 0.85, miasma) * (0.35 + 0.65 * max(borda, smoothstep(0.9, 0.2, r)));
  vec3 c = mix(u_cor[0], u_cor[1], smoothstep(0.5, 0.9, miasma));
  c = mix(c, u_cor[3], smoothstep(0.3, 0.9, w.x) * 0.45);
  vec4 res = camada(c, denso * 0.42);
  float ang = atan(rq.y, rq.x);
  float marcas = step(0.5, fract(ang * 18.0 / 6.2831)) * anel(r, 0.53, 0.012);
  float circulo = anel(r, 0.5, 0.004) + anel(r, 0.56, 0.003) + marcas * 0.6;
  float sigilo = ruido(vec2(ang * 9.0, 1.0));
  circulo += anel(r, 0.62, 0.003) * smoothstep(0.45, 0.6, sigilo);
  float vive = 0.55 + 0.45 * sin(t * 0.7) + combate() * 0.4;
  res = sobre(res, camada(mix(u_cor[2], u_cor[4], 0.5), circulo * 0.32 * vive * (1.0 - 0.6 * luto())));
  float brasas = poeira(p, t * 0.8, 13.0, 0.92) * smoothstep(0.9, 0.1, r);
  res = sobre(res, camada(u_cor[2], brasas * 0.45));
  res = sobre(res, camada(u_cor[5], borda * 0.45));
  return res;
}
`,
}

export default ceu
