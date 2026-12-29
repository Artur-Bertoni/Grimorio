import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'gold', 'gold2', 'warn', 'fg', 'bg'],
  frag: `
float bokeh(vec2 p, float escala, float t) {
  vec2 g = p * escala + vec2(t * 0.02, -t * 0.035);
  vec2 i = floor(g);
  vec2 f = fract(g) - 0.5;
  vec2 h = hash2(i);
  if (h.x < 0.72) return 0.0;
  vec2 o = (h - 0.5) * 0.5;
  float raio = 0.12 + h.y * 0.18;
  float d = length(f - o);
  float disco = smoothstep(raio, raio * 0.82, d);
  float aro = smoothstep(raio * 0.7, raio, d) * disco;
  float pisca = 0.55 + 0.45 * sin(t * (0.6 + h.y) + h.x * 30.0);
  return (disco * 0.35 + aro * 0.5) * pisca;
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.7 + 0.3 * ag);
  float brilho = 1.0 - 0.6 * luto();
  float tesouro = exp(-pow(length((uv - vec2(0.5, -0.2)) * vec2(0.75, 1.5)), 2.0) * 1.8);
  vec3 quente = mix(u_cor[1], u_cor[3], 0.3);
  vec4 r = camada(quente, tesouro * 0.4 * brilho);
  float b = bokeh(p, 4.0, t) + bokeh(p + 5.3, 7.0, t * 1.2) * 0.6;
  r = sobre(r, camada(u_cor[2], b * 0.3 * brilho * (0.4 + tesouro)));
  float ciclo = fract(t * 0.06);
  float diag = (uv.x + uv.y * 0.6) - ciclo * 2.6 + 0.3;
  float reflexo = exp(-diag * diag * 90.0) * smoothstep(1.0, 0.2, uv.y);
  r = sobre(r, camada(u_cor[4], reflexo * 0.07 * brilho));
  float poeiraDourada = poeira(p, t, 16.0, 0.9);
  r = sobre(r, camada(u_cor[2], poeiraDourada * 0.45 * (0.3 + tesouro)));
  r = sobre(camada(u_cor[0], (1.0 - vinheta(uv, 0.5)) * 0.35), r);
  r = sobre(r, camada(u_cor[5], (1.0 - vinheta(uv, 0.35)) * 0.4));
  return r;
}
`,
}

export default ceu
