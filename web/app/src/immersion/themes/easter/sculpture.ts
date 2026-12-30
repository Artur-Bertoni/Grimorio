import type { Escultura } from '@/immersion/kit/sculpt'

/* ---------- O OVO DE PORCELANA ---------- */

export const OVO: Escultura = {
  cores: ['blood2', 'gold', 'ok', 'warn', 'blood'],
  frag: `
vec3 vira(vec3 p) {
  float bate = passo(0.1, 0.13) * (1.0 - passo(0.38, 0.42));
  p.y += 0.06 - 0.5 * (1.0 - mola(0.0, 0.12));
  vec3 o = vec3(0.0, -0.95, 0.0);
  p -= o;
  p.xy = gira(0.13 * bate * sin(u_t * 17.0)) * p.xy;
  p += o;
  p.xz = gira(0.4 + u_t * 0.22) * p.xz;
  return p * 1.02;
}
vec3 naCima(vec3 p) {
  float k = mola(0.43, 0.78);
  p.y -= k * 0.36;
  p -= vec3(0.5, 0.05, 0.0);
  p.xy = gira(0.42 * k) * p.xy;
  return p + vec3(0.5, 0.05, 0.0);
}
float ovo(vec3 p) {
  p.xz *= 1.0 + 0.2 * p.y + 0.06 * p.y * p.y;
  return elipse(p, vec3(0.74, 0.98, 0.74)) * 0.9;
}
float racha(vec3 p) {
  float a = atan(p.x, p.z);
  float z = abs(fract(a * 1.9098593) - 0.5) * 2.0;
  float y = abs(fract(a * 0.9549297 + 0.3) - 0.5) * 2.0;
  return p.y - 0.05 - (z - 0.5) * 0.2 - (y - 0.5) * 0.06;
}
float mapa(vec3 p) {
  p = vira(p);
  float solto = passo(0.42, 0.45);
  float folga = solto > 0.0 ? 0.004 : -0.02;
  float e = ovo(p);
  float baixo = max(max(e, -(e + 0.05)), (racha(p) + folga) * 0.6);
  vec3 q = naCima(p);
  float f = ovo(q);
  float cima = max(max(f, -(f + 0.05)), (folga - racha(q)) * 0.6);
  return min(baixo, cima) * 0.9;
}
void materia(vec3 p, inout vec3 n) {
  p = vira(p);
  vec3 q = naCima(p);
  float solto = passo(0.42, 0.46);
  bool cima = ovo(q) < 0.01 && racha(q) > -0.03 && (abs(ovo(q)) < abs(ovo(p)) || racha(p) > 0.03);
  vec3 s = cima ? q : p;
  float e = ovo(s);
  if (e < -0.006) {
    m_cor = lin(vec3(1.0, 0.95, 0.88));
    m_aspero = 0.7;
    m_luz = lin(mix(u_cor[3], vec3(1.0, 0.8, 0.36), 0.75)) * (e < -0.03 ? 1.7 : 0.35) * solto;
    return;
  }
  float a = atan(s.x, s.z);
  float zig = abs(fract(a * 2.5464791) - 0.5) * 2.0;
  vec3 base = mix(vec3(1.0, 0.96, 0.93), mix(u_cor[0], vec3(1.0), 0.72), smoothstep(-0.8, 0.8, s.y));
  vec3 c = base;
  float borda = 0.007;
  float y = s.y + (graos(s * 4.0) - 0.5) * 0.012;
  #define FAIXA(c0, ce, me) c = mix(c, c0, smoothstep(borda, -borda, abs(y - (ce)) - (me)))
  FAIXA(u_cor[2], -0.3, 0.125);
  FAIXA(vec3(1.0, 0.95, 0.88), -0.165, 0.012);
  FAIXA(vec3(1.0, 0.95, 0.88), -0.435, 0.012);
  float g = a * 1.5915494;
  vec2 f = vec2((fract(g) - 0.5) / 1.5915494 * 0.72, y + 0.3);
  float ang = atan(f.y, f.x);
  float petala = length(f) - 0.062 * (0.72 + 0.4 * abs(cos(ang * 2.5)));
  c = mix(c, vec3(1.0, 0.9, 0.93), smoothstep(borda, -borda, petala));
  c = mix(c, mix(u_cor[3], vec3(1.0, 0.75, 0.2), 0.6), smoothstep(borda, -borda, length(f) - 0.022));
  FAIXA(u_cor[0], 0.3 + (zig - 0.5) * 0.12, 0.028);
  FAIXA(u_cor[1], 0.39 + (zig - 0.5) * 0.12, 0.012);
  FAIXA(u_cor[1], -0.62 + (zig - 0.5) * 0.09, 0.02);
  vec2 b = vec2((fract(a * 1.9098593) - 0.5) / 1.9098593 * 0.5, y - 0.62);
  c = mix(c, u_cor[1], smoothstep(borda, -borda, length(b) - 0.032));
  vec2 b2 = vec2((fract(a * 2.2281692 + 0.5) - 0.5) / 2.2281692 * 0.72, y - 0.14);
  c = mix(c, u_cor[0], smoothstep(borda, -borda, length(b2) - 0.02));
  float fenda = smoothstep(0.012, 0.003, abs(racha(s))) * smoothstep(-3.2, 3.2, a - 3.2 + 12.0 * passo(0.12, 0.42)) * (1.0 - solto);
  m_cor = lin(c) * (1.0 - 0.85 * fenda);
  m_luz = vec3(0.0);
  m_aspero = 0.12;
  m_passa = 0.4;
}
vec3 aura(vec3 ro, vec3 rd, float t) {
  float k = passo(0.43, 0.54);
  vec3 a = vira(ro);
  vec3 dir = normalize(vira(ro + rd) - a);
  vec3 cor = mix(u_cor[3], vec3(1.0, 0.82, 0.42), 0.8);
  vec3 s = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    vec3 c = vec3(-0.06 * float(i), 0.08 + float(i) * 0.15, 0.0);
    float tt = dot(c - a, dir);
    if (tt > t * 1.02 + 0.3) continue;
    float d = length(c - a - dir * tt);
    s += cor * exp(-d * 4.6) * (0.4 - float(i) * 0.06);
  }
  return s * k;
}
`,
}

/* ---------- O COELHO, POSE A POSE DO SALTO ---------- */

export const COELHO: Escultura = {
  cores: ['bg', 'blood2', 'fg'],
  frag: `
float f_() { return clamp((u_k - 0.1) / 0.9, 0.0, 1.0); }
float ar_() { return sin(3.14159 * f_()); }
float es_() { return cos(3.14159 * f_()) * smoothstep(0.0, 0.3, ar_()); }
vec3 vira(vec3 p) {
  p.xz = gira(0.3) * p.xz;
  p.xy = gira(-0.24 * es_()) * p.xy;
  return p;
}
float orelha(vec3 p) {
  vec3 q = vec3(p.xy, abs(p.z)) - vec3(0.47, 0.29, 0.075);
  q.xy = gira(0.3 + 0.75 * ar_()) * q.xy;
  q.yz = gira(0.17) * q.yz;
  q.xz = gira(-0.85) * q.xz;
  q.y -= 0.3;
  q.x += q.y * q.y * 0.25;
  float d = elipse(q, vec3(0.045, 0.34, 0.1 * (1.0 + 0.5 * q.y)));
  return cava(d, elipse(q - vec3(0.055, 0.0, 0.03), vec3(0.05, 0.27, 0.06)), 0.03);
}
float patas(vec3 p) {
  float a = ar_(), e = es_();
  vec3 q = vec3(p.x, p.y, abs(p.z));
  vec3 quadril = vec3(-0.34, -0.3, 0.16);
  vec3 joelho = vec3(-0.12 - 0.26 * max(e, 0.0), -0.42 + 0.03 * a, 0.235);
  vec3 calcanhar = vec3(-0.44 - 0.4 * max(e, 0.0) + 0.34 * max(-e, 0.0), -0.6 + 0.12 * a - 0.02 * e, 0.2);
  vec3 ponta = calcanhar + vec3(0.3 - 0.16 * max(e, 0.0), -0.03 - 0.17 * max(e, 0.0) * a + 0.06 * max(-e, 0.0), 0.02);
  float d = elipse(q - mix(quadril, joelho, 0.42) - vec3(0.0, 0.02, 0.02), vec3(0.27 + 0.05 * max(e, 0.0), 0.24, 0.14));
  d = funde(d, capsula(q, joelho, calcanhar, 0.085, 0.052), 0.09);
  d = funde(d, capsula(q, calcanhar, ponta, 0.055, 0.062), 0.05);
  vec3 ombro = vec3(0.3, -0.3, 0.12);
  vec3 cotovelo = vec3(0.27 - 0.16 * e, -0.45, 0.13);
  vec3 mao = vec3(0.34 - 0.34 * e, -0.62 + 0.14 * a - 0.04 * abs(e), 0.12);
  d = min(d, funde(capsula(q, ombro, cotovelo, 0.11, 0.062), capsula(q, cotovelo, mao, 0.06, 0.05), 0.06));
  return min(d, elipse(q - mao - vec3(0.045, -0.012, 0.0), vec3(0.085, 0.045, 0.052)));
}
float cabeca(vec3 p) {
  vec3 q = p - vec3(0.58, 0.14, 0.0);
  q.xy = gira(0.28) * q.xy;
  vec3 s = vec3(q.x, q.y, abs(q.z));
  float d = elipse(q, vec3(0.215, 0.18, 0.155));
  d = funde(d, elipse(q - vec3(0.15, -0.045, 0.0), vec3(0.125, 0.095, 0.092)), 0.1);
  d = funde(d, elipse(s - vec3(0.05, -0.075, 0.075), vec3(0.11, 0.085, 0.075)), 0.06);
  return cava(d, length(s - vec3(0.085, 0.045, 0.158)) - 0.036, 0.03);
}
vec3 noOlho(vec3 p) {
  vec3 q = p - vec3(0.58, 0.14, 0.0);
  q.xy = gira(0.28) * q.xy;
  return vec3(q.x, q.y, abs(q.z)) - vec3(0.08, 0.045, 0.118);
}
float focinho(vec3 p) {
  vec3 q = p - vec3(0.58, 0.14, 0.0);
  q.xy = gira(0.28) * q.xy;
  return elipse(q - vec3(0.272, -0.012, 0.0), vec3(0.022, 0.02, 0.03));
}
float corpo(vec3 p) {
  float a = ar_();
  float d = elipse(p - vec3(-0.27 - 0.03 * a, -0.19, 0.0), vec3(0.39 + 0.05 * a, 0.36 - 0.05 * a, 0.29));
  d = funde(d, elipse(p - vec3(0.17, -0.17, 0.0), vec3(0.33 + 0.05 * a, 0.255, 0.215)), 0.2);
  d = funde(d, capsula(p, vec3(0.3, -0.08, 0.0), vec3(0.5, 0.06, 0.0), 0.17, 0.12), 0.12);
  d = funde(d, cabeca(p), 0.05);
  d = funde(d, length(p - vec3(-0.68 - 0.05 * a, -0.17, 0.0)) - 0.112, 0.03);
  return funde(d, patas(p), 0.05);
}
float mapa(vec3 p) {
  p = vira(p);
  float d = corpo(p);
  d = min(d, orelha(p));
  d = min(d, length(noOlho(p)) - 0.041);
  return min(d, focinho(p)) * 0.8;
}
void materia(vec3 p, inout vec3 n) {
  p = vira(p);
  if (length(noOlho(p)) < 0.046) {
    m_cor = vec3(0.012, 0.008, 0.007);
    m_aspero = 0.04;
    return;
  }
  if (focinho(p) < 0.006) {
    m_cor = lin(mix(u_cor[1], vec3(1.0, 0.72, 0.72), 0.5));
    m_aspero = 0.4;
    return;
  }
  float g = graos(vec3(p.x * 9.0, p.y * 30.0, p.z * 30.0));
  float costas = smoothstep(-0.35, 0.2, p.y - 0.12 * p.x);
  vec3 creme = vec3(0.97, 0.93, 0.87);
  vec3 mel = vec3(0.79, 0.62, 0.45);
  vec3 cor = mix(creme, mel, costas * (0.72 + 0.16 * g));
  float peito = smoothstep(0.34, 0.12, length((p - vec3(0.5, -0.12, 0.0)) * vec3(0.9, 0.8, 0.7)));
  cor = mix(cor, creme, peito * 0.9);
  cor = mix(cor, creme, smoothstep(0.16, 0.09, length(p - vec3(-0.68, -0.19, 0.0))));
  cor = mix(cor, creme, smoothstep(0.12, 0.05, length(noOlho(p))) * 0.55);
  cor = mix(cor, creme, smoothstep(0.16, 0.06, length(p - vec3(0.8, 0.02, 0.0))) * 0.75);
  if (p.y > 0.31) {
    vec3 q = vec3(p.xy, abs(p.z)) - vec3(0.47, 0.29, 0.075);
    q.xy = gira(0.3 + 0.75 * ar_()) * q.xy;
    q.yz = gira(0.17) * q.yz;
    q.xz = gira(-0.85) * q.xz;
    float dentro = smoothstep(-0.01, 0.02, q.x + (q.y - 0.3) * (q.y - 0.3) * 0.25) * smoothstep(0.085, 0.05, abs(q.z)) * smoothstep(0.02, 0.14, q.y);
    cor = mix(mix(creme, mel, 0.75), mix(vec3(1.0, 0.74, 0.72), u_cor[1], 0.2), dentro);
  }
  m_cor = lin(cor) * (0.84 + 0.26 * g);
  vec3 pelo = p * vec3(34.0, 70.0, 70.0);
  n = normalize(n + (vec3(grao(pelo), grao(pelo + 9.0), grao(pelo + 17.0)) - 0.5) * 0.42);
  m_aspero = 0.95;
  m_passa = 0.6;
}
vec3 aura(vec3 ro, vec3 rd, float t) { return vec3(0.0); }
`,
}
