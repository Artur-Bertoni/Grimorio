import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'bg', 'fg3', 'bg2'],
  escala: 0.65,
  frag: `
float carne(vec2 p) {
  vec2 q = p * vec2(3.2, 4.4);
  float w = fbm3(q * 0.7 + 3.0);
  float dobra = 1.0 - abs(ruido(q + vec2(w * 2.4, w * 1.2)) * 2.0 - 1.0);
  return dobra * 0.65 + fbm3(q * 2.6 + w) * 0.35;
}
float margem(float x) {
  return 0.07 + 0.03 * (fbm3(vec2(x * 1.9, 11.0)) - 0.5) + 0.007 * (ruido(vec2(x * 13.0, 2.0)) - 0.5);
}
vec3 pele(vec2 p, float dentro, float b) {
  float e = 0.006;
  float h = carne(p);
  vec2 n = vec2(carne(p + vec2(e, 0.0)) - h, carne(p + vec2(0.0, e)) - h) / e;
  float luz = clamp(0.5 + dot(n, vec2(-0.05, 0.085)), 0.0, 1.3);
  float molhado = pow(clamp(0.5 + dot(n, vec2(-0.03, 0.1)), 0.0, 1.0), 9.0);
  vec3 c = mix(u_cor[3], u_cor[0], clamp(luz * 0.7, 0.0, 1.0));
  c = mix(c, u_cor[1], clamp((h - 0.45) * luz * (1.0 + 0.5 * b), 0.0, 0.7));
  float veia = 1.0 - abs(ruido(p * vec2(9.0, 7.0) + h * 2.0) * 2.0 - 1.0);
  c = mix(c, u_cor[2], smoothstep(0.93, 1.0, veia) * (0.1 + 0.3 * b));
  return mix(c, u_cor[4], molhado * 0.12 * smoothstep(0.12, 0.02, dentro));
}
vec4 gruta(vec4 r, vec2 p, float t, float b) {
  float asp = u_res.x / u_res.y;
  float y = p.y + 0.5;
  float lado = abs(p.x) / (asp * 0.5);
  float fora = smoothstep(0.35, 1.0, lado);
  float incha = 0.006 * b;
  float chao = 0.07 + 0.08 * fbm3(vec2(p.x * 2.4, 5.0)) + 0.1 * fora * fora + incha;
  float parede = (lado - 1.02 + 0.05 * fbm3(vec2(p.y * 4.0, sign(p.x) * 3.0)) - 0.02 * smoothstep(0.2, 0.7, y)) * asp * 0.5 + incha;
  float dentro = log(exp((chao - y) * 40.0) + exp(parede * 40.0)) / 40.0;
  if (dentro < -0.05) return r;
  float m = smoothstep(-0.012, 0.075, dentro);
  float beira = margem(p.x);
  float px = 1.5 / u_res.y;
  float liquido = smoothstep(px, -px, y - beira);
  r = sobre(r, camada(u_cor[3], smoothstep(-0.05, 0.02, dentro) * 0.45));
  float z = 0.1 / (0.17 - min(y, beira));
  vec2 chapa = vec2(p.x * z, z);
  float onda = ruido(chapa * vec2(7.0, 24.0) + vec2(t * 0.05, t * 0.16)) * 0.65 + ruido(chapa * vec2(17.0, 58.0) + vec2(-t * 0.07, t * 0.22)) * 0.35;
  float fundo = max(beira - y, 0.0);
  float id = floor(p.x * 2.6);
  float vez = t * 0.23 + hash(vec2(id, 4.0));
  vec2 o = vec2((id + 0.25 + 0.5 * hash(vec2(id, floor(vez)))) / 2.6, 0.03);
  float k = fract(vez);
  float raio = length((vec2(p.x, y) - o) * vec2(1.0, 4.2));
  float anel = exp(-pow((raio - k * 0.2) * 90.0, 2.0)) * (1.0 - k) * (1.0 - k);
  vec2 espelho = vec2(p.x + (onda - 0.5) * 0.05, beira - 0.5 + fundo * 1.7 + (onda - 0.5) * 0.02 + anel * 0.01);
  vec3 c = pele(mix(p, espelho, step(0.5, liquido)), mix(dentro, 0.06, step(0.5, liquido)), b);
  float some = exp(-fundo * 26.0);
  vec3 s = mix(u_cor[3], u_cor[0], 0.62 + 0.3 * onda);
  s = mix(s, c, 0.62 * some);
  s = mix(s, u_cor[1], smoothstep(0.5, 0.8, onda) * (0.28 + 0.16 * b));
  s = mix(s, mix(u_cor[2], u_cor[4], 0.4), smoothstep(0.66, 0.84, onda) * 0.2 * (1.0 - some * 0.7) + anel * 0.4);
  s = mix(s, u_cor[3], exp(-fundo * 210.0) * 0.55);
  s = mix(s, u_cor[2], exp(-pow((fundo - 0.0045) * 620.0, 2.0)) * 0.22 * smoothstep(0.35, 0.7, ruido(vec2(p.x * 9.0, t * 0.1))));
  c = mix(mix(u_cor[3], u_cor[0], 0.45), c, 0.35 + 0.65 * smoothstep(0.0, 0.05, y - beira));
  r = sobre(r, camada(c, m * 0.92 * (1.0 - liquido)));
  r = sobre(r, camada(s, 0.94 * liquido));
  m = max(m, liquido);
  g_firme = m * 0.7;
  return r;
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t;
  float b = batida(t, 1.25 / max(ag, 0.4)) * (1.0 - 0.7 * luto());
  float borda = 1.0 - vinheta(uv, 0.45);
  vec2 q = p * 1.5;
  vec2 deriva = vec2(fbm3(q + t * 0.03), fbm3(q.yx - t * 0.025));
  float n = fbm(q * 1.2 + deriva * 1.8 + vec2(0.0, t * 0.015));
  float tinta = smoothstep(0.42, 0.78, n);
  vec3 c = mix(u_cor[0], u_cor[1], smoothstep(0.55, 0.9, n));
  c = mix(c, u_cor[2], smoothstep(0.85, 1.0, n) * 0.35 * b);
  float a = tinta * borda * (0.45 + 0.25 * b);
  vec4 r = camada(c, a);
  float topo = smoothstep(0.55, 1.0, uv.y) * smoothstep(0.35, 0.8, fbm3(vec2(p.x * 3.0, t * 0.05)));
  r = sobre(r, camada(u_cor[0], topo * 0.35));
  float pulso = exp(-pow(length(p) * 1.1, 2.0)) * b;
  r = sobre(camada(u_cor[1], pulso * 0.08), r);
  r = sobre(r, camada(u_cor[3], borda * borda * 0.4));
  return discreto(r, gruta(r, p, t, b), 0.55);
}
`,
}

export default ceu
