import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'gold2', 'fg3', 'bg'],
  escala: 0.6,
  frag: `
float veu(vec2 p, float t, float escala, vec2 vento) {
  vec2 q = p * escala + vento * t;
  vec2 w = vec2(fbm3(q + 1.7), fbm3(q - 3.1));
  return fbm(q + w * 1.4);
}
vec2 arcada(vec2 p, float passo, float vao, float nasce) {
  float x = (fract(p.x / passo) - 0.5) * passo;
  float boca = p.y < nasce ? abs(x) - vao : length(vec2(abs(x) + vao, p.y - nasce)) - 2.0 * vao;
  float cume = nasce + vao * 1.75 + passo * 0.13;
  return vec2(boca, cume - p.y);
}
vec4 claustro(vec4 r, vec2 uv, vec2 p, float t, float vida) {
  if (uv.y > 0.62) return r;
  vec3 pedra = mix(u_cor[5], u_cor[4], 0.34);
  vec2 b = arcada(vec2(p.x + 0.11, uv.y), 0.235, 0.076, 0.15);
  float some = smoothstep(0.0, 0.2, b.y + 0.12);
  float mb = smoothstep(-0.002, 0.002, b.x) * smoothstep(0.0, 0.14, b.y);
  r = sobre(r, camada(mix(pedra, u_cor[0], 0.45), mb * 0.42 * some));
  float nevoa = fbm3(vec2(p.x * 1.7 + t * 0.03, uv.y * 4.0));
  r = sobre(r, camada(mix(u_cor[1], u_cor[4], 0.5), smoothstep(0.35, 0.8, nevoa) * smoothstep(0.5, 0.05, uv.y) * 0.26));
  vec2 a = arcada(vec2(p.x, uv.y), 0.52, 0.17, 0.2);
  float ma = smoothstep(-0.002, 0.002, a.x) * smoothstep(0.0, 0.05, a.y);
  float frisos = 0.5 + 0.5 * cos(a.x * 420.0);
  float moldura = smoothstep(0.034, 0.0, a.x) * (0.4 + 0.6 * frisos);
  float grao = fbm3(p * vec2(9.0, 14.0));
  vec3 c = mix(u_cor[5], pedra, 0.35 + 0.45 * grao + 0.35 * moldura);
  r = sobre(r, camada(c, ma * 0.86));
  float chao = 0.03 + 0.006 * fbm3(vec2(p.x * 8.0, 1.0));
  r = sobre(r, camada(mix(u_cor[5], u_cor[0], 0.35), smoothstep(0.002, -0.002, uv.y - chao) * 0.94));
  float asp = u_res.x / u_res.y;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float s = hash(vec2(fi, 5.0));
    float lado = i < 4 ? -1.0 : 1.0;
    float cx = lado * (asp * 0.5 - 0.05 - mod(fi, 4.0) * 0.045 - s * 0.012);
    float alt = 0.035 + 0.07 * hash(vec2(fi, 9.0));
    vec2 q = vec2(p.x - cx, uv.y - chao);
    if (abs(q.x) > 0.3) continue;
    float cera = smoothstep(0.0013, -0.0013, max(abs(q.x) - 0.0085, max(q.y - alt - 0.003 * ruido(vec2(q.x * 300.0 + fi, 1.0)), -q.y)));
    float treme = 0.8 + 0.2 * ruido(vec2(t * 2.2 + fi * 7.0, fi));
    float dentro = smoothstep(0.05, 0.0, alt - q.y) * 0.6 + 0.16;
    vec3 cc = mix(mix(u_cor[4], u_cor[5], 0.3), u_cor[3], dentro * treme * vida) * (0.78 + 0.22 * smoothstep(-0.0085, 0.004, q.x));
    r = sobre(r, camada(cc, cera * 0.95));
    vec2 f = q - vec2((ruido(vec2(t * 1.3 + fi, 4.0)) - 0.5) * 0.006 * smoothstep(0.0, 0.02, q.y - alt), alt + 0.012);
    float gota = length(vec2(f.x * (2.4 + 1.6 * smoothstep(-0.004, 0.012, f.y)), f.y)) - 0.011 * treme;
    r = sobre(r, camada(u_cor[3], exp(-length(f) * 17.0) * 0.32 * treme * vida));
    r = sobre(r, camada(mix(u_cor[3], vec3(1.0), smoothstep(0.0, -0.008, gota) * 0.6), smoothstep(0.0015, -0.002, gota) * vida * 0.95));
  }
  g_firme = max(ma, smoothstep(0.1, 0.0, uv.y)) * 0.4;
  return r;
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
  r = discreto(r, claustro(r, uv, p, t, 1.0 - 0.5 * luto()), 0.58);
  r = sobre(r, camada(u_cor[0], d1 * 0.4 * (1.0 - abre)));
  r = sobre(r, camada(mix(u_cor[1], u_cor[4], 0.5), d2 * 0.28 * (1.0 - abre)));
  r = sobre(r, camada(mix(u_cor[4], u_cor[2], 0.3), d3 * 0.14 * (1.0 - abre)));
  r = sobre(r, camada(u_cor[5], (1.0 - vinheta(uv, 0.4)) * 0.45));
  return r;
}
`,
}

export default ceu
