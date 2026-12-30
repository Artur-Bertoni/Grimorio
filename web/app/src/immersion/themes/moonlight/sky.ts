import { PINHEIROS } from '@/immersion/kit/scenery'
import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'gold2', 'fg2', 'bg'],
  escala: 0.75,
  frag: `${PINHEIROS}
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
  cor = mix(cor, mix(vec3(1.0), u_cor[1], 0.08 + 0.7 * (1.0 - tom)), u_claro);
  float dia = mix(1.0, 0.3, u_claro);
  float halo = exp(-max(0.0, r - 1.0) * 2.4) * (1.0 - disco) * dia;
  vec4 c = camada(u_cor[3], halo * 0.3);
  c = sobre(c, camada(u_cor[2], exp(-max(0.0, r - 1.0) * 0.6) * (1.0 - disco) * 0.12));
  return sobre(c, camada(cor, disco * mix(0.95, 0.85, u_claro)));
}
vec4 vale(vec4 r, vec2 p, vec2 centro, float t) {
  float y = p.y + 0.5;
  if (y > 0.46) return r;
  float asp = u_res.x / u_res.y;
  float dx = p.x - centro.x;
  float luar = exp(-dx * dx * 1.4);
  float agua = 0.105;
  float h1 = agua + 0.05 + 0.2 * fbm3(vec2(p.x * 1.5 + 5.0, 3.0)) * (0.7 + 0.3 * sin(p.x * 2.0 + 1.0));
  float h2 = agua + 0.012 + 0.12 * fbm3(vec2(p.x * 1.9, 9.0));
  float m1 = smoothstep(0.002, -0.002, y - h1);
  float encosta = fbm3(vec2(p.x * 9.0 + y * 6.0, y * 22.0));
  float tinta = 1.0 - 0.7 * u_claro;
  vec3 longe = mix(u_cor[5], u_cor[1], (0.34 + 0.22 * luar + 0.12 * encosta) * tinta);
  longe = mix(longe, u_cor[4], smoothstep(0.02, 0.0, h1 - y) * (0.1 + 0.3 * luar) * tinta);
  r = sobre(r, camada(longe, m1 * 0.9));
  float nevoa = fbm3(vec2(p.x * 2.2 - t * 0.02, y * 9.0));
  r = sobre(r, camada(mix(u_cor[1], u_cor[4], 0.35), m1 * smoothstep(0.35, 0.8, nevoa) * smoothstep(0.12, 0.0, y - h2) * 0.4));
  float m2 = max(smoothstep(0.002, -0.002, y - h2), pinheiros(vec2(p.x, y - h2 + 0.006), 34.0, 0.062, 3.0));
  vec3 perto = mix(mix(u_cor[5], u_cor[4], 0.34 * u_claro), u_cor[0], (0.55 + 0.2 * luar) * tinta);
  r = sobre(r, camada(perto, m2 * 0.96));
  if (y < agua) {
    float prof = (agua - y) / agua;
    float ondula = ruido(vec2(p.x * (46.0 - 26.0 * prof), 7.0 / (prof + 0.14) + t * 0.55));
    float fina = ruido(vec2(p.x * (120.0 - 70.0 * prof), 21.0 / (prof + 0.14) - t * 0.9));
    vec3 lago = mix(mix(u_cor[5], u_cor[0], 0.6), mix(u_cor[1], u_cor[4], 0.25), 0.15 + 0.5 * prof * luar + 0.16 * ondula);
    float larg = 0.022 + 0.13 * prof;
    float trilha = exp(-dx * dx / (larg * larg)) * smoothstep(0.38, 0.72, ondula * 0.6 + fina * 0.4);
    float solto = smoothstep(0.72, 0.86, fina * 0.65 + ondula * 0.35) * luar * 0.5;
    lago = mix(lago, u_cor[3], clamp(trilha * 0.85 + solto, 0.0, 1.0) * mix(1.0, 0.4, u_claro));
    r = sobre(r, camada(lago, 0.96));
    r = sobre(r, camada(mix(u_cor[4], u_cor[1], 0.5), smoothstep(0.1, 0.0, prof) * 0.4));
  }
  float fora = smoothstep(asp * 0.24, asp * 0.5, abs(p.x));
  float h3 = 0.105 * fora + 0.022 * fbm3(vec2(p.x * 7.0, 21.0)) - 0.012;
  float alto = max(0.002, (0.13 + 0.17 * fora) * smoothstep(0.0, 0.3, fora) * min(1.0, 0.5 + asp * 0.4));
  float m3 = max(smoothstep(0.002, -0.002, y - h3), pinheiros(vec2(p.x, y - h3 + 0.01), 13.0, alto, 11.0) * step(0.04, fora));
  r = sobre(r, camada(mix(mix(u_cor[5], u_cor[4], 0.6 * u_claro), u_cor[0], 0.22 * tinta), m3 * 0.98));
  float bruma = fbm3(vec2(p.x * 1.6 + t * 0.03, y * 7.0 + 4.0));
  r = sobre(r, camada(mix(u_cor[1], u_cor[4], 0.4), smoothstep(0.42, 0.85, bruma) * smoothstep(0.24, 0.06, y) * 0.26));
  g_firme = max(max(m1, m2), max(m3, step(y, agua))) * 0.7;
  return r;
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
  vec2 centro = vec2(aspecto * 0.5 - mix(aspecto * 0.22, 0.48, smoothstep(0.9, 1.5, aspecto)), 0.3);
  r = sobre(r, lua(p, centro, 0.075 * min(1.0, 0.55 + aspecto * 0.4), t));
  vec2 q = vec2(p.x * 1.4 - t * 0.012, p.y * 3.0);
  float nuvem = fbm(q + vec2(fbm3(q * 1.3 + t * 0.01), 0.0) * 0.8);
  float corpo = smoothstep(0.5, 0.82, nuvem);
  float luar = exp(-pow(length(p - centro) * 2.0, 2.0));
  vec3 cn = mix(u_cor[5], u_cor[4], 0.25 + 0.5 * luar);
  r = sobre(r, camada(cn, corpo * (0.36 + 0.25 * u_clima.w) * smoothstep(-0.1, 0.7, uv.y)));
  return discreto(r, vale(r, p, centro, t), 0.62);
}
`,
}

export default ceu
