import type { Ceu } from '@/immersion/types'

/* ---------- MANHA DE PRIMAVERA: SOL BAIXO E NUVENS LEVES ---------- */

const ceu: Ceu = {
  cores: ['bg4', 'blood2', 'ok', 'warn', 'gold', 'bg'],
  escala: 0.5,
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float asp = u_res.x / u_res.y;
  float t = u_t * (0.6 + 0.5 * agito());
  vec2 sol = vec2(-asp * 0.36, 0.44);
  vec2 q = p - sol;
  float d = length(q);
  float forca = 1.0 - 0.6 * luto();
  vec4 res = camada(mix(u_cor[1], u_cor[0], 0.35), smoothstep(-0.2, 0.6, p.y) * 0.3);
  res = sobre(res, camada(mix(u_cor[3], vec3(1.0), 0.45), exp(-d * 2.1) * mix(0.36, 0.62, u_claro) * forca));
  float ang = atan(q.y, q.x);
  float r1 = fbm3(vec2(ang * 7.0 + t * 0.03, 2.0));
  float r2 = fbm3(vec2(ang * 17.0 - t * 0.05, 9.0));
  float feixe = smoothstep(0.38, 0.78, r1 * 0.65 + r2 * 0.45) * exp(-d * 1.05) * smoothstep(0.04, 0.4, d);
  res = sobre(res, camada(mix(u_cor[3], vec3(1.0), 0.5), feixe * mix(0.2, 0.6, u_claro) * forca));
  vec2 v = p * vec2(1.05, 2.5) - vec2(t * 0.028, 0.0);
  float n = fbm(v + 0.5 * fbm3(p * 2.2 + t * 0.02));
  float massa = smoothstep(0.46, 0.84, n) * smoothstep(-0.25, 0.25, p.y);
  float n2 = fbm(v + normalize(q) * 0.09 + 0.5 * fbm3(p * 2.2 + t * 0.02));
  float lado = clamp((n - n2) * 3.4 + 0.45, 0.0, 1.0);
  vec3 algodao = mix(mix(u_cor[1], u_cor[0], 0.55), mix(vec3(1.0), u_cor[3], 0.16), lado);
  res = sobre(res, camada(algodao, massa * 0.62));
  float campo = smoothstep(-0.18, -0.55, p.y);
  float vento = fbm3(p * vec2(3.0, 9.0) + vec2(-t * 0.16, 0.0));
  res = sobre(res, camada(mix(u_cor[2], u_cor[3], vento * 0.4), campo * (0.16 + vento * 0.2)));
  res = sobre(res, camada(mix(u_cor[1], u_cor[4], 0.4), combate() * 0.2));
  return res;
}
`,
}

export default ceu
