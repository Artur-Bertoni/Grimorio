import { PREDIOS } from '@/immersion/kit/scenery'
import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood', 'blood2', 'gold', 'gold2', 'bg', 'line2'],
  escala: 0.75,
  frag: `${PREDIOS}
vec4 letreiros(vec2 p, float larg, float semente, float t) {
  float x = p.x / larg + semente;
  float id = floor(x);
  float s = hash(vec2(id, semente + 6.0));
  if (s < 0.6) return vec4(0.0);
  float px = (fract(x) - 0.2 - 0.6 * hash(vec2(id, 8.0))) * larg;
  float base = 0.05 + 0.06 * hash(vec2(id, 9.0));
  float alt = 0.035 + 0.05 * s;
  float y = (p.y - base) / alt;
  vec3 cor = s > 0.87 ? u_cor[3] : (s > 0.72 ? u_cor[1] : u_cor[0]);
  float liga = step(0.12, fract(t * 0.07 + s * 9.0)) * (0.9 + 0.1 * sin(t * 0.8 + id));
  float caixa = max(abs(px) - 0.009, (abs(y - 0.5) - 0.5) * alt);
  float tubo = smoothstep(0.0022, 0.0006, abs(caixa));
  float sinal = step(0.35, hash(vec2(floor(y * 7.0), id + floor((px + 0.006) * 330.0)))) * step(abs(px), 0.0055) * step(0.08, y) * step(y, 0.92);
  float halo = exp(-max(caixa, 0.0) * 42.0) * 0.34;
  float a = clamp(tubo + sinal * 0.55 + halo, 0.0, 1.0) * liga;
  return camada(mix(cor, vec3(1.0), tubo * 0.3 * (1.0 - u_claro)), a);
}
vec4 cidade(vec2 p, float t) {
  vec3 fundo = mix(u_cor[4], u_cor[5], 0.75);
  vec4 r = predios(p, 0.062, 0.24, 3.0, 0.1, t, mix(fundo, u_cor[0], 0.2 + 0.06 * u_claro), u_cor[1], u_cor[3]) * 0.62;
  float ar = fbm3(vec2(p.x * 2.0 - t * 0.04, p.y * 6.0));
  r = sobre(r, camada(mix(u_cor[0], u_cor[2], smoothstep(-0.6, 0.6, p.x)), smoothstep(0.26, 0.0, p.y) * (0.16 + 0.2 * ar) * step(0.0, p.y)));
  r = sobre(r, predios(p, 0.1, 0.16, 11.0, 0.13, t, mix(mix(u_cor[4], u_cor[5], 0.45), u_cor[0], 0.5 * u_claro), u_cor[3], u_cor[1]) * 0.94);
  r = sobre(r, letreiros(p, 0.21, 4.0, t));
  return r;
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.7 + 0.3 * ag);
  float apaga = 1.0 - 0.6 * luto();
  vec2 a = vec2(-0.55 + sin(t * 0.07) * 0.15, 0.35 + cos(t * 0.05) * 0.1);
  vec2 b = vec2(0.6 + cos(t * 0.06) * 0.15, -0.2 + sin(t * 0.08) * 0.1);
  float n = fbm(p * 1.4 + vec2(t * 0.02, 0.0));
  float ga = exp(-pow(length(p - a), 2.0) * 2.2) * (0.6 + 0.6 * n);
  float gb = exp(-pow(length(p - b), 2.0) * 2.0) * (0.6 + 0.6 * n);
  vec4 r = camada(u_cor[0], ga * 0.32 * apaga);
  r = sobre(r, camada(u_cor[2], gb * 0.28 * apaga));
  float chao = smoothstep(0.28, 0.0, uv.y);
  float reflexo = fbm3(vec2(p.x * 9.0, uv.y * 0.6 - t * 0.05));
  vec3 mistura = mix(u_cor[1], u_cor[3], smoothstep(0.3, 0.7, fbm3(vec2(p.x * 1.5, t * 0.03))));
  r = sobre(r, camada(mistura, chao * smoothstep(0.5, 0.85, reflexo) * 0.3 * apaga));
  float nevoa = fbm(vec2(p.x * 1.2 - t * 0.03, uv.y * 2.4));
  r = sobre(r, camada(u_cor[5], smoothstep(0.5, 0.85, nevoa) * 0.22));
  vec4 antes = r;
  float rua = 0.085;
  if (uv.y > rua) {
    if (uv.y < 0.5) r = sobre(r, cidade(vec2(p.x, uv.y - rua), t) * apaga);
  } else {
    float prof = (rua - uv.y) / rua;
    float on = ruido(vec2(p.x * 60.0, 9.0 / (prof + 0.2) - t * 0.5)) - 0.5;
    vec4 e = cidade(vec2(p.x + on * 0.02 * (0.3 + prof), prof * 0.3 + abs(on) * 0.02), t);
    r = sobre(r, camada(mix(u_cor[4], u_cor[5], 0.2), 0.8));
    r = sobre(r, e * (0.62 - 0.3 * prof) * (0.7 + on) * apaga);
    r = sobre(r, camada(mix(u_cor[1], u_cor[3], smoothstep(-0.5, 0.5, p.x)), smoothstep(0.05, 0.0, prof) * 0.55 * apaga));
  }
  r = discreto(antes, r, 0.55);
  g_firme = smoothstep(0.3, 0.2, uv.y) * 0.4;
  float linhas = 0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159);
  r *= 0.92 + 0.08 * linhas;
  float falha = step(0.997, hash(vec2(floor(uv.y * 60.0), floor(t * 8.0)))) * 0.5 * (0.4 + ag);
  r = sobre(r, camada(u_cor[3], falha * 0.1));
  r = sobre(r, camada(u_cor[4], (1.0 - vinheta(uv, 0.4)) * 0.45));
  return r;
}
`,
}

export default ceu
