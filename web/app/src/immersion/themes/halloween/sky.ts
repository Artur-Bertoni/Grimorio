import type { Ceu } from '@/immersion/types'

/* ---------- LUA DE OUTUBRO, NUVENS RASGADAS E BRUMA ROXA ---------- */

const ceu: Ceu = {
  cores: ['bg4', 'blood', 'blood2', 'gold', 'gold2', 'bg'],
  escala: 0.5,
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float asp = u_res.x / u_res.y;
  float t = u_t * (0.6 + 0.5 * agito());
  vec2 lua = vec2(asp * 0.27, mix(0.27, 0.09, smoothstep(0.5, 1.2, asp)));
  float d = length(p - lua);
  float raio = 0.15 * min(1.0, 0.3 + asp * 0.6);
  vec4 res = camada(mix(u_cor[1], u_cor[0], 0.4), smoothstep(0.7, -0.5, p.y) * 0.3);
  float halo = exp(-max(d - raio, 0.0) * 4.6);
  res = sobre(res, camada(mix(u_cor[3], u_cor[1], 0.35), halo * 0.34 * (1.0 - 0.5 * luto())));
  vec2 m = (p - lua) / raio;
  float disco = smoothstep(1.03, 0.98, length(m));
  float mar = fbm(m * 1.7 + 4.0);
  float cratera = smoothstep(0.42, 0.68, mar) * 0.55 + 0.22 * fbm3(m * 6.0);
  float esfera = sqrt(max(1.0 - dot(m, m), 0.0));
  float esfumado = 0.5 + 0.5 * esfera;
  vec3 tom = mix(u_cor[4], u_cor[3], 0.4 + 0.5 * cratera);
  tom = mix(tom, u_cor[2], combate() * 0.35);
  res = sobre(res, camada(tom * (1.0 - cratera * 0.42), disco * esfumado * 0.8));
  vec2 v = p * vec2(1.3, 3.4) + vec2(t * 0.045, 0.0);
  float n = fbm(v + fbm3(p * 2.0 - vec2(t * 0.02, 0.0)) * 0.9);
  float nuvem = smoothstep(0.42, 0.82, n) * smoothstep(-0.42, 0.05, p.y);
  float borda = smoothstep(0.42, 0.56, n) * (1.0 - smoothstep(0.56, 0.8, n));
  res = sobre(res, camada(mix(u_cor[5], u_cor[1], 0.2), nuvem * 0.72));
  res = sobre(res, camada(u_cor[4], borda * exp(-max(d - raio * 0.6, 0.0) * 5.5) * 0.42 * smoothstep(-0.42, 0.05, p.y)));
  float bruma = fbm(p * vec2(1.1, 2.3) + vec2(-t * 0.05, t * 0.015));
  float baixo = smoothstep(0.02, -0.5, p.y);
  res = sobre(res, camada(mix(u_cor[1], u_cor[2], 0.45), smoothstep(0.34, 0.85, bruma) * baixo * 0.44));
  float dentro = fbm3(p * vec2(2.4, 5.0) + vec2(t * 0.09, 8.0));
  res = sobre(res, camada(u_cor[3], smoothstep(0.55, 0.9, dentro) * smoothstep(-0.2, -0.52, p.y) * 0.16));
  res = sobre(res, camada(u_cor[5], (1.0 - vinheta(uv, 0.32)) * 0.45));
  return res;
}
`,
}

export default ceu
