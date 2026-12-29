import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'gold2', 'fg2', 'bg'],
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.7 + 0.3 * ag);
  float sol = 1.0 - 0.7 * luto() - 0.3 * u_clima.z;
  vec2 balanco = vec2(sin(t * 0.31) * 0.04 + sin(t * 0.73) * 0.015, cos(t * 0.27) * 0.02);
  float copa = fbm(p * 2.6 + balanco + vec2(0.0, t * 0.01));
  float frestas = smoothstep(0.58, 0.8, copa) * smoothstep(0.1, 0.9, uv.y + uv.x * 0.3);
  vec3 dourado = mix(u_cor[2], u_cor[3], 0.55);
  vec4 r = camada(dourado, frestas * 0.22 * sol);
  float feixe = raios(uv, vec2(-0.25, 1.4), 4.0, t * 0.05);
  float luz = pow(feixe, 2.4) * smoothstep(-0.2, 0.8, uv.y) * sol;
  r = sobre(camada(u_cor[3], luz * 0.36), r);
  vec2 q = vec2(p.x * 1.1 + t * 0.03, uv.y * 3.0);
  float bruma = fbm(q + vec2(fbm3(q * 1.5 - t * 0.02), 0.0));
  float baixo = smoothstep(0.45, 0.0, uv.y);
  r = sobre(r, camada(mix(u_cor[4], u_cor[1], 0.35), smoothstep(0.35, 0.8, bruma) * baixo * 0.32));
  float verde = fbm3(p * 1.2 - t * 0.01);
  r = sobre(camada(u_cor[0], smoothstep(0.4, 0.8, verde) * 0.3), r);
  r = sobre(r, camada(u_cor[5], (1.0 - vinheta(uv, 0.4)) * 0.5));
  return r;
}
`,
}

export default ceu
