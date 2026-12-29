import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['line2', 'gold', 'blood-dim', 'fg3', 'bg4', 'warn'],
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float t = u_t;
  float borda = 1.0 - vinheta(uv, 0.5);
  float mancha = fbm(p * 1.8 + 11.0);
  float tinta = smoothstep(0.5, 0.85, mancha) * (0.3 + 0.7 * borda);
  vec4 r = camada(mix(u_cor[0], u_cor[5], 0.35), tinta * 0.3);
  float fibra = ruido(vec2(p.x * 3.0, p.y * 90.0)) * ruido(vec2(p.x * 40.0, p.y * 4.0));
  r = sobre(r, camada(u_cor[3], smoothstep(0.45, 0.75, fibra) * 0.05));
  r = sobre(r, camada(u_cor[4], borda * 0.45));
  float feixe = raios(uv, vec2(0.15, 1.5), 3.0, t * 0.03);
  float luz = pow(feixe, 2.0) * smoothstep(0.0, 0.9, uv.y) * (1.0 - 0.6 * luto());
  r = sobre(r, camada(mix(u_cor[1], u_cor[5], 0.5), luz * 0.1));
  float grao = poeira(p, t * 0.5, 11.0, 0.9) * (0.3 + luz * 3.0);
  r = sobre(r, camada(u_cor[3], grao * 0.25));
  return r;
}
`,
}

export default ceu
