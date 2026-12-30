import type { Ceu } from '@/immersion/types'

/* ---------- CHAPAS DE ACO NA LUZ DA FORJA ---------- */

const ceu: Ceu = {
  cores: ['blood', 'blood2', 'gold2', 'line2', 'bg', 'bg4'],
  escala: 0.75,
  frag: `
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t;
  vec2 lado = vec2(0.62, 0.36);
  float fila = floor(p.y / lado.y);
  vec2 q = vec2(p.x / lado.x + 0.5 * mod(fila, 2.0), p.y / lado.y);
  vec2 id = floor(q);
  vec2 f = fract(q);
  vec2 d = min(f, 1.0 - f) * lado;
  float beira = min(d.x, d.y);
  float junta = smoothstep(0.004, 0.0015, beira);
  float cima = smoothstep(0.011, 0.004, (1.0 - f.y) * lado.y) * (1.0 - junta);
  float baixo = smoothstep(0.014, 0.004, f.y * lado.y) * (1.0 - junta);
  float tom = hash(id + 3.0);
  float giro = step(0.62, hash(id + 9.0));
  vec2 e = mix(vec2(p.x * 2.2, p.y * 330.0), vec2(p.x * 330.0, p.y * 2.2), giro);
  float escova = ruido(e + id * 7.0) * 0.6 + ruido(e * vec2(1.0, 2.3)) * 0.4;
  float brilho = f.x * lado.x + f.y * lado.y * 0.8 + tom * 0.9 - 0.55 + sin(t * 0.13 + tom * 6.0) * 0.24;
  float lustro = exp(-brilho * brilho * 26.0);
  vec2 ru = vec2(floor(p.x / 0.0775) + 0.5, 0.0) * 0.0775;
  vec2 rb = vec2(p.x - ru.x, (f.y > 0.5 ? (1.0 - f.y) : f.y) * lado.y - 0.022);
  float rr = length(rb) / 0.0085;
  float cabeca = smoothstep(1.0, 0.75, rr);
  float luzr = cabeca * smoothstep(0.9, -0.5, dot(rb / 0.0085, normalize(vec2(0.6, f.y > 0.5 ? 0.8 : -0.8))));
  float sombrar = smoothstep(1.7, 0.9, rr) * (1.0 - cabeca);
  float mancha = fbm(p * 2.2 + 4.0);
  vec3 aco = mix(u_cor[5], u_cor[3], 0.18 + tom * 0.3 + escova * 0.34 + lustro * 0.5);
  float vi = 1.0 - vinheta(uv, 0.5);
  vec4 r = camada(aco, (0.34 + 0.12 * tom + lustro * 0.16) * (0.75 + 0.5 * escova) * (1.0 - vi * 0.55));
  r = sobre(r, camada(u_cor[4], smoothstep(0.5, 0.9, mancha) * 0.34));
  r = sobre(r, camada(u_cor[2], cima * 0.16 + luzr * 0.2));
  r = sobre(r, camada(u_cor[4], junta * 0.85 + baixo * 0.3 + sombrar * 0.5));
  float asp = u_res.x / u_res.y * 0.5;
  float treme = 0.86 + 0.14 * fbm3(vec2(t * 1.7, 3.0)) + 0.05 * sin(t * 7.0);
  float g1 = exp(-pow(length((p - vec2(-asp, -0.56)) * vec2(0.9, 1.25)) * 1.55, 2.0));
  float g2 = exp(-pow(length((p - vec2(asp, -0.56)) * vec2(0.9, 1.25)) * 1.55, 2.0));
  float fogo = (g1 + g2) * treme * (0.75 + 0.45 * ag + 0.4 * combate()) * (1.0 - 0.6 * luto());
  float reflexo = fogo * (0.55 + 0.65 * escova + 0.5 * lustro + luzr * 1.6 + cima);
  r = sobre(r, camada(mix(u_cor[0], u_cor[1], clamp(fogo, 0.0, 1.0)), clamp(reflexo * 0.42, 0.0, 0.8)));
  vec2 s = vec2(p.x * 1.6, p.y * 1.5 - t * 0.05);
  float fumo = fbm(s + vec2(fbm3(s * 1.4 + t * 0.04), 0.0) * 1.2);
  r = sobre(r, camada(u_cor[4], smoothstep(0.42, 0.85, fumo) * smoothstep(-0.1, 1.0, uv.y) * 0.6));
  r = sobre(r, camada(u_cor[4], vi * 0.4));
  return r;
}
`,
}

export default ceu
