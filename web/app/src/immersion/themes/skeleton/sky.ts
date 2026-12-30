import type { Ceu } from '@/immersion/types'

/* ---------- A CATACUMBA A LUZ DE TOCHA ---------- */

const ceu: Ceu = {
  cores: ['bg4', 'blood', 'blood2', 'gold', 'gold2', 'bg'],
  escala: 0.6,
  frag: `
float junta(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec2 cranio(vec2 q) {
  float topo = length(q * vec2(1.0, 1.06) - vec2(0.0, 0.06)) - 0.3;
  vec2 j = abs(q - vec2(0.0, -0.24)) - vec2(0.13, 0.1);
  float queixo = length(max(j, 0.0)) + min(max(j.x, j.y), 0.0) - 0.05;
  float osso = junta(topo, queixo, 0.12);
  vec2 e = vec2(abs(q.x) - 0.125, q.y + 0.01);
  float olho = length(e * vec2(1.0, 1.15)) - 0.082;
  float nariz = max(abs(q.x) * 1.7 + (q.y + 0.14) * 0.9 - 0.035, -(q.y + 0.19));
  float dentes = max(abs(fract(q.x * 13.0) - 0.5) - 0.12, max(abs(q.y + 0.3) - 0.055, abs(q.x) - 0.13));
  float buraco = min(min(olho, nariz), dentes * 0.08 + 0.004);
  return vec2(osso, buraco);
}
vec4 cena(vec2 uv, vec2 p) {
  float asp = u_res.x / u_res.y;
  float t = u_t * (0.6 + 0.4 * agito());
  vec2 a = vec2(-0.5 * asp - 0.02, -0.16);
  vec2 b = vec2(0.5 * asp + 0.02, -0.1);
  float fa = 0.8 + 0.3 * (ruido(vec2(t * 2.6, 1.0)) - 0.5) + 0.16 * (ruido(vec2(t * 8.0, 4.0)) - 0.5);
  float fb = 0.76 + 0.3 * (ruido(vec2(t * 2.3, 9.0)) - 0.5) + 0.16 * (ruido(vec2(t * 7.4, 3.0)) - 0.5);
  float la = exp(-length((p - a) * vec2(1.25, 0.8)) * 3.6) * fa;
  float lb = exp(-length((p - b) * vec2(1.25, 0.8)) * 3.6) * fb;
  float chama = (la + lb) * (1.0 - 0.6 * luto()) * (1.0 + 0.35 * combate());
  vec2 fonte = la > lb ? a : b;
  vec2 g = p * vec2(9.6, 10.6) + vec2(0.0, 0.35);
  float linha = floor(g.y);
  g.x += mod(linha, 2.0) * 0.5 + sin(linha * 7.3) * 0.16;
  vec2 id = floor(g);
  vec2 h = hash2(id + 3.0);
  vec2 q = fract(g) - 0.5 - (h - 0.5) * vec2(0.16, 0.14);
  float ang = (h.x - 0.5) * 0.7;
  q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q * (0.86 + h.y * 0.22);
  q.x += (h.y - 0.5) * 0.12 * (1.0 - abs(q.x) * 2.0);
  vec2 s = cranio(q);
  float corpo = smoothstep(0.02, -0.02, s.x);
  float rugas = fbm3(g * 5.0 + h * 9.0);
  vec2 plano = q * vec2(3.0, 2.7) + (rugas - 0.5) * 0.5;
  vec3 n = normalize(vec3(plano, sqrt(max(1.0 - dot(plano, plano), 0.02))));
  vec3 luzDir = normalize(vec3(fonte - p, 0.16));
  float dif = pow(clamp(dot(n, luzDir), 0.0, 1.0), 1.3);
  float furos = smoothstep(0.05, -0.02, s.y);
  float beira = smoothstep(0.0, -0.09, s.x);
  float perdido = step(0.2, fract(h.x * 7.3 + h.y * 3.1));
  float manchas = 0.5 + 0.8 * rugas;
  vec3 osso = mix(u_cor[3], mix(u_cor[2], u_cor[5], 0.35), 0.55);
  float claro = dif * (0.35 + 0.65 * beira) * manchas * corpo * (1.0 - 0.96 * furos) * perdido;
  float alcance = smoothstep(0.04, 0.55, chama);
  vec4 res = camada(mix(u_cor[1], u_cor[2], 0.35), chama * 0.42);
  res = sobre(res, camada(u_cor[5], (1.0 - corpo * perdido * beira) * alcance * 0.55));
  res = sobre(res, camada(osso, claro * alcance * 0.72));
  float olhar = smoothstep(0.0, -0.05, s.y) * step(0.975, h.y) * step(-0.12, q.y) * smoothstep(0.5, 1.0, sin(t * 0.35 + h.x * 40.0));
  res = sobre(res, camada(u_cor[2], olhar * 0.6 * alcance));
  float fumo = fbm(p * vec2(1.2, 2.2) + vec2(t * 0.03, -t * 0.05));
  res = sobre(res, camada(mix(u_cor[0], u_cor[1], 0.3), smoothstep(0.45, 0.85, fumo) * smoothstep(0.1, -0.5, p.y) * 0.4));
  res = sobre(res, camada(u_cor[5], (1.0 - vinheta(uv, 0.35)) * 0.25));
  return res;
}
`,
}

export default ceu
