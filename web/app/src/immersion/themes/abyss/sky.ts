import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'fg2', 'bg', 'ok'],
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.6 + 0.4 * ag);
  float alto = smoothstep(0.15, 1.0, uv.y);
  vec2 q = p * 3.2 + vec2(fbm3(p * 2.0 + t * 0.05), fbm3(p * 2.0 - t * 0.04)) * 0.6;
  float c1 = celula(q + vec2(0.0, t * 0.04));
  float c2 = celula(q * 1.35 + vec2(t * 0.03, 0.0) + 3.7);
  float causticas = pow(1.0 - min(c1, c2), 7.0);
  vec4 r = camada(mix(u_cor[2], u_cor[3], 0.35), causticas * alto * 0.38 * (1.0 - 0.6 * luto()));
  float feixe = raios(uv, vec2(0.45 + sin(t * 0.05) * 0.1, 1.35), 5.0, t * 0.08);
  float raio = pow(feixe, 2.2) * smoothstep(0.0, 0.9, uv.y) * (1.0 - 0.5 * luto());
  r = sobre(camada(u_cor[2], raio * 0.42), r);
  float turvo = fbm(p * 1.6 + vec2(t * 0.02, -t * 0.01));
  r = sobre(r, camada(u_cor[0], smoothstep(0.45, 0.85, turvo) * 0.25));
  float grao = poeira(p, t * 0.6, 14.0, 0.9);
  r = sobre(r, camada(u_cor[3], grao * 0.35 * (0.4 + alto)));
  float fundo = smoothstep(0.55, 0.0, uv.y);
  r = sobre(r, camada(u_cor[4], fundo * 0.6));
  return r;
}
`,
}

export default ceu
