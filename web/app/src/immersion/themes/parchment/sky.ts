import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['line2', 'gold', 'blood-dim', 'fg3', 'bg4', 'warn'],
  escala: 0.85,
  frag: `
vec4 mesa(vec4 r, vec2 uv, vec2 p) {
  if (uv.y > 0.5) return r;
  float asp = u_res.x / u_res.y;
  float n = 1.3 / u_res.y;
  float borda = 0.05;
  vec3 escuro = mix(u_cor[3], u_cor[2], 0.35) * mix(0.8, 0.6, u_claro);
  vec3 mad = mix(escuro, u_cor[1], 0.35);
  vec2 k = vec2(p.x - asp * 0.5 + 0.2, uv.y - borda + 0.012);
  float sombra = exp(-pow(max(0.0, length(vec2((k.x + 0.025) * 0.8, k.y * 5.0)) - 0.03) * 16.0, 2.0));
  vec2 z = vec2(p.x + asp * 0.5 - 0.19, uv.y - borda - 0.014);
  float sombraz = exp(-pow(max(0.0, length(vec2(max(abs(z.x + 0.012) - 0.12, 0.0), (z.y + 0.026) * 3.0)) - 0.008) * 26.0, 2.0));
  if (uv.y < borda) {
    float veio = fbm(vec2(p.x * 2.6, uv.y * 60.0 + fbm3(vec2(p.x * 3.0, 2.0)) * 3.0));
    vec3 c = mix(mad, escuro, smoothstep(0.35, 0.75, veio));
    c = mix(c, u_cor[1], smoothstep(0.008, 0.0, borda - uv.y) * 0.35);
    c *= 1.0 - 0.5 * max(sombra, sombraz);
    r = sobre(r, camada(c, 0.6));
  }
  vec2 u = z / vec2(0.128, 0.024);
  float rolo = max(abs(z.x) - 0.12 - 0.003 * ruido(vec2(z.y * 160.0, 3.0)), abs(z.y) - 0.022);
  float volta = clamp(1.0 - u.y * u.y, 0.0, 1.0);
  vec3 papel = mix(mix(u_cor[0], u_cor[3], 0.3), mix(u_cor[4], vec3(1.0), 0.3 * u_claro), 0.2 + 0.7 * sqrt(volta) * smoothstep(-1.1, 0.7, u.y + 0.25));
  papel = mix(papel, escuro, smoothstep(0.62, 0.8, ruido(vec2(p.x * 24.0, uv.y * 40.0))) * 0.12);
  papel = mix(papel, escuro, smoothstep(0.0025, 0.0, abs(z.y + 0.006 - 0.0015 * sin(z.x * 20.0))) * 0.4);
  float fitax = smoothstep(0.009, 0.0075, abs(z.x - 0.01));
  papel = mix(papel, u_cor[2] * (0.6 + 0.5 * volta), fitax);
  r = sobre(r, camada(papel, smoothstep(n, -n, rolo) * 0.94));
  float lacre = length(z - vec2(0.01, -0.001)) - 0.0145 - 0.0018 * sin(atan(z.y, z.x - 0.01) * 7.0);
  float relevo = smoothstep(0.004, 0.0, abs(length(z - vec2(0.01, -0.001)) - 0.0095));
  vec3 cl = u_cor[2] * (0.72 + 0.5 * smoothstep(-0.014, 0.014, z.y - (z.x - 0.01) * 0.6) - 0.22 * relevo);
  r = sobre(r, camada(cl, smoothstep(n, -n, lacre) * 0.97));
  float corpo = max(abs(k.x) - 0.034 + 0.006 * smoothstep(0.02, 0.045, k.y), max(-k.y, k.y - 0.044));
  float gargalo = max(abs(k.x) - 0.016, max(0.04 - k.y, k.y - 0.06));
  float boca = max(abs(k.x) - 0.0205, max(0.056 - k.y, k.y - 0.063));
  float vidro = min(min(corpo, gargalo), boca);
  float cx = k.x / 0.034;
  vec3 cv = mix(escuro * 0.45, mix(u_cor[3], u_cor[0], 0.5), 0.12 + 0.5 * smoothstep(0.72, 1.0, abs(cx)) + 0.3 * smoothstep(0.03, 0.036, k.y));
  cv = mix(cv, vec3(1.0), smoothstep(0.1, 0.0, abs(cx + 0.55)) * smoothstep(0.004, 0.012, k.y) * smoothstep(0.036, 0.028, k.y) * 0.4);
  float s = clamp((k.y - 0.05) / 0.3, 0.0, 1.0);
  float eixo = 0.006 + 0.11 * s + 0.045 * s * s;
  float dx = (k.x - eixo) * 0.93;
  float pena = smoothstep(0.24, 0.42, s) * (1.0 - pow(s, 7.0));
  float lg = (dx < 0.0 ? 0.03 : 0.018) * pena * (0.75 + 0.25 * sin(s * 3.1416));
  float barba = fract((s * 0.3 + abs(dx) * 0.9) * 260.0);
  float corte = ruido(vec2(floor((s * 0.3 + abs(dx) * 0.9) * 90.0), sign(dx) + 5.0));
  float folha = abs(dx) - lg * (0.82 + 0.3 * corte);
  float viva = step(0.05, k.y) * step(k.y, 0.35);
  vec3 cp = mix(mix(u_cor[4], vec3(1.0), 0.35 * u_claro), u_cor[0], 0.25 + 0.4 * smoothstep(0.0, 0.03, abs(dx)) + 0.16 * barba);
  r = sobre(r, camada(escuro, smoothstep(0.012, -0.01, folha - 0.004 + 0.0 * dx) * viva * 0.12));
  r = sobre(r, camada(cp, smoothstep(n, -n, folha) * viva * 0.95));
  r = sobre(r, camada(mix(u_cor[3], u_cor[0], 0.35), smoothstep(n, -n, abs(dx) - 0.0021 * (1.1 - s)) * viva));
  r = sobre(r, camada(cv, smoothstep(n, -n, vidro) * 0.96));
  g_firme = smoothstep(0.45, 0.35, uv.y) * 0.55;
  return r;
}
vec4 cena(vec2 uv, vec2 p) {
  float t = u_t;
  float borda = 1.0 - vinheta(uv, 0.5);
  float mancha = fbm(p * 1.8 + 11.0);
  float tinta = smoothstep(0.5, 0.85, mancha) * (0.3 + 0.7 * borda);
  vec4 r = camada(mix(u_cor[0], u_cor[5], 0.35), tinta * 0.3);
  float fibra = ruido(vec2(p.x * 3.0, p.y * 90.0)) * ruido(vec2(p.x * 40.0, p.y * 4.0));
  r = sobre(r, camada(u_cor[3], smoothstep(0.45, 0.75, fibra) * 0.05));
  r = sobre(r, camada(u_cor[4], borda * 0.45));
  float feixe = raios(uv, vec2(0.15, 1.5), 3.0, t * 0.03);
  float luz = pow(feixe, 2.0) * smoothstep(0.0, 0.9, uv.y) * (1.0 - 0.6 * luto());
  r = sobre(r, camada(mix(u_cor[1], u_cor[5], 0.5), luz * 0.1));
  float grao = poeira(p, t * 0.5, 11.0, 0.9) * (0.3 + luz * 3.0);
  r = sobre(r, camada(u_cor[3], grao * 0.25));
  return discreto(r, mesa(r, uv, p), 0.82);
}
`,
}

export default ceu
