import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'gold2', 'bg', 'warn'],
  escala: 0.75,
  frag: `
float linha(float v, float larg) {
  float f = abs(fract(v) - 0.5);
  return smoothstep(larg, 0.0, 0.5 - f);
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t;
  vec2 g = gl_FragCoord.xy / u_res.y * 18.0;
  float grade = max(linha(g.x, 0.035), linha(g.y, 0.035));
  float sub = max(linha(g.x * 4.0, 0.06), linha(g.y * 4.0, 0.06)) * 0.35;
  float perto = exp(-pow(length(p - vec2(0.0, -0.1)), 2.0) * 1.4);
  vec4 r = camada(u_cor[1], (grade * 0.16 + sub * 0.06) * (0.35 + 0.65 * perto));
  float faixa = fract(t * 0.045);
  float dv = (uv.y - 1.0 + faixa * 1.3) * 14.0;
  float varre = exp(-dv * dv);
  r = sobre(r, camada(u_cor[2], varre * (0.12 + 0.18 * grade)));
  vec2 c = floor(g);
  float acende = step(0.985, hash(c + floor(t * 1.5)));
  float acesa = acende * (1.0 - linha(g.x, 0.08)) * (1.0 - linha(g.y, 0.08));
  r = sobre(r, camada(u_cor[2], acesa * 0.1 * (0.5 + ag * 0.5)));
  float alerta = combate() * (0.5 + 0.5 * sin(t * 3.2));
  float borda = 1.0 - vinheta(uv, 0.6);
  r = sobre(r, camada(u_cor[5], borda * alerta * 0.3));
  float luz = exp(-pow(length((uv - vec2(0.5, 1.15)) * vec2(0.7, 1.4)), 2.0) * 2.5);
  r = sobre(camada(u_cor[3], luz * 0.12), r);
  r = sobre(r, camada(u_cor[4], borda * 0.5));
  return r;
}
`,
}

export default ceu
