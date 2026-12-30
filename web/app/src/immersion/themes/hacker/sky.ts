import type { Ceu } from '@/immersion/types'

/* ---------- A CHUVA DE CODIGO ---------- */

const ceu: Ceu = {
  escala: 1,
  cores: ['blood-dim', 'blood', 'blood2', 'gold2', 'fg', 'bg'],
  frag: `
float tracoH(vec2 f, float y, float a, float b) {
  return max(abs(f.y - y), max(a - f.x, f.x - b));
}
float tracoV(vec2 f, float x, float a, float b) {
  return max(abs(f.x - x), max(a - f.y, f.y - b));
}
float sinal(vec2 f, vec2 id) {
  vec2 a = hash2(id);
  vec2 b = hash2(id + 41.7);
  vec2 c = hash2(id + 97.3);
  float d = 1.0;
  if (a.x > 0.3) d = min(d, tracoH(f, 0.82, 0.16, 0.84));
  if (a.y > 0.45) d = min(d, tracoH(f, 0.5, 0.16 + 0.3 * step(0.6, b.x), 0.84));
  if (b.x > 0.55) d = min(d, tracoH(f, 0.16, 0.16, 0.84));
  if (b.y > 0.5) d = min(d, tracoV(f, 0.18, 0.16, 0.82));
  if (c.x > 0.42) d = min(d, tracoV(f, 0.5, 0.16, 0.5 + 0.4 * step(0.5, c.y)));
  if (c.y > 0.45) d = min(d, tracoV(f, 0.82, 0.3 * step(0.5, a.x) + 0.16, 0.82));
  if (a.x + c.x < 0.8) d = min(d, max(abs(f.x - f.y * 0.8 - 0.08) * 0.8, abs(f.y - 0.5) - 0.34));
  return smoothstep(0.085, 0.03, d);
}
vec2 chuva(vec2 px, float lado, float semente, float t, float cheia) {
  vec2 cel = vec2(lado, lado * 1.3);
  vec2 id = floor(px / cel);
  vec2 f = fract(px / cel);
  vec2 h = hash2(vec2(id.x, semente));
  if (h.x > cheia) return vec2(0.0);
  float comp = 14.0 + floor(h.y * 22.0);
  float folga = comp + 46.0 + floor(h.y * 130.0);
  float vel = 5.0 + h.y * 9.0;
  float passo = floor(t * vel + h.x * 911.0);
  float atras = mod(id.y + passo, folga);
  if (atras > comp) return vec2(0.0);
  float forca = pow(max(1.0 - atras / comp, 0.0), 1.6);
  float troca = floor(t * (0.5 + 2.5 * hash(id + semente)));
  float s = sinal(f, id + vec2(semente, troca * 3.1));
  return vec2(s * forca, s * step(atras, 0.5));
}
vec4 cena(vec2 uv, vec2 p) {
  float t = u_t * (0.5 + 0.5 * agito());
  vec2 px = vec2(uv.x, uv.y) * u_res;
  float claridade = fbm3(p * 1.1 + vec2(0.0, t * 0.05));
  vec4 res = camada(u_cor[0], smoothstep(0.35, 0.9, claridade) * 0.34 + (1.0 - vinheta(uv, 0.4)) * 0.22);
  vec2 longe = chuva(px, 13.0, 3.0, t * 0.7, 0.26);
  res = sobre(res, camada(u_cor[1], longe.x * 0.24));
  vec2 perto = chuva(px, 19.0, 71.0, t, 0.24);
  float mouse = u_mouse.z * exp(-length((uv - u_mouse.xy) * vec2(u_res.x / u_res.y, 1.0)) * 6.0);
  res = sobre(res, camada(mix(u_cor[2], vec3(1.0, 0.35, 0.3), combate() * 0.35), perto.x * (0.3 + mouse * 0.5) * (1.0 - 0.6 * luto())));
  res = sobre(res, camada(mix(u_cor[3], vec3(1.0), 0.45), perto.y * 0.7));
  float linha = 0.5 + 0.5 * sin(px.y * 2.0943);
  res = sobre(res, camada(u_cor[5], linha * 0.1));
  float varre = fract(t * 0.045);
  res = sobre(res, camada(u_cor[2], exp(-abs(uv.y - 1.0 + varre) * 60.0) * 0.07));
  return res;
}
`,
}

export default ceu
