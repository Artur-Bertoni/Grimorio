/* ---------- CIDADE ACESA ---------- */

export const PREDIOS = `
vec4 predios(vec2 p, float larg, float alt, float semente, float acesas, float t, vec3 corpo, vec3 luzA, vec3 luzB) {
  float x = p.x / larg + semente;
  float id = floor(x);
  float fx = fract(x);
  float s1 = hash(vec2(id, semente + 1.0));
  float s2 = hash(vec2(id, semente + 2.0));
  float h = alt * (0.38 + 0.62 * s1);
  float meia = p.y > h * 0.74 && s2 > 0.45 ? 0.3 : 0.47;
  float d = (abs(fx - 0.5) - meia) * larg;
  float nitido = 1.2 / u_res.y;
  float dentro = smoothstep(nitido, -nitido, d) * smoothstep(nitido, -nitido, p.y - h) * step(0.0, p.y);
  float antena = step(0.62, s2) * smoothstep(nitido * 1.4, 0.0, abs(fx - 0.5) * larg) * step(h, p.y) * step(p.y, h * (1.12 + 0.16 * s1));
  vec2 j = vec2((fx - 0.5) * larg * 105.0, p.y * 88.0);
  vec2 ij = floor(j);
  vec2 fj = fract(j);
  float sorteada = hash(ij * 1.7 + id * 13.0 + semente);
  float troca = step(0.5, fract(sorteada * 37.0 + t * 0.015 * (0.4 + sorteada)));
  float janela = smoothstep(0.12, 0.26, fj.x) * smoothstep(0.92, 0.78, fj.x) * smoothstep(0.2, 0.34, fj.y) * smoothstep(0.86, 0.72, fj.y);
  janela *= step(1.0 - acesas, hash(ij + id * 7.0)) * mix(0.45, 1.0, troca) * step(p.y, h - 0.008);
  vec3 c = corpo * (0.95 + 0.1 * smoothstep(0.1, 0.9, fx)) * (0.8 + 0.4 * p.y / alt);
  c = mix(c, mix(luzA, luzB, step(0.72, sorteada)), janela * (0.55 + 0.45 * sorteada));
  return camada(c, max(dentro, antena * 0.7));
}
`

/* ---------- MATA DE PINHEIROS ---------- */

export const PINHEIROS = `
float pinheiros(vec2 p, float dens, float alt, float semente) {
  float r = 0.0;
  for (int k = 0; k < 2; k++) {
    float x = p.x * dens + float(k) * 0.5 + semente;
    float id = floor(x) + float(k) * 57.0;
    float h = alt * (0.5 + 0.6 * hash(vec2(id, semente)));
    float u = p.y / h;
    float fx = abs(fract(x) - 0.5 + (hash(vec2(id, 2.0)) - 0.5) * 0.35) / dens;
    float saia = fract(u * 8.0 + hash(vec2(id, 5.0)));
    float larg = h * 0.21 * (1.0 - u) * (0.5 + 0.5 * (1.0 - saia)) + (ruido(vec2(id * 9.0 + fx * 260.0, u * 46.0)) - 0.5) * h * 0.05;
    r = max(r, smoothstep(0.0016, -0.0016, fx - larg) * step(u, 1.0));
  }
  return r;
}
`
