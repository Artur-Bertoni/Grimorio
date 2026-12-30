import type { Escultura } from '@/immersion/kit/sculpt'

/* ---------- A CAVEIRA, COM E SEM COROA ---------- */

const cranio = (coroa: boolean) => `
const float ESC = ${coroa ? '1.28' : '1.1'};
vec3 vira(vec3 p) {
  p *= ESC;
  p.y -= ${coroa ? '-0.2' : '0.08'};
  p.xz = gira(0.3 * sin(u_t * 0.9) - 0.12) * p.xz;
  p.yz = gira(-0.06 + 0.05 * sin(u_t * 1.3)) * p.yz;
  return p;
}
float dentes(vec3 p, float y, float n, float alto) {
  vec2 c = p.xz - vec2(0.0, 0.26);
  float a = atan(c.x, c.y);
  float passo_ = 0.21;
  float id = clamp(floor(a / passo_ + 0.5), -n, n);
  float g = id * passo_;
  vec2 e = gira(-g) * c;
  vec3 q = vec3(e.x, p.y - y, e.y - 0.34);
  return caixa(q, vec3(0.032, alto, 0.026), 0.024);
}
float queixo(vec3 p) {
  float bate = passo(0.4, 0.44) * (1.0 - passo(0.44, 0.5)) + passo(0.5, 0.54) * (1.0 - passo(0.54, 0.6)) + passo(0.6, 0.64) * (1.0 - passo(0.64, 0.72));
  p.yz = gira(-0.24 * bate + 0.02) * (p.yz - vec2(-0.2, -0.05)) + vec2(-0.2, -0.05);
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = elipse(p - vec3(0.0, -0.98, 0.5), vec3(0.2, 0.115, 0.13));
  d = funde(d, capsula(q, vec3(0.12, -0.98, 0.52), vec3(0.43, -0.82, 0.08), 0.085, 0.075), 0.1);
  d = funde(d, capsula(q, vec3(0.43, -0.8, 0.08), vec3(0.49, -0.16, -0.02), 0.08, 0.05), 0.08);
  d = funde(d, elipse(p - vec3(0.0, -0.87, 0.5), vec3(0.24, 0.07, 0.09)), 0.06);
  return min(d, dentes(p, -0.8, 3.0, 0.065));
}
float cabeca(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = elipse(p - vec3(0.0, 0.3, -0.1), vec3(0.67, 0.64, 0.8));
  d = funde(d, elipse(p - vec3(0.0, 0.34, 0.3), vec3(0.52, 0.42, 0.42)), 0.2);
  d = funde(d, elipse(p - vec3(0.0, -0.28, 0.3), vec3(0.36, 0.4, 0.36)), 0.2);
  d = funde(d, capsula(q, vec3(0.36, -0.16, 0.5), vec3(0.6, -0.08, 0.0), 0.085, 0.05), 0.09);
  d = cava(d, elipse(q - vec3(0.72, 0.12, 0.28), vec3(0.17, 0.28, 0.24)), 0.16);
  d = funde(d, capsula(q, vec3(0.09, 0.15, 0.66), vec3(0.44, 0.18, 0.5), 0.06, 0.045), 0.1);
  d = funde(d, elipse(p - vec3(0.0, -0.54, 0.4), vec3(0.27, 0.15, 0.25)), 0.1);
  vec3 o = q - vec3(0.255, -0.01, 0.72);
  o.xy = gira(0.22) * o.xy;
  d = cava(d, elipse(o, vec3(0.175, 0.15, 0.36)), 0.045);
  vec3 z = q - vec3(0.045, -0.31, 0.72);
  z.xy = gira(-0.26) * z.xy;
  d = cava(d, elipse(z, vec3(0.055, 0.125, 0.24)), 0.03);
  d = cava(d, elipse(q - vec3(0.42, -0.42, 0.42), vec3(0.14, 0.2, 0.16)), 0.12);
  return min(d, dentes(p, -0.69, 3.0, 0.075));
}
${
  coroa
    ? `float coroa(vec3 p) {
  float cai = 1.0 - passo(0.2, 0.42);
  p.y -= 0.62 + cai * 1.6 - 0.05 * (mola(0.42, 0.7) - 1.0);
  p.yz = gira(0.1) * p.yz;
  float a = atan(p.x, p.z);
  float R = 0.6 + p.y * 0.13;
  float dente = 1.0 - abs(fract(a * 1.2732395 + 0.5) - 0.5) * 2.0;
  float topo = 0.17 + 0.33 * pow(dente, 1.7);
  float d = abs(length(p.xz) - R) - 0.022;
  d = max(d, max(p.y - topo, -p.y - 0.1)) * 0.6;
  float g = (floor(a * 1.2732395 + 0.5)) / 1.2732395;
  vec3 b = vec3(sin(g) * 0.665, 0.54, cos(g) * 0.665);
  d = min(d, length(p - b) - 0.055);
  d = min(d, length(vec2(length(p.xz) - 0.592, p.y + 0.075)) - 0.034);
  d = min(d, length(vec2(length(p.xz) - 0.622, p.y - 0.115)) - 0.022);
  float g2 = (floor(a * 1.2732395) + 0.5) / 1.2732395;
  return min(d, elipse(p - vec3(sin(g2) * 0.625, 0.02, cos(g2) * 0.625), vec3(0.06, 0.055, 0.045)));
}`
    : 'float coroa(vec3 p) { return 9.0; }'
}
float mapa(vec3 p) {
  p = vira(p);
  return min(min(cabeca(p), queixo(p)), coroa(p)) / ESC;
}
void materia(vec3 p, inout vec3 n) {
  p = vira(p);
  if (coroa(p) < 0.004) {
    m_cor = lin(mix(u_cor[1], vec3(1.0, 0.72, 0.28), 0.6));
    m_metal = 1.0;
    m_aspero = 0.26 + 0.2 * grao(p * 9.0);
    float a = atan(p.x, p.z);
    float g2 = (floor(a * 1.2732395) + 0.5) / 1.2732395;
    if (length(vec2(sin(a - g2) * 0.64, p.y - 0.64 - 0.0)) < 0.052 && u_k > 0.41) {
      m_metal = 0.0; m_aspero = 0.05; m_cor = lin(u_cor[3]) * 1.3; m_luz = lin(u_cor[3]) * 0.35;
    }
    return;
  }
  float g = graos(p * 5.0);
  float fino = grao(p * 34.0);
  vec3 osso = mix(vec3(0.93, 0.87, 0.72), u_cor[0], 0.35);
  vec3 velho = vec3(0.44, 0.31, 0.17);
  m_cor = lin(mix(velho, osso, smoothstep(0.24, 0.62, g)));
  float racha = abs(graos(p * 2.6 + 11.0) - 0.5);
  float rachado = smoothstep(0.018, 0.004, racha) * smoothstep(0.0, 0.35, p.y);
  m_cor *= 1.0 - 0.8 * rachado;
  m_cor *= 0.84 + 0.24 * fino;
  if (p.y < -0.58 && p.z > 0.4) m_cor = mix(m_cor, lin(vec3(0.86, 0.79, 0.6)), 0.5);
  m_cor *= 0.8;
  m_aspero = 0.72 + 0.16 * g;
  m_passa = 0.25;
  float acende = passo(0.36, 0.46);
  vec3 olho = vec3(abs(p.x) - 0.25, p.y + 0.01, p.z - 0.48);
  float cova = smoothstep(0.66, 0.5, p.z) * smoothstep(0.24, 0.15, length(olho.xy));
  float nariz = smoothstep(0.62, 0.5, p.z) * smoothstep(0.17, 0.1, length(vec2(p.x, p.y + 0.31)));
  m_cor *= 1.0 - 0.93 * max(cova, nariz);
  m_luz = lin(mix(u_cor[3], vec3(1.0, 0.3, 0.05), 0.7)) * (exp(-length(olho) * 9.0) * 1.5 + cova * 0.25) * acende;
}
vec3 aura(vec3 ro, vec3 rd, float t) {
  float acende = passo(0.36, 0.46) * (0.86 + 0.14 * sin(u_t * 17.0) * sin(u_t * 5.0));
  vec3 a = vira(ro), b = vira(ro + rd);
  vec3 dir = normalize(b - a);
  float s = 0.0;
  for (int i = 0; i < 2; i++) {
    vec3 c = vec3(i == 0 ? 0.25 : -0.25, -0.01, 0.5);
    float d = perto(a, dir, c, t * ESC);
    s += exp(-d * d * 620.0) * 1.2 + exp(-d * 13.0) * 0.42;
  }
  return mix(u_cor[3], vec3(1.0, 0.36, 0.08), 0.72) * s * acende;
}
`

export const CAVEIRA: Escultura = { cores: ['gold2', 'warn', 'blood2', 'blood'], frag: cranio(false) }
export const REI: Escultura = { cores: ['gold2', 'warn', 'blood2', 'blood'], frag: cranio(true) }
