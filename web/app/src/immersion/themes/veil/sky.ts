import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'gold2', 'fg3', 'bg'],
  frag: `
float veu(vec2 p, float t, float escala, vec2 vento) {
  vec2 q = p * escala + vento * t;
  vec2 w = vec2(fbm3(q + 1.7), fbm3(q - 3.1));
  return fbm(q + w * 1.4);
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.6 + 0.4 * ag);
  vec2 m = (u_mouse.xy - 0.5) * vec2(u_res.x / u_res.y, 1.0);
  float abre = u_mouse.z * exp(-pow(length(p - m) * 3.5, 2.0));
  float fonte = exp(-pow(length((uv - vec2(0.5, 1.2)) * vec2(0.8, 1.3)), 2.0) * 2.0);
  vec4 r = camada(mix(u_cor[2], u_cor[3], 0.4), fonte * 0.3 * (1.0 - 0.5 * luto()));
  float l1 = veu(p, t, 1.1, vec2(0.035, 0.008));
  float l2 = veu(p + 4.0, t, 2.0, vec2(-0.05, 0.012));
  float l3 = veu(p - 2.0, t, 3.4, vec2(0.08, -0.01));
  float baixo = 0.45 + 0.55 * smoothstep(0.9, 0.0, uv.y);
  float d1 = smoothstep(0.45, 0.8, l1) * baixo;
  float d2 = smoothstep(0.5, 0.82, l2) * baixo;
  float d3 = smoothstep(0.55, 0.85, l3);
  r = sobre(r, camada(u_cor[0], d1 * 0.4 * (1.0 - abre)));
  r = sobre(r, camada(mix(u_cor[1], u_cor[4], 0.5), d2 * 0.28 * (1.0 - abre)));
  r = sobre(r, camada(mix(u_cor[4], u_cor[2], 0.3), d3 * 0.14 * (1.0 - abre)));
  r = sobre(r, camada(u_cor[5], (1.0 - vinheta(uv, 0.4)) * 0.45));
  return r;
}
`,
}

export default ceu
