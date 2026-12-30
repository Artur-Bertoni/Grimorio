import type { Ceu } from '@/immersion/types'

/* ---------- MAR ALTO, LUA BAIXA E NEVOEIRO ---------- */

const ceu: Ceu = {
  cores: ['bg3', 'line2', 'blood-dim', 'gold', 'gold2', 'bg'],
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float asp = u_res.x / u_res.y;
  float t = u_t * (0.55 + 0.45 * agito());
  float hz = -0.17 + sin(t * 0.21) * 0.004;
  vec2 lua = vec2(0.29 * asp, 0.2);
  float d = length(p - lua);
  float veu = fbm(vec2(p.x * 1.5 + t * 0.018, p.y * 3.4 - t * 0.006));
  float cheia = 1.0 - 0.55 * smoothstep(0.42, 0.72, veu);
  vec4 res = camada(u_cor[4], exp(-d * 4.6) * 0.2 * cheia);
  float manchas = 0.72 + 0.4 * fbm3((p - lua) * 26.0);
  res = sobre(res, camada(mix(u_cor[4], vec3(1.0), 0.45), smoothstep(0.052, 0.048, d) * 0.62 * manchas * cheia));
  res = sobre(res, camada(mix(u_cor[1], u_cor[2], combate()), smoothstep(0.4, 0.86, veu) * 0.3 * smoothstep(hz, hz + 0.25, p.y)));
  res = sobre(res, camada(vec3(0.9), pontos(p, 24.0, 0.965, t) * 0.4 * smoothstep(hz + 0.12, hz + 0.4, p.y) * (1.0 - veu)));
  float fundo = clamp((hz - p.y) / (0.5 + hz), 0.0, 1.0);
  float mar = smoothstep(hz + 0.002, hz - 0.002, p.y);
  float perto = 0.05 + fundo;
  float bravo = 1.0 + combate() * 0.9;
  vec2 q = vec2(p.x * 2.6 / perto, 2.1 / perto + t * 0.16);
  q.x += sin(q.y * 0.7 + t * 0.2) * 0.4 * bravo;
  float onda = fbm(q * vec2(0.55, 1.5));
  float crista = smoothstep(0.55, 0.82, onda);
  vec3 agua = mix(u_cor[5], u_cor[1], 0.25 + crista * 0.75);
  res = sobre(res, camada(agua, mar * (0.34 + 0.3 * crista * bravo)));
  float trilha = exp(-abs(p.x - lua.x + sin(q.y * 1.7) * 0.02) * mix(20.0, 4.2, fundo));
  float faisca = smoothstep(0.58, 0.8, ruido(q * vec2(1.6, 4.4) + t * 0.12));
  res = sobre(res, camada(u_cor[4], mar * trilha * faisca * 0.6 * cheia * (1.0 - 0.7 * luto())));
  float nevoeiro = fbm(vec2(p.x * 1.2 - t * 0.03, p.y * 4.5)) * exp(-abs(p.y - hz) * 8.0);
  res = sobre(res, camada(mix(u_cor[1], vec3(0.75), 0.12), nevoeiro * 0.34));
  return res;
}
`,
}

export default ceu
