import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood', 'blood2', 'gold', 'gold2', 'bg', 'line2'],
  frag: `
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
  float linhas = 0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159);
  r *= 0.92 + 0.08 * linhas;
  float falha = step(0.997, hash(vec2(floor(uv.y * 60.0), floor(t * 8.0)))) * 0.5 * (0.4 + ag);
  r = sobre(r, camada(u_cor[3], falha * 0.25));
  r = sobre(r, camada(u_cor[4], (1.0 - vinheta(uv, 0.4)) * 0.45));
  return r;
}
`,
}

export default ceu
