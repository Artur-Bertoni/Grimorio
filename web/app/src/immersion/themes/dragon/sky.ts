import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'warn', 'gold2', 'fg', 'bg'],
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.55 + 0.45 * ag);
  float alt = 0.26 + 0.1 * (ag - 1.0) - 0.12 * luto();
  vec2 q = vec2(p.x * 2.4, uv.y * 2.6 - t * 0.9);
  float w = fbm3(q * 1.2 + vec2(0.0, -t * 0.3));
  float n = fbm(q + vec2(w * 1.7, w - t * 0.5));
  float corpo = n * 1.25 - uv.y / max(alt, 0.05);
  float chama = smoothstep(0.0, 0.75, corpo);
  float calor = smoothstep(0.15, 1.0, corpo);
  vec3 c = mix(u_cor[0], u_cor[1], smoothstep(0.0, 0.35, calor));
  c = mix(c, u_cor[2], smoothstep(0.3, 0.7, calor));
  c = mix(c, u_cor[3], smoothstep(0.65, 1.0, calor));
  c = mix(c, u_cor[4], smoothstep(0.92, 1.0, calor) * 0.35);
  vec4 r = camada(c, chama * 0.85);
  float pulso = 0.85 + 0.15 * fbm3(vec2(t * 1.4, 3.0));
  float brasa = exp(-uv.y * 5.0) * (0.55 + 0.25 * ag) * pulso;
  r = sobre(camada(u_cor[1], brasa * 0.55), r);
  float f = fbm(vec2(p.x * 1.3 + t * 0.04, uv.y * 1.8 - t * 0.18));
  float fumo = smoothstep(0.5, 0.85, f) * smoothstep(alt * 0.6, alt * 2.2, uv.y) * (1.0 - uv.y);
  r = sobre(r, camada(mix(u_cor[5], u_cor[0], 0.35), fumo * 0.45));
  float halo = exp(-pow(length((uv - vec2(0.5, -0.25)) * vec2(0.8, 1.6)), 2.0) * 2.2);
  r = sobre(camada(u_cor[2], halo * 0.18 * pulso), r);
  return r;
}
`,
}

export default ceu
