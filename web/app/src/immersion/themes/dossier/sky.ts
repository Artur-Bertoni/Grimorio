import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['fg2', 'line2', 'warn', 'gold', 'bg4', 'blood'],
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t;
  float balanco = sin(t * 0.45) * 0.006 * ag;
  vec2 lampada = vec2(0.3 + balanco, 0.72);
  float d = length((uv - lampada) * vec2(1.0, 1.15));
  float poca = smoothstep(0.75, 0.05, d);
  float sombra = (1.0 - poca) * (0.55 + 0.25 * luto());
  vec4 r = camada(mix(u_cor[0], u_cor[1], 0.4), sombra * 0.28);
  r = sobre(r, camada(mix(u_cor[2], u_cor[3], 0.15), poca * poca * 0.07 * (1.0 - 0.6 * luto())));
  float papel = fbm(p * 2.4 + 5.0);
  r = sobre(r, camada(u_cor[1], smoothstep(0.55, 0.85, papel) * 0.08));
  float grao = poeira(p, t * 0.4, 12.0, 0.9) * poca;
  r = sobre(r, camada(u_cor[0], grao * 0.35));
  float alerta = combate() * (0.5 + 0.5 * sin(t * 2.4));
  r = sobre(r, camada(u_cor[5], (1.0 - vinheta(uv, 0.6)) * alerta * 0.12));
  return r;
}
`,
}

export default ceu
