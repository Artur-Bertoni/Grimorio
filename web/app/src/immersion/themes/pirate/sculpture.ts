import type { Escultura } from '@/immersion/kit/sculpt'

/* ---------- O LEME ---------- */

export const LEME: Escultura = {
  cores: ['gold', 'gold2', 'warn', 'blood'],
  frag: `
vec3 vira(vec3 p) {
  p.xz = gira(0.36 - 0.1 * sin(u_t * 0.7)) * p.xz;
  p.yz = gira(-0.12) * p.yz;
  float v = 1.0 - pow(1.0 - clamp(u_k / 0.5, 0.0, 1.0), 3.0);
  p.xy = gira(-5.4978 * v + 0.05 * sin(u_t * 1.1)) * p.xy;
  return p * 1.1;
}
vec3 raio(vec3 p) {
  float a = atan(p.x, p.y);
  float s = 0.7853982;
  a = mod(a + s * 0.5, s) - s * 0.5;
  float r = length(p.xy);
  return vec3(sin(a) * r, cos(a) * r, p.z);
}
float aro(vec3 p) { return caixa(vec3(length(p.xy) - 0.67, p.z, 0.0), vec3(0.085, 0.058, 1.0), 0.025); }
float metal_(vec3 p, vec3 q) {
  float r = length(p.xy);
  float d = caixa(vec3(r - 0.67, abs(p.z) - 0.058, 0.0), vec3(0.03, 0.012, 1.0), 0.008);
  d = min(d, length(vec2(r - 0.215, abs(p.z) - 0.1)) - 0.022);
  d = min(d, elipse(p - vec3(0.0, 0.0, 0.12), vec3(0.1, 0.1, 0.07)));
  return min(d, elipse(q - vec3(0.0, 0.67, 0.072), vec3(0.03, 0.03, 0.02)));
}
float madeira(vec3 p, vec3 q) {
  float r = length(p.xy);
  float d = aro(p);
  d = min(d, max(r - 0.215, abs(p.z) - 0.1));
  float y = q.y;
  float g = 0.034 + 0.018 * smoothstep(0.2, 0.3, y) * smoothstep(0.42, 0.34, y) + 0.012 * sin(clamp((y - 0.3) / 0.3, 0.0, 1.0) * 9.42);
  float cabo = 0.03 + 0.03 * sin(clamp((y - 0.76) / 0.34, 0.0, 1.0) * 2.75) + 0.014 * smoothstep(0.025, 0.0, abs(y - 0.79));
  g = y > 0.74 ? cabo : g;
  float haste = max(length(q.xz) - g, max(y - 1.1, 0.18 - y));
  return min(d, haste * 0.75);
}
float mapa(vec3 p) {
  p = vira(p);
  vec3 q = raio(p);
  return min(madeira(p, q), metal_(p, q)) * 0.9;
}
void materia(vec3 p, inout vec3 n) {
  p = vira(p);
  vec3 q = raio(p);
  if (metal_(p, q) < madeira(p, q)) {
    m_cor = lin(mix(u_cor[0], vec3(1.0, 0.74, 0.34), 0.5));
    m_metal = 1.0;
    m_aspero = 0.24 + 0.25 * graos(p * 7.0);
    return;
  }
  bool noAro = aro(p) < 0.006;
  vec3 v = noAro ? vec3(atan(p.x, p.y) * 1.2, length(p.xy) * 13.0, p.z * 13.0) : vec3(q.x * 22.0, q.y * 1.6, q.z * 22.0);
  float veio = graos(v * 1.4 + 3.0);
  float fio = 0.5 + 0.5 * sin(veio * 34.0);
  m_cor = lin(mix(vec3(0.2, 0.1, 0.05), vec3(0.58, 0.33, 0.15), veio * 0.75 + fio * 0.2));
  if (noAro) {
    float a = atan(p.x, p.y) / 0.7853982 + 0.5;
    m_cor *= 1.0 - 0.7 * smoothstep(0.015, 0.004, abs(fract(a) - 0.5) * 0.52);
  }
  m_aspero = 0.34 + 0.2 * fio;
}
vec3 aura(vec3 ro, vec3 rd, float t) {
  float d = perto(ro, rd, vec3(0.0), 99.0);
  return u_cor[1] * exp(-d * 2.2) * 0.35 * passo(0.44, 0.52) * step(8.0, t);
}
`,
}
