import { PREDIOS } from '@/immersion/kit/scenery'
import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['fg3', 'fg2', 'gold', 'blood', 'bg', 'line2'],
  escala: 0.6,
  frag: `${PREDIOS}
float voluta(vec2 uv, float ox, float t, float semente) {
  float asp = u_res.x / u_res.y;
  float h = uv.y;
  float x = (uv.x - ox) * asp;
  float sobe = h * 3.2 - t * 0.22;
  float curva = (fbm3(vec2(sobe, semente)) - 0.5) * 0.5 * h + sin(h * 6.0 - t * 0.5 + semente) * 0.035 * h;
  float torce = (fbm3(vec2(x * 7.0, h * 5.0 - t * 0.35 + semente)) - 0.5) * 0.12 * h;
  float w = 0.006 + 0.075 * h * h + 0.02 * h;
  float d = (x - curva - torce) / w;
  float corpo = exp(-d * d);
  float fios = 1.0 - abs(sin(d * 2.2 + fbm3(vec2(d * 0.6, sobe * 1.4)) * 5.0));
  fios = smoothstep(0.55, 1.0, fios);
  float rasga = smoothstep(0.35, 0.7, fbm3(vec2(d * 0.4 + semente, sobe * 2.2)));
  float vida = smoothstep(0.0, 0.06, h) * smoothstep(0.95, 0.35, h);
  return corpo * (0.35 + 0.65 * fios) * mix(0.45, 1.0, rasga) * vida;
}
float chuva(vec2 uv, float t, float colunas, float vel, float comp, float semente) {
  vec2 q = vec2(uv.x * u_res.x / u_res.y, uv.y);
  q = vec2(q.x + q.y * 0.28, q.y);
  float cx = q.x * colunas;
  float id = floor(cx);
  float fx = fract(cx);
  float r = hash(vec2(id, semente));
  float y = q.y * 2.5 + t * vel * (0.8 + 0.5 * r) + r * 17.0;
  float seg = fract(y);
  float fio = seg < comp ? 1.0 - seg / comp : 0.0;
  float largura = smoothstep(0.22, 0.0, abs(fx - 0.5));
  return fio * largura * step(0.45, hash(vec2(id, semente + floor(y))));
}
float poste(vec2 p, vec2 pe, float alt, out float lampada) {
  vec2 q = p - pe;
  float mastro = abs(q.x) - 0.0028 - 0.003 * smoothstep(0.05, 0.0, q.y);
  mastro = max(mastro, max(-q.y, q.y - alt));
  float braco = max(abs(length((q - vec2(0.0, alt)) * vec2(1.0, 1.5)) - 0.034) - 0.002, max(-(q.y - alt), -q.x));
  vec2 l = q - vec2(0.035, alt - 0.012);
  float cupula = max(abs(l.x) - 0.004 - 0.011 * clamp(-l.y / 0.016 + 0.6, 0.0, 1.0), abs(l.y) - 0.009);
  lampada = length((l + vec2(0.0, 0.013)) * vec2(1.0, 1.6));
  return min(min(mastro, braco), cupula);
}
vec4 rua(vec4 r, vec2 uv, vec2 p, float t, float vida) {
  float asp = u_res.x / u_res.y;
  float chao = 0.12;
  vec2 q = vec2(p.x, uv.y - chao);
  vec2 pe = vec2(-asp * 0.36, chao - 0.035);
  vec3 tijolo = mix(mix(u_cor[4], u_cor[5], 0.6), u_cor[0], 0.62 * u_claro);
  vec3 ao_longe = mix(tijolo, u_cor[4], mix(0.35, 0.6, u_claro));
  float lampada;
  if (uv.y > 0.48) return r;
  float ma = poste(vec2(p.x, uv.y), pe, 0.29, lampada);
  vec2 foco = pe + vec2(0.035, 0.265);
  float halo = exp(-lampada * 11.0) * 0.6 + exp(-lampada * 3.6) * 0.24;
  halo *= smoothstep(0.48, 0.36, uv.y);
  if (q.y > 0.0) {
    float some = smoothstep(0.34, 0.1, q.y);
    r = sobre(r, predios(q, 0.13, 0.27, 5.0, 0.06, t, ao_longe, u_cor[2], u_cor[1]) * 0.7 * some);
    r = sobre(r, camada(u_cor[0], fbm3(vec2(p.x * 2.0 - t * 0.03, uv.y * 7.0)) * smoothstep(0.2, 0.0, q.y) * 0.24));
    r = sobre(r, predios(q, 0.2, 0.17, 8.0, 0.05, t, tijolo * 0.85, u_cor[2], u_cor[1]) * 0.94);
  } else {
    float prof = -q.y / chao;
    float ond = ruido(vec2(p.x * (44.0 - 20.0 * prof), 5.0 / (prof + 0.22) + t * 0.12));
    float pedra = ruido(vec2(p.x * 34.0 / (0.6 + prof), 14.0 / (prof + 0.3)));
    vec3 c = mix(u_cor[4], u_cor[5], 0.25 + 0.4 * pedra);
    float poca = smoothstep(0.46, 0.6, fbm3(vec2(p.x * 2.3, prof * 1.4 + 3.0)));
    float dx = p.x - foco.x;
    float risco = exp(-dx * dx / (0.0012 + 0.012 * prof)) * (0.45 + 0.9 * smoothstep(0.35, 0.8, ond));
    c = mix(c, u_cor[2], clamp(risco * (0.3 + 0.5 * poca) * vida, 0.0, 0.8));
    float dn = p.x - asp * 0.43;
    c = mix(c, u_cor[3], exp(-dn * dn * 9.0) * (0.15 + 0.6 * poca * ond) * vida);
    vec2 g = vec2(p.x * 7.0 / (0.5 + prof), 3.0 / (prof + 0.35));
    vec2 id = floor(g);
    float vez = t * 0.55 + hash(id) * 5.0;
    vec2 o = hash2(id + floor(vez)) * 0.6 + 0.2;
    float anel = exp(-pow((length((fract(g) - o) * vec2(1.0, 0.8)) - fract(vez) * 0.3) * 26.0, 2.0)) * (1.0 - fract(vez));
    c = mix(c, u_cor[1], anel * poca * 0.3 + poca * 0.07);
    r = sobre(r, camada(c, 0.94));
    r = sobre(r, camada(u_cor[4], smoothstep(0.07, 0.0, prof) * 0.6));
  }
  r = sobre(r, camada(mix(u_cor[2], u_cor[1], 0.3), clamp(halo * vida, 0.0, 0.75)));
  float cone = smoothstep(0.0, 0.03, foco.y - uv.y) * smoothstep(1.0, 0.2, abs(p.x - foco.x) / (0.02 + (foco.y - uv.y) * 0.55));
  r = sobre(r, camada(u_cor[2], clamp(cone, 0.0, 1.0) * 0.1 * smoothstep(0.3, 0.05, foco.y - uv.y) * vida));
  r = sobre(r, camada(mix(mix(u_cor[4], u_cor[5], 0.15), u_cor[0], u_claro * 0.7), smoothstep(0.0015, -0.0015, ma)));
  r = sobre(r, camada(mix(u_cor[2], vec3(1.0), 0.5 * (1.0 - u_claro)), smoothstep(0.012, 0.004, lampada) * vida));
  g_firme = smoothstep(0.3, 0.12, uv.y) * 0.3;
  return r;
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t;
  vec2 j = uv - vec2(0.72, 0.62);
  vec2 janela = vec2(j.x * 0.9 + j.y * 0.45, j.y - j.x * 0.2);
  float area = smoothstep(0.5, 0.05, length(janela * vec2(2.0, 1.4))) * (0.7 + 0.3 * fbm3(janela * 3.0 + 2.0));
  float frestas = smoothstep(0.25, 0.75, abs(fract((janela.y + janela.x * 0.15) * 11.0) - 0.5) * 2.0);
  float persiana = area * frestas * (1.0 - 0.5 * luto());
  vec4 r = camada(mix(u_cor[1], u_cor[2], 0.25), persiana * 0.1);
  float pisca = step(0.2, fbm3(vec2(t * 3.0, 0.0))) * 0.7 + 0.3;
  float neon = exp(-pow(length((uv - vec2(1.05, 0.25)) * vec2(1.0, 1.6)), 2.0) * 4.0) * pisca;
  r = sobre(r, camada(u_cor[3], neon * 0.22 * (0.6 + 0.4 * ag)));
  vec2 q = vec2(p.x * 1.6 + sin(t * 0.1) * 0.2, p.y * 1.2 - t * 0.04);
  vec2 w = vec2(fbm3(q * 1.3 + t * 0.03), fbm3(q * 1.3 - 2.0));
  float f = fbm(q + w * 2.0);
  float fumo = smoothstep(0.55, 0.9, f) * smoothstep(-0.1, 0.6, uv.y);
  r = sobre(r, camada(u_cor[0], fumo * (0.1 + persiana * 0.35)));
  r = discreto(r, rua(r, uv, p, t, 1.0 - 0.5 * luto()), 0.62);
  float gotas = chuva(uv, t, 70.0, 1.9, 0.09, 3.0) * 0.6 + chuva(uv, t, 130.0, 1.3, 0.06, 9.0) * 0.35;
  r = sobre(r, camada(u_cor[1], gotas * (0.16 + area * 0.24) * (0.5 + 0.5 * ag) * (1.0 - 0.6 * luto())));
  float fumaca = voluta(uv, 0.14, t, 1.3) + voluta(uv, 0.9, t * 0.85, 7.1) * 0.6;
  r = sobre(r, camada(mix(u_cor[0], u_cor[1], 0.35 + persiana * 2.0), fumaca * 0.3));
  r = sobre(r, camada(u_cor[4], (1.0 - vinheta(uv, 0.35)) * 0.6));
  float grao = hash(gl_FragCoord.xy + floor(t * 24.0) * 17.0);
  r = sobre(r, camada(u_cor[1], (grao - 0.5) * (grao - 0.5) * 0.22));
  return r;
}
`,
}

export default ceu
