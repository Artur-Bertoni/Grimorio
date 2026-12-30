import type { Ceu } from '@/immersion/types'

/* ---------- NOITE POLAR: AURORA, ESTRELAS E NEVE AO LONGE ---------- */

const ceu: Ceu = {
  cores: ['bg4', 'ok', 'blood2', 'gold2', 'gold', 'bg'],
  escala: 0.5,
  frag: `
float cortina(vec2 p, float t, float alto, float s) {
  float x = p.x * 1.15 + s;
  float onda = fbm3(vec2(x * 1.3 - t * 0.05, s)) * 0.34 + sin(x * 1.7 + t * 0.09) * 0.05;
  float y = p.y - alto - onda + 0.16;
  float pe = smoothstep(-0.012, 0.03, y);
  float topo = exp(-max(y, 0.0) * 5.2);
  float fios = 0.45 + 0.55 * ruido(vec2(x * 15.0 + onda * 9.0 + t * 0.16, t * 0.12 + s));
  float vagas = smoothstep(0.24, 0.72, fbm3(vec2(x * 0.75 + t * 0.035, s + 7.0)));
  return pe * topo * fios * vagas;
}
vec4 cena(vec2 uv, vec2 p) {
  float t = u_t * (0.7 + 0.5 * agito());
  vec4 res = camada(mix(u_cor[0], u_cor[5], 0.3), smoothstep(-0.5, 0.5, p.y) * 0.36);
  vec2 g = p * 34.0;
  vec2 id = floor(g);
  vec2 h = hash2(id);
  float ponto = smoothstep(0.1, 0.0, length(fract(g) - 0.2 - h * 0.6)) * step(0.86, h.x);
  float pisca = 0.55 + 0.45 * sin(t * (0.6 + h.y * 1.6) + h.x * 60.0);
  res = sobre(res, camada(u_cor[3], ponto * pisca * smoothstep(-0.25, 0.25, p.y) * 0.75));
  float forca = 1.0 - 0.55 * luto();
  float a = cortina(p, t, 0.1, 1.7);
  float b = cortina(p * vec2(1.0, 1.1), t * 0.8, 0.22, 9.3);
  vec3 verde = mix(u_cor[1], u_cor[0], 0.12);
  vec3 alto = mix(u_cor[1], u_cor[2], smoothstep(0.1, 0.5, p.y) * 0.75);
  res = sobre(res, camada(alto, clamp(b * 0.4 * forca, 0.0, 1.0)));
  res = sobre(res, camada(mix(verde, u_cor[2], combate() * 0.8), clamp(a * 0.52 * forca, 0.0, 1.0)));
  float nev = fbm(p * vec2(1.1, 2.6) + vec2(t * 0.035, 3.0));
  float nuvem = smoothstep(0.42, 0.9, nev + (-0.12 - p.y) * 0.75);
  res = sobre(res, camada(mix(u_cor[0], u_cor[4], 0.2), nuvem * 0.42));
  res = sobre(res, camada(u_cor[3], exp(-pow(max(abs(p.y + 0.52), 0.0) * 4.2, 1.4)) * 0.1));
  res = sobre(res, camada(u_cor[5], (1.0 - vinheta(uv, 0.3)) * 0.4));
  return res;
}
`,
}

export default ceu
