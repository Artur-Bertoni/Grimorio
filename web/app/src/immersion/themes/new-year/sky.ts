import { PREDIOS } from '@/immersion/kit/scenery'
import type { Ceu } from '@/immersion/types'

/* ---------- CEU DA VIRADA: FUMACA ILUMINADA PELOS FOGOS ---------- */

const ceu: Ceu = {
  cores: ['bg4', 'blood', 'blood2', 'gold', 'gold2', 'bg'],
  escala: 0.6,
  frag: `${PREDIOS}
vec4 fogo(vec2 p, float n, float t, float asp) {
  float ciclo = 6.2 + n * 1.7;
  float k = t / ciclo + n * 0.37;
  float vez = floor(k);
  float f = fract(k);
  vec2 h = hash2(vec2(vez, n * 17.0 + 3.0));
  vec2 c = vec2((h.x - 0.5) * asp * 0.86, 0.02 + h.y * 0.34);
  float subida = 0.16;
  vec3 cor = h.x < 0.34 ? u_cor[4] : (h.x < 0.67 ? u_cor[2] : mix(u_cor[3], u_cor[4], 0.4));
  if (f < subida) {
    float s = f / subida;
    float y = mix(-0.55, c.y, 1.0 - (1.0 - s) * (1.0 - s));
    vec2 q = p - vec2(c.x + sin(s * 9.0) * 0.004, y);
    float rabo = exp(-abs(q.x) * 420.0) * smoothstep(0.0, -0.005, q.y) * exp(q.y * 16.0) * (1.0 - s * 0.5);
    return vec4(u_cor[4] * rabo * 0.4, rabo * 0.4);
  }
  float s = (f - subida) / (1.0 - subida);
  float abre = 1.0 - exp(-s * 5.0);
  float raio = (0.15 + h.y * 0.09) * abre;
  vec2 q = p - c + vec2(0.0, s * s * 0.09);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float brilho = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float total = 22.0 - fi * 8.0;
    float fatia = ang / 6.28318 * total + fi * 0.5;
    float idn = floor(fatia);
    float acaso = hash(vec2(idn, vez + n * 9.0 + fi * 31.0));
    float larg = abs(fract(fatia) - 0.5) * 6.28318 / total * r;
    float ponta = raio * (0.72 + 0.28 * acaso) * (1.0 - fi * 0.42);
    float fio = exp(-larg * 330.0) * smoothstep(ponta, ponta * 0.86, r) * smoothstep(ponta * (0.1 + s * 0.85), ponta, r);
    float cabeca = exp(-(larg * larg + (r - ponta) * (r - ponta)) * 60000.0);
    float crepita = 0.55 + 0.45 * hash(vec2(idn, floor(t * 14.0) + fi));
    brilho += fio * 0.7 + cabeca * mix(1.0, crepita, smoothstep(0.3, 0.7, s)) * 1.2;
  }
  float vida = pow(max(1.0 - s, 0.0), 1.5);
  float nucleo = exp(-r * 26.0) * exp(-s * 13.0);
  float clar = exp(-r * 5.5) * exp(-s * 4.2) * 0.3;
  vec3 tom = mix(cor, u_cor[4], exp(-s * 5.0) * 0.6);
  float a = clamp(brilho * vida * 1.35 + nucleo * 0.8 + clar, 0.0, 1.0);
  return vec4(tom * a, a);
}
vec4 orla(vec2 p, float t) {
  vec3 noite = mix(u_cor[5], u_cor[0], 0.7);
  vec4 r = predios(p, 0.066, 0.17, 2.0, 0.13, t, mix(noite, u_cor[1], 0.22), u_cor[4], u_cor[2]) * 0.62;
  float asp = u_res.x / u_res.y;
  vec2 q = p - vec2(-asp * 0.27, 0.118);
  float raio = length(q);
  if (raio < 0.13) {
    float ang = atan(q.y, q.x) + t * 0.05;
    float aro = smoothstep(0.0022, 0.0006, abs(raio - 0.1)) + 0.5 * smoothstep(0.0018, 0.0004, abs(raio - 0.088));
    float f = ang / 6.28318 * 16.0;
    float raioz = smoothstep(0.0014, 0.0003, abs(fract(f) - 0.5) * 6.28318 / 16.0 * raio) * step(raio, 0.1) * 0.5;
    float a2 = (floor(f) + 0.5) / 16.0 * 6.28318 - t * 0.05;
    float bola = smoothstep(0.0058, 0.0025, length(q - vec2(cos(a2), sin(a2)) * 0.1));
    float pes = smoothstep(0.002, 0.0006, abs(abs(q.x) + q.y * 0.42) * 0.92) * step(q.y, 0.0);
    r = sobre(r, camada(mix(u_cor[3], u_cor[4], 0.5), max(max(aro, raioz), pes) * 0.65));
    r = sobre(r, camada(mix(u_cor[4], u_cor[2], step(0.5, fract(floor(f) * 0.5))), bola));
  }
  return sobre(r, predios(p, 0.105, 0.11, 7.0, 0.17, t, mix(noite * 0.8, u_cor[1] * 0.8, 0.42 * u_claro), u_cor[4], u_cor[3]) * 0.95);
}
vec4 cena(vec2 uv, vec2 p) {
  float asp = u_res.x / u_res.y;
  float t = u_t * (0.75 + 0.6 * agito());
  vec4 res = camada(mix(u_cor[0], u_cor[1], 0.35), smoothstep(-0.55, 0.55, p.y) * 0.3);
  float luzes = exp(-(p.y + 0.5) * 4.4);
  res = sobre(res, camada(mix(u_cor[3], u_cor[2], 0.25), clamp(luzes, 0.0, 1.0) * 0.2));
  vec2 g = p * 30.0;
  vec2 h = hash2(floor(g));
  float ponto = smoothstep(0.09, 0.0, length(fract(g) - 0.2 - h * 0.6)) * step(0.9, h.x);
  res = sobre(res, camada(u_cor[4], ponto * (0.4 + 0.3 * sin(t + h.y * 40.0)) * smoothstep(-0.2, 0.3, p.y)));
  float fumo = fbm(p * vec2(1.3, 2.1) + vec2(t * 0.04, -t * 0.012));
  float forca = (1.0 - 0.75 * luto());
  vec4 tudo = vec4(0.0);
  float clarao = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 f = fogo(p, float(i), t, asp);
    tudo += f * (1.0 - tudo.a);
    clarao += f.a;
  }
  res = sobre(res, camada(mix(u_cor[0], u_cor[3], clamp(clarao, 0.0, 0.5)), smoothstep(0.42, 0.88, fumo) * 0.3));
  tudo *= forca;
  res = vec4(res.rgb * (1.0 - tudo.a) + tudo.rgb, max(res.a, tudo.a));
  res = sobre(res, camada(u_cor[5], (1.0 - vinheta(uv, 0.3)) * 0.4));
  float margem = 0.09;
  if (uv.y > 0.45) return res;
  vec4 d = res;
  if (uv.y > margem) {
    d = sobre(d, orla(vec2(p.x, uv.y - margem), t));
  } else {
    float prof = (margem - uv.y) / margem;
    float on = ruido(vec2(p.x * (60.0 - 26.0 * prof), 6.0 / (prof + 0.18) + t * 0.4)) - 0.5;
    vec4 e = orla(vec2(p.x + on * 0.014 * (0.3 + prof), prof * 0.2 + abs(on) * 0.03), t);
    d = sobre(d, camada(mix(u_cor[5], u_cor[0], 0.4), 0.88));
    d = sobre(d, e * (0.66 - 0.35 * prof) * (0.75 + on));
    d = sobre(d, camada(mix(u_cor[3], u_cor[2], 0.4), clamp(clarao, 0.0, 0.6) * smoothstep(0.0, 0.4, on) * 0.8));
    d = sobre(d, camada(u_cor[4], smoothstep(0.05, 0.0, prof) * 0.35));
  }
  g_firme = smoothstep(0.3, 0.15, uv.y) * 0.4;
  return discreto(res, d, 0.62);
}
`,
}

export default ceu
