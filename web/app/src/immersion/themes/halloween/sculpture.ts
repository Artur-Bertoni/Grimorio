import type { Escultura } from '@/immersion/kit/sculpt'

/* ---------- A ABOBORA ---------- */

export const ABOBORA: Escultura = {
  cores: ['gold', 'gold2', 'warn', 'ok', 'blood'],
  frag: `
vec3 vira(vec3 p) {
  p.y += 0.12;
  p.xz = gira(0.34 * sin(u_t * 0.8) - 0.1) * p.xz;
  return p * 0.98;
}
float casca(vec3 p) {
  float a = atan(p.x, p.z);
  float vinco = pow(1.0 - abs(sin(a * 5.0 + 0.2 * sin(a * 3.0))), 2.6);
  float r = length(p.xz);
  float f = 1.0 - 0.1 * vinco * smoothstep(0.05, 0.4, r) + 0.02 * sin(a * 3.0 + 1.0);
  return (length(vec2(r - 0.37 * f, p.y * 1.06)) - 0.6 * f) * 0.8;
}
float tri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c;
  vec2 v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
float rosto(vec2 p) {
  p += (vec2(grao(vec3(p * 7.0, 1.0)), grao(vec3(p * 7.0, 5.0))) - 0.5) * 0.03;
  vec2 q = vec2(abs(p.x), p.y);
  float d = tri(q, vec2(0.13, 0.1), vec2(0.52, 0.22), vec2(0.27, 0.42));
  d = min(d, tri(q, vec2(0.0, 0.1), vec2(0.085, -0.04), vec2(-0.085, -0.04)));
  float boca = max(length(p - vec2(0.0, 0.16)) - 0.62, -(length(p - vec2(0.0, 0.42)) - 0.66));
  boca = max(boca, p.y + 0.1);
  float dente = min(caixa(vec3(q - vec2(0.2, -0.2), 0.0), vec3(0.055, 0.075, 1.0), 0.01), caixa(vec3(p - vec2(0.02, -0.47), 0.0), vec3(0.06, 0.07, 1.0), 0.01));
  dente = min(dente, caixa(vec3(q - vec2(0.33, -0.34), 0.0), vec3(0.045, 0.06, 1.0), 0.01));
  return min(d, max(boca, -dente));
}
float cabo(vec3 p) {
  vec3 q = p - vec3(0.0, 0.5, 0.0);
  q.x += q.y * q.y * 0.75;
  float a = atan(q.x, q.z);
  float r = 0.085 + 0.09 * smoothstep(0.16, -0.06, q.y) + 0.014 * cos(a * 6.0 + q.y * 5.0) + 0.02 * smoothstep(0.3, 0.42, q.y);
  return max(length(q.xz) - r, abs(q.y - 0.16) - 0.25) * 0.7;
}
float oca(vec3 p) {
  float fora = casca(p);
  float d = max(fora, -(fora + 0.13));
  if (p.z > 0.0) d = max(d, -rosto(p.xy) * 0.8);
  return d;
}
float mapa(vec3 p) {
  p = vira(p);
  return min(oca(p), cabo(p));
}
float acesa() { return passo(0.34, 0.42) * (0.86 + 0.1 * sin(u_t * 13.0) * sin(u_t * 4.1) + 0.06 * sin(u_t * 23.0)); }
void materia(vec3 p, inout vec3 n) {
  p = vira(p);
  if (cabo(p) < 0.004) {
    float g = grao(vec3(p.x * 30.0, p.y * 6.0, p.z * 30.0));
    m_cor = lin(mix(vec3(0.27, 0.3, 0.11), vec3(0.5, 0.44, 0.22), g));
    m_aspero = 0.85;
    return;
  }
  float fora = casca(p);
  float g = graos(p * 4.0);
  if (fora < -0.012) {
    float fundura = smoothstep(0.0, 0.13, -fora);
    m_cor = lin(mix(vec3(0.95, 0.66, 0.24), u_cor[0], 0.3)) * (0.7 + 0.4 * g);
    m_aspero = 0.75;
    vec3 vela = p - vec3(0.0, -0.12, 0.0);
    float luz = 1.0 / (1.0 + 2.6 * dot(vela, vela));
    m_luz = lin(mix(u_cor[1], vec3(1.0, 0.5, 0.08), 0.72)) * luz * mix(2.4, 4.6, fundura) * acesa();
    return;
  }
  float a = atan(p.x, p.z);
  float vinco = pow(1.0 - abs(sin(a * 5.0 + 0.2 * sin(a * 3.0))), 3.0);
  m_cor = lin(mix(u_cor[0], u_cor[2], 0.35 + 0.6 * g) * vec3(1.0, 0.88, 0.7));
  m_cor *= mix(1.0, 0.45, vinco);
  m_cor = mix(m_cor, lin(vec3(0.4, 0.36, 0.12)), smoothstep(0.3, 0.55, p.y) * (1.0 - smoothstep(0.1, 0.4, length(p.xz))) * 0.6);
  m_cor *= (0.86 + 0.2 * grao(p * 42.0)) * 0.72;
  m_aspero = 0.34 + 0.2 * g;
  m_passa = 0.35;
  float beira = p.z > 0.0 ? smoothstep(0.16, 0.0, rosto(p.xy)) : 0.0;
  m_luz = lin(mix(u_cor[2], vec3(1.0, 0.34, 0.03), 0.6)) * (0.035 + beira * beira * 0.5) * acesa();
}
vec3 aura(vec3 ro, vec3 rd, float t) {
  float d = perto(ro, rd, vec3(0.0, -0.2, 0.3), 99.0);
  return mix(u_cor[0], u_cor[1], 0.25) * exp(-d * 1.7) * 0.75 * acesa();
}
`,
}

/* ---------- A LUA CHEIA ---------- */

export const LUA: Escultura = {
  cores: ['gold', 'gold2', 'warn', 'blood'],
  frag: `
float relevo(vec3 p) {
  float m = graos(p * 2.1 + 2.0);
  float c = 0.0;
  for (int i = 0; i < 14; i++) {
    float f = float(i);
    vec3 o = normalize(vec3(sin(f * 2.4 + 0.7) * 0.9, cos(f * 1.7) * 0.8, 0.6 + 0.4 * sin(f * 3.1)));
    float r = 0.05 + 0.17 * pow(hash(vec2(f, 3.0)), 2.0);
    float d = length(p - o) / r;
    c += (smoothstep(1.5, 1.0, d) * smoothstep(0.7, 1.0, d) * 0.32 - smoothstep(1.05, 0.55, d) * 0.42) * r * 3.0;
  }
  return m * 0.55 + c * 0.35 + graos(p * 9.0) * 0.14;
}
float mapa(vec3 p) { return length(p) - 0.94; }
void materia(vec3 p, inout vec3 n) {
  vec3 q = normalize(p);
  vec2 e = vec2(0.012, 0.0);
  float h = relevo(q);
  vec3 g = vec3(relevo(q + e.xyy), relevo(q + e.yxy), relevo(q + e.yyx)) - h;
  n = normalize(n - (g - dot(g, n) * n) / e.x * 0.2);
  float mar = smoothstep(0.36, 0.62, graos(q * 1.5 + 5.0));
  m_cor = lin(mix(mix(u_cor[2], u_cor[3], 0.5), mix(u_cor[0], vec3(1.0, 0.86, 0.6), 0.5), 0.12 + 0.88 * mar)) * (0.34 + 1.15 * h);
  m_aspero = 0.95;
  m_luz = m_cor * 0.3;
}
vec3 aura(vec3 ro, vec3 rd, float t) {
  float d = max(perto(ro, rd, vec3(0.0), 99.0) - 0.9, 0.0);
  return t > 8.0 ? mix(u_cor[0], u_cor[2], 0.4) * exp(-d * 5.0) * 0.6 : vec3(0.0);
}
`,
}
