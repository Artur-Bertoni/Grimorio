import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['blood-dim', 'blood', 'warn', 'gold2', 'fg', 'bg'],
  escala: 0.65,
  frag: `
float rocha(vec2 p) {
  vec2 q = p * vec2(4.0, 3.2);
  float f = 1.0 - abs(ruido(q + fbm3(q * 0.8) * 1.6) * 2.0 - 1.0);
  return f * 0.6 + fbm3(q * 3.1) * 0.4;
}
vec4 caverna(vec4 r, vec2 uv, vec2 p, float pulso) {
  float asp = u_res.x / u_res.y;
  float lado = abs(p.x) / (asp * 0.5);
  float nx = p.x * 5.5 + 3.0;
  float ponta = 0.0;
  for (int k = 0; k < 2; k++) {
    float x = nx * (1.0 + float(k) * 0.7) + float(k) * 0.37;
    float id = floor(x);
    float u = abs(fract(x) - 0.5) * 2.0;
    float comp = (0.02 + 0.08 * hash(vec2(id, 3.0 + float(k)))) * (1.0 - 0.45 * float(k)) * (0.45 + 0.75 * lado);
    ponta = max(ponta, comp * pow(1.0 - u, 1.7));
  }
  float n = fbm3(p * 3.2 + sign(p.x) * 4.0);
  float teto = uv.y - 0.985 + ponta + 0.03 * n;
  float parede = (lado - 1.03 + 0.08 * n + 0.05 * smoothstep(0.35, 1.0, uv.y)) * asp * 0.5;
  float dentro = max(teto, parede);
  if (dentro < -0.02) return r;
  float m = smoothstep(-0.002, 0.003, dentro);
  float e = 0.007;
  float h = rocha(p);
  vec2 g = vec2(rocha(p + vec2(e, 0.0)) - h, rocha(p + vec2(0.0, e)) - h) / e;
  float brasa = exp(-uv.y * 1.5) * (0.75 + 0.35 * pulso);
  float luz = clamp(0.42 + dot(g, vec2(-sign(p.x) * 0.03, -0.075)) * -1.0 + smoothstep(0.03, 0.0, dentro) * 0.35, 0.0, 1.3);
  vec3 c = mix(u_cor[5], u_cor[0], 0.12 + 0.5 * luz);
  c = mix(c, u_cor[1], clamp(luz * luz * brasa * 0.34, 0.0, 0.4));
  c = mix(c, u_cor[2], clamp(smoothstep(0.75, 1.25, luz) * brasa * 0.2, 0.0, 0.3));
  g_firme = m * 0.6;
  return sobre(r, camada(c, m * 0.94));
}
vec4 tesouro(vec4 r, vec2 uv, vec2 p, float t, float pulso) {
  float asp = u_res.x / u_res.y;
  float y = uv.y;
  if (y > 0.34) return r;
  float ox = -asp * 0.235;
  float osso = 0.0;
  float claro = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float alt = 0.2 - abs(fi - 2.0) * 0.024;
    float u = y / alt;
    float x = p.x - ox - fi * 0.045 - 0.05 * sin(u * 2.5) + 0.03 * u * u;
    float larg = 0.0085 * (1.0 - 0.72 * u) + 0.0012;
    float s = smoothstep(0.0014, -0.0014, abs(x) - larg) * step(u, 1.0);
    osso = max(osso, s);
    claro = max(claro, s * smoothstep(-larg, larg, x));
  }
  vec3 co = mix(u_cor[0] * 0.5, mix(u_cor[4], u_cor[2], 0.5), 0.1 + 0.42 * claro * (0.7 + 0.3 * pulso));
  r = sobre(r, camada(co, osso * 0.96));
  float a = (abs(p.x) - asp * 0.49) / 0.24;
  float monte = 0.1 * exp(-a * a) - 0.004 + 0.008 * ruido(vec2(p.x * 26.0, 2.0));
  float m = smoothstep(0.002, -0.002, y - monte);
  if (m > 0.0) {
    float brilho = 0.0;
    float sombra = 1.0;
    for (int k = 0; k < 2; k++) {
      vec2 q = vec2(p.x + y * 0.3 * float(k), y * 2.0) * (48.0 + float(k) * 19.0);
      vec2 id = floor(q);
      vec2 o = hash2(id + float(k) * 9.0);
      vec2 d = fract(q) - 0.5 - (o - 0.5) * 0.35;
      float disco = length(d);
      float aro = smoothstep(0.48, 0.44, disco);
      brilho = max(brilho, aro * (0.25 + 0.55 * smoothstep(0.3, -0.35, d.x * 0.6 - d.y) + 0.35 * smoothstep(0.05, 0.0, abs(disco - 0.4))));
      brilho += aro * pow(max(0.0, sin(t * (0.5 + o.x) + o.y * 40.0)), 22.0) * 0.8;
      sombra *= 1.0 - 0.3 * smoothstep(0.4, 0.55, disco);
    }
    vec3 ouro = mix(mix(u_cor[5], u_cor[0], 0.6), u_cor[2], clamp(brilho * 0.5 * sombra, 0.0, 1.0));
    ouro = mix(ouro, u_cor[3], clamp(brilho - 0.75, 0.0, 1.0));
    ouro *= 0.62 + 0.38 * smoothstep(0.05, 0.0, monte - y);
    r = sobre(r, camada(ouro, m * 0.97));
  }
  g_firme = max(g_firme, max(m, osso) * 0.8);
  return r;
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t * (0.55 + 0.45 * ag);
  float alt = 0.21 + 0.08 * (ag - 1.0) - 0.12 * luto();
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
  vec4 r = camada(c, chama * 0.72);
  float pulso = 0.85 + 0.15 * fbm3(vec2(t * 1.4, 3.0));
  float brasa = exp(-uv.y * 5.0) * (0.55 + 0.25 * ag) * pulso;
  r = sobre(camada(u_cor[1], brasa * 0.55), r);
  float f = fbm(vec2(p.x * 1.3 + t * 0.04, uv.y * 1.8 - t * 0.18));
  float fumo = smoothstep(0.5, 0.85, f) * smoothstep(alt * 0.6, alt * 2.2, uv.y) * (1.0 - uv.y);
  r = sobre(r, camada(mix(u_cor[5], u_cor[0], 0.35), fumo * 0.45));
  float halo = exp(-pow(length((uv - vec2(0.5, -0.25)) * vec2(0.8, 1.6)), 2.0) * 2.2);
  r = sobre(camada(u_cor[2], halo * 0.18 * pulso), r);
  return discreto(r, tesouro(caverna(r, uv, p, pulso), uv, p, u_t, pulso), 0.62);
}
`,
}

export default ceu
