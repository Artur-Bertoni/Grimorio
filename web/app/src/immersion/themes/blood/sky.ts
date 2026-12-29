import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'blood2', 'bg', 'fg3', 'bg2'],
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t;
  float b = batida(t, 1.25 / max(ag, 0.4)) * (1.0 - 0.7 * luto());
  float borda = 1.0 - vinheta(uv, 0.45);
  vec2 q = p * 1.5;
  vec2 deriva = vec2(fbm3(q + t * 0.03), fbm3(q.yx - t * 0.025));
  float n = fbm(q * 1.2 + deriva * 1.8 + vec2(0.0, t * 0.015));
  float tinta = smoothstep(0.42, 0.78, n);
  vec3 c = mix(u_cor[0], u_cor[1], smoothstep(0.55, 0.9, n));
  c = mix(c, u_cor[2], smoothstep(0.85, 1.0, n) * 0.35 * b);
  float a = tinta * borda * (0.45 + 0.25 * b);
  vec4 r = camada(c, a);
  float topo = smoothstep(0.55, 1.0, uv.y) * smoothstep(0.35, 0.8, fbm3(vec2(p.x * 3.0, t * 0.05)));
  r = sobre(r, camada(u_cor[0], topo * 0.35));
  float pulso = exp(-pow(length(p) * 1.1, 2.0)) * b;
  r = sobre(camada(u_cor[1], pulso * 0.08), r);
  r = sobre(r, camada(u_cor[3], borda * borda * 0.55));
  return r;
}
`,
}

export default ceu
