import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'gold2', 'fg3', 'bg'],
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t;
  float tremula = 0.78 + 0.14 * fbm3(vec2(t * 2.6, 1.0)) + 0.08 * ruido(vec2(t * 9.0, 4.0));
  tremula *= 1.0 - 0.45 * luto();
  vec2 lar = vec2(0.08, -0.12);
  float d = length((uv - lar) * vec2(1.0, 1.25));
  float luz = exp(-d * d * 3.2) * tremula;
  vec3 quente = mix(u_cor[1], u_cor[2], smoothstep(0.2, 0.9, luz));
  quente = mix(quente, u_cor[3], smoothstep(0.75, 1.0, luz) * 0.5);
  vec4 r = camada(quente, luz * 0.5);
  float d2 = length((uv - vec2(0.95, -0.1)) * vec2(1.2, 1.4));
  r = sobre(r, camada(u_cor[1], exp(-d2 * d2 * 5.0) * 0.18 * tremula));
  vec2 q = vec2(p.x * 1.2 - t * 0.035, uv.y * 1.6 - t * 0.05);
  float w = fbm3(q * 1.4 + t * 0.02);
  float f = fbm(q + vec2(w * 1.3, w * 0.6));
  float fumo = smoothstep(0.52, 0.86, f) * smoothstep(0.1, 0.55, uv.y);
  vec3 cf = mix(u_cor[4], u_cor[2], luz * 0.4);
  r = sobre(r, camada(cf, fumo * (0.16 + 0.06 * ag)));
  float grao = poeira(p, t, 9.0, 0.88) * luz;
  r = sobre(r, camada(u_cor[3], grao * 0.6));
  float sombra = 1.0 - vinheta(uv, 0.35);
  r = sobre(r, camada(u_cor[5], sombra * 0.45));
  return r;
}
`,
}

export default ceu
