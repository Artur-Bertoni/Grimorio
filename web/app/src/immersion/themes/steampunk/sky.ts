import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['gold', 'gold2', 'warn', 'blood-dim', 'bg', 'fg3'],
  escala: 0.75,
  frag: `
float engrenagem(vec2 p, float raio, float dentes, float ang) {
  float d = length(p);
  float a = atan(p.y, p.x) + ang;
  float dente = smoothstep(-0.25, 0.25, cos(a * dentes)) * raio * 0.13;
  float corpo = d - (raio + dente);
  float cubo = raio * 0.16 - d;
  float setor = 6.2831 / 6.0;
  float arco = abs(mod(a, setor) - setor * 0.5) * d;
  float vao = max(max(d - raio * 0.74, raio * 0.34 - d), raio * 0.11 - arco);
  return max(max(corpo, cubo), -vao);
}
vec4 metal(float sd, vec2 p, vec3 base, vec3 luz) {
  float dentro = smoothstep(0.002, -0.002, sd);
  vec2 g = vec2(dFdx(sd), dFdy(sd));
  vec2 n = normalize(g + 1e-6);
  float bisel = smoothstep(-0.018, 0.0, sd);
  float ilumina = dot(n, normalize(vec2(-0.6, 0.8)));
  float escovado = ruido(vec2(length(p) * 140.0, 0.5)) * 0.25;
  vec3 c = base * (0.55 + escovado) + luz * max(0.0, ilumina) * bisel * 0.6 - base * max(0.0, -ilumina) * bisel * 0.4;
  return camada(c, dentro);
}
float jato(vec2 uv, float y0, float lado, float t, float periodo, float fase) {
  float asp = u_res.x / u_res.y;
  float f = fract(t / periodo + fase);
  float alcance = 0.12 + 1.1 * smoothstep(0.0, 0.35, f);
  float forca = smoothstep(0.0, 0.03, f) * smoothstep(0.75, 0.3, f);
  float ao = (lado > 0.0 ? uv.x : 1.0 - uv.x) * asp;
  float abre = 0.012 + 0.2 * ao;
  float sobe = ao * ao * 0.18;
  float giro = (fbm3(vec2(ao * 5.0 - t * 2.4, uv.y * 7.0 + fase * 9.0)) - 0.5) * 0.35 * ao;
  float d = (uv.y - y0 - sobe - giro) / abre;
  float nucleo = exp(-d * d);
  float rolo = fbm(vec2(ao * 6.0 - t * 3.0, d * 1.2 + fase * 5.0));
  return nucleo * smoothstep(0.18, 0.85, rolo + 0.3 * nucleo) * smoothstep(alcance, alcance - 0.35, ao) * forca;
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.4 + 0.6 * ag) * (1.0 - 0.8 * luto());
  float aspecto = u_res.x / u_res.y;
  vec2 c1 = vec2(aspecto * 0.5 - 0.12, 0.38);
  vec2 c2 = c1 + vec2(-0.255, -0.12);
  vec2 c3 = vec2(-aspecto * 0.5 + 0.08, -0.42);
  float g1 = engrenagem(p - c1, 0.2, 16.0, t * 0.12);
  float g2 = engrenagem(p - c2, 0.09, 8.0, -t * 0.12 * 2.0 + 0.2);
  float g3 = engrenagem(p - c3, 0.26, 20.0, -t * 0.08);
  vec3 latao = mix(u_cor[0], u_cor[2], 0.25);
  vec4 r = metal(g3, p - c3, latao, u_cor[1]);
  r = sobre(r, metal(g1, p - c1, latao, u_cor[1]));
  r = sobre(r, metal(g2, p - c2, mix(latao, u_cor[3], 0.3), u_cor[1]));
  r *= 0.32;
  float lamp = exp(-pow(length((uv - vec2(0.12, 0.95)) * vec2(1.0, 1.3)), 2.0) * 3.0);
  float tremula = 0.85 + 0.15 * fbm3(vec2(t * 2.0, 2.0));
  r = sobre(camada(u_cor[2], lamp * 0.3 * tremula), r);
  vec2 q = vec2(p.x * 1.5 + sin(t * 0.2) * 0.1, uv.y * 2.0 - u_t * 0.12);
  float w = fbm3(q * 1.4);
  float vapor = fbm(q + vec2(w * 1.5, -w));
  float coluna = smoothstep(0.5, 0.85, vapor) * smoothstep(0.75, 0.0, uv.y);
  r = sobre(r, camada(mix(u_cor[5], u_cor[1], 0.15), coluna * 0.42));
  vec2 nq = vec2(p.x * 1.1 - u_t * 0.025, p.y * 1.8);
  float nv = fbm(nq + vec2(fbm3(nq * 1.7 + u_t * 0.02), 0.0) * 1.4);
  float banco = smoothstep(0.5, 0.88, nv) * smoothstep(0.25, 0.95, uv.y);
  r = sobre(r, camada(mix(u_cor[5], u_cor[1], 0.25), banco * 0.22));
  float jatos = jato(uv, 0.3, 1.0, u_t, 11.0, 0.0) + jato(uv, 0.66, -1.0, u_t, 13.0, 0.45) * 0.85;
  r = sobre(r, camada(mix(u_cor[5], u_cor[1], 0.3), jatos * 0.42 * (0.7 + 0.3 * ag) * (1.0 - 0.7 * luto())));
  r = sobre(r, camada(u_cor[4], (1.0 - vinheta(uv, 0.4)) * 0.5));
  return r;
}
`,
}

export default ceu
