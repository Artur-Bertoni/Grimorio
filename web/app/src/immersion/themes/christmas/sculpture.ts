import type { Escultura } from '@/immersion/kit/sculpt'

/* ---------- O PINHEIRO COM NEVE E LUZES ---------- */

export const PINHEIRO: Escultura = {
  cores: ['ok', 'gold2', 'blood2', 'gold', 'fg'],
  frag: `
float volta() { return u_k > 0.9995 ? 0.62 : u_t * 0.35; }
vec3 vira(vec3 p) {
  p.y += 0.02;
  p.xz = gira(volta()) * p.xz;
  return p * 1.04;
}
float copa(vec3 p) {
  float cresce = mix(0.2, 1.0, passo(0.02, 0.3));
  p /= cresce;
  p.y += (1.0 - cresce) * 0.9;
  float y = clamp((p.y + 0.78) / 1.5, 0.0, 1.0);
  float andar = y * 6.0;
  float id = floor(andar);
  float f = fract(andar);
  float a = atan(p.x, p.z);
  float ramo = 0.5 + 0.5 * cos(a * (13.0 - id) + id * 2.1);
  float R = mix(0.72, 0.03, y) * (1.08 - 0.42 * f) + 0.02;
  R *= 0.84 + 0.16 * ramo;
  float d = length(p.xz) - R;
  d += (grao(vec3(a * 26.0, p.y * 30.0 + length(p.xz) * 14.0, id)) - 0.5) * 0.07;
  d += (grao(p * 13.0) - 0.5) * 0.08;
  d = max(d, max(p.y - 0.75, -p.y - 0.8 + 0.07 * ramo));
  return d * 0.42 * cresce;
}
vec4 bola(vec3 p) {
  float cresce = passo(0.2, 0.36);
  float id = clamp(floor((p.y + 0.74) / 0.235 + 0.5), 0.0, 5.0);
  float y = -0.74 + id * 0.235;
  float n = 9.0 - id * 1.3;
  n = floor(n);
  float passoA = 6.2831853 / n;
  float a = atan(p.x, p.z) - id * 1.1;
  float cel = floor(a / passoA + 0.5);
  float c = cel * passoA + id * 1.1;
  float R = mix(0.755, 0.12, clamp((y + 0.78) / 1.5, 0.0, 1.0));
  vec3 centro = vec3(sin(c) * R, y, cos(c) * R);
  return vec4(length(p - centro) - (0.062 - id * 0.004) * max(cresce, 0.01), mod(cel + id * 2.0 + 20.0, 4.0), centro.xz);
}
float tronco(vec3 p) { return max(length(p.xz) - 0.085, abs(p.y + 0.85) - 0.13); }
float estrela(vec3 p) {
  float k = passo(0.34, 0.5);
  p.y -= 0.86 + (1.0 - k) * 0.7;
  p.xz = gira(-volta() + (1.0 - k) * 5.0 + (u_k > 0.9995 ? 0.12 : 0.35 * sin(u_t))) * p.xz;
  float a = atan(p.x, p.y);
  float s = 1.2566371;
  a = abs(mod(a + s * 0.5, s) - s * 0.5);
  vec2 q = length(p.xy) * vec2(cos(a), sin(a));
  vec2 b = vec2(0.24, 0.0), c = vec2(0.079, 0.0573);
  vec2 e = normalize(vec2(c.y - b.y, b.x - c.x));
  float lado = dot(q - b, e);
  float prof = abs(p.z) - 0.085 * clamp(-lado / 0.075, 0.0, 1.0);
  return max(lado, prof) * 0.55;
}
float mapa(vec3 p) {
  p = vira(p);
  return min(min(min(copa(p), bola(p).x * 0.8), tronco(p)), estrela(p));
}
void materia(vec3 p, inout vec3 n) {
  p = vira(p);
  if (estrela(p) < 0.005) {
    m_cor = lin(mix(u_cor[3], vec3(1.0, 0.78, 0.34), 0.5));
    m_metal = 1.0;
    m_aspero = 0.2;
    m_luz = lin(u_cor[1]) * 1.5 * passo(0.46, 0.52);
    return;
  }
  vec4 b = bola(p);
  if (b.x < 0.004) {
    vec3 tinta = b.y < 0.5 ? mix(u_cor[2], vec3(0.85, 0.04, 0.08), 0.6) : (b.y < 1.5 ? vec3(1.0, 0.72, 0.24) : (b.y < 2.5 ? vec3(0.78, 0.84, 0.92) : mix(u_cor[2], vec3(0.7, 0.02, 0.06), 0.75)));
    m_cor = lin(tinta);
    m_metal = 0.72;
    m_aspero = 0.12;
    m_luz = lin(tinta) * 0.1;
    return;
  }
  if (tronco(p) < 0.004 && p.y < -0.74) {
    m_cor = lin(vec3(0.34, 0.22, 0.14)) * (0.6 + 0.8 * grao(vec3(p.x * 40.0, p.y * 8.0, p.z * 40.0)));
    m_aspero = 0.9;
    return;
  }
  float r = length(p.xz);
  float y = clamp((p.y + 0.78) / 1.5, 0.0, 1.0);
  float R = mix(0.72, 0.03, y) + 0.03;
  float fora = smoothstep(0.45, 1.0, r / R);
  float g = grao(p * 24.0);
  m_cor = lin(mix(u_cor[0] * 0.28, mix(u_cor[0], vec3(0.12, 0.44, 0.24), 0.65), fora * (0.5 + 0.6 * g)));
  float fio = fract(y * 3.4 + atan(p.x, p.z) / 6.2831853);
  float festao = smoothstep(0.1, 0.03, abs(fio - 0.5)) * smoothstep(0.62, 0.9, fora);
  m_cor = mix(m_cor, lin(vec3(1.0, 0.74, 0.28)), festao * (0.55 + 0.45 * step(0.45, g)));
  m_metal = festao * 0.6;
  float neve = smoothstep(0.52, 0.95, n.y + (graos(p * 6.0) - 0.5) * 1.1) * smoothstep(0.3, 0.8, fora);
  m_cor = mix(m_cor, vec3(0.82, 0.88, 0.95), neve * 0.95);
  m_aspero = mix(0.85, 0.5, neve);
  m_passa = neve * 0.5;
}
vec3 aura(vec3 ro, vec3 rd, float t) {
  vec3 a = vira(ro);
  vec3 dir = normalize(vira(ro + rd) - a);
  vec3 s = vec3(0.0);
  for (int i = 0; i < 26; i++) {
    float f = float(i);
    float y = f / 26.0;
    float g = f * 2.03;
    float R = mix(0.74, 0.08, y) * 0.98;
    vec3 c = vec3(sin(g) * R, -0.72 + y * 1.42, cos(g) * R);
    float d = perto(a, dir, c, t * 1.04);
    float liga = smoothstep(0.32 + y * 0.14, 0.35 + y * 0.14, u_k) * (0.62 + 0.38 * sin(u_t * 3.0 + f * 2.4));
    vec3 cor = i % 3 == 0 ? u_cor[2] : (i % 3 == 1 ? mix(u_cor[1], vec3(1.0, 0.75, 0.3), 0.4) : mix(vec3(0.45, 0.7, 1.0), u_cor[4], 0.3));
    s += (cor * (exp(-d * d * 900.0) * 0.9 + exp(-d * 17.0) * 0.55) + vec3(exp(-d * d * 3200.0) * 0.9)) * liga;
  }
  float d = perto(a, dir, vec3(0.0, 0.86, 0.0), 99.0);
  s += u_cor[1] * (exp(-d * 5.0) * 0.8 + exp(-d * 1.9) * 0.3) * passo(0.46, 0.54);
  return s;
}
`,
}

/* ---------- O PRESENTE QUE SE ABRE ---------- */

export const PRESENTE: Escultura = {
  cores: ['blood', 'blood2', 'gold', 'gold2', 'fg'],
  frag: `
vec3 vira(vec3 p) {
  float bate = passo(0.12, 0.16) * (1.0 - passo(0.37, 0.4));
  p.y += 0.28 - 0.8 * (1.0 - mola(0.0, 0.12)) ;
  p.yz = gira(-0.1) * p.yz;
  p.xz = gira(0.62 + 0.1 * sin(u_t * 0.8)) * p.xz;
  p.xy = gira(0.045 * bate * sin(u_t * 38.0)) * p.xy;
  return p * 1.04;
}
vec3 naTampa(vec3 p) {
  float k = mola(0.4, 0.74);
  p -= vec3(-0.3, 0.38, -0.34) * 1.0;
  p.y -= k * 0.42;
  p.x += k * 0.12;
  p.xy = gira(-0.62 * k) * p.xy;
  p.yz = gira(-0.38 * k) * p.yz;
  return p + vec3(-0.3, 0.0, -0.34);
}
float corpo(vec3 p) {
  float fora = caixa(p - vec3(0.0, -0.1, 0.0), vec3(0.6, 0.48, 0.6), 0.03);
  float dentro = caixa(p - vec3(0.0, 0.1, 0.0), vec3(0.565, 0.62, 0.565), 0.02);
  return max(fora, -dentro);
}
float fitas(vec3 p, float r) { return min(abs(p.x), abs(p.z)) - r; }
float tampa(vec3 p) {
  float fora = caixa(p - vec3(0.0, 0.02, 0.0), vec3(0.65, 0.12, 0.65), 0.03);
  return max(fora, -caixa(p - vec3(0.0, -0.08, 0.0), vec3(0.61, 0.14, 0.61), 0.02));
}
float laco(vec3 p) {
  p.y -= 0.14;
  float d = elipse(p - vec3(0.0, 0.06, 0.0), vec3(0.1, 0.085, 0.1));
  for (int i = 0; i < 2; i++) {
    vec3 q = p;
    q.xz = gira(0.785 + float(i) * 1.5708) * q.xz;
    q.x = abs(q.x);
    q -= vec3(0.23, 0.13, 0.0);
    q.xy = gira(0.5) * q.xy;
    float aba = abs(length(q.xy * vec2(1.0, 1.55)) - 0.19) - 0.013;
    float larg = 0.05 + 0.055 * smoothstep(-0.2, 0.16, q.x);
    d = min(d, max(aba * 0.65, abs(q.z) - larg));
  }
  return d;
}
float mapa(vec3 p) {
  p = vira(p);
  float d = corpo(p);
  d = min(d, max(max(caixa(p - vec3(0.0, -0.1, 0.0), vec3(0.612, 0.485, 0.612), 0.03), fitas(p, 0.1)), -caixa(p - vec3(0.0, 0.1, 0.0), vec3(0.6, 0.62, 0.6), 0.02)));
  vec3 q = naTampa(p);
  float e = tampa(q);
  e = min(e, max(caixa(q - vec3(0.0, 0.02, 0.0), vec3(0.662, 0.131, 0.662), 0.03), max(fitas(q, 0.1), -(caixa(q - vec3(0.0, 0.02, 0.0), vec3(0.645, 0.115, 0.645), 0.02)))));
  return min(min(d, e), laco(q)) * 0.9;
}
void materia(vec3 p, inout vec3 n) {
  p = vira(p);
  vec3 q = naTampa(p);
  float aberta = passo(0.4, 0.48);
  bool cima = min(tampa(q), laco(q)) < corpo(p) + 0.012;
  vec3 s = cima ? q : p;
  bool fita = (cima && laco(q) < 0.006) || fitas(s, 0.1) < 0.002;
  float dentro = caixa(p - vec3(0.0, 0.1, 0.0), vec3(0.59, 0.62, 0.59), 0.02);
  if (!cima && dentro < 0.0 && !(fita && dentro > -0.01)) {
    m_cor = lin(u_cor[2]);
    m_aspero = 0.8;
    m_luz = lin(mix(u_cor[3], vec3(1.0, 0.85, 0.5), 0.5)) * 2.4 * aberta * smoothstep(-0.6, 0.4, -p.y + 0.2);
    return;
  }
  if (fita) {
    float fio = 0.5 + 0.5 * sin((abs(s.x) < abs(s.z) ? s.x : s.z) * 260.0);
    m_cor = lin(mix(u_cor[2], vec3(1.0, 0.76, 0.32), 0.45)) * (0.86 + 0.14 * fio);
    m_metal = 0.85;
    m_aspero = 0.36;
  } else {
    vec2 u = abs(n.y) > 0.7 ? s.xz : vec2(abs(n.x) > abs(n.z) ? s.z : s.x, s.y);
    vec2 c = fract(u * 5.2 + vec2(0.0, 0.0)) - 0.5;
    float ang = atan(c.y, c.x);
    float floco = smoothstep(0.24, 0.2, length(c) * (1.0 + 0.55 * abs(sin(ang * 3.0)))) * smoothstep(0.02, 0.05, abs(fract(length(c) * 9.0) - 0.5));
    m_cor = lin(mix(u_cor[0], u_cor[1], 0.15 + 0.12 * graos(p * 3.0)));
    m_cor = mix(m_cor, lin(mix(u_cor[3], vec3(1.0), 0.2)), floco * 0.55);
    m_aspero = 0.3;
  }
  float forro = caixa(q - vec3(0.0, -0.08, 0.0), vec3(0.63, 0.15, 0.63), 0.02);
  if (cima && forro < 0.0 && laco(q) > 0.01) {
    m_cor = lin(u_cor[2]) * 0.6;
    m_metal = 0.0;
    m_aspero = 0.7;
    m_luz = lin(mix(u_cor[3], vec3(1.0, 0.8, 0.4), 0.4)) * aberta * 0.45;
  }
}
vec3 aura(vec3 ro, vec3 rd, float t) {
  float k = passo(0.41, 0.52);
  vec3 a = vira(ro);
  vec3 dir = normalize(vira(ro + rd) - a);
  float s = 0.0;
  for (int i = 0; i < 7; i++) {
    vec3 c = vec3(0.0, 0.34 + float(i) * 0.16, 0.0);
    float tt = dot(c - a, dir);
    if (tt > t * 1.04 + 0.35) continue;
    float d = length(c - a - dir * tt);
    s += exp(-d * (5.2 - float(i) * 0.4)) * (0.42 - float(i) * 0.045);
  }
  vec3 cor = mix(u_cor[3], vec3(1.0, 0.8, 0.4), 0.4) * s * k * 0.9;
  for (int i = 0; i < 16; i++) {
    float f = float(i);
    float v = fract(u_t * (0.32 + 0.2 * hash(vec2(f, 1.0))) + hash(vec2(f, 7.0)));
    float g = f * 2.4 + v * 2.0;
    vec3 c = vec3(sin(g) * (0.2 + 0.45 * v), 0.3 + v * 1.1, cos(g) * (0.2 + 0.45 * v));
    float d = perto(a, dir, c, t * 1.04);
    cor += mix(u_cor[3], vec3(1.0), 0.4) * (exp(-d * d * 3400.0) + exp(-d * 34.0) * 0.4) * sin(v * 3.14) * k;
  }
  return cor;
}
`,
}

/* ---------- O BONECO DE NEVE ---------- */

export const BONECO: Escultura = {
  cores: ['fg', 'blood2', 'gold', 'ok', 'bg'],
  frag: `
vec3 vira(vec3 p) {
  p.y -= 0.03;
  p.xz = gira(0.36) * p.xz;
  return p * 1.06;
}
float cilindro(vec3 p, float r, float h, float c) {
  vec2 d = vec2(length(p.xz) - r, abs(p.y) - h) + c;
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - c;
}
float neve(vec3 p) {
  float d = elipse(p - vec3(0.0, -0.72, 0.0), vec3(0.53, 0.47, 0.53));
  d = funde(d, elipse(p - vec3(0.0, -0.08, 0.0), vec3(0.385, 0.36, 0.385)), 0.07);
  d = funde(d, length(p - vec3(0.0, 0.42, 0.0)) - 0.27, 0.05);
  d = funde(d, elipse(p - vec3(0.0, -1.16, 0.0), vec3(0.95, 0.13, 0.75)), 0.16);
  return d + (graos(p * 11.0) - 0.5) * 0.016;
}
vec3 noChapeu(vec3 p) {
  p -= vec3(-0.02, 0.62, 0.0);
  p.xy = gira(0.13) * p.xy;
  p.yz = gira(-0.08) * p.yz;
  return p;
}
float chapeu(vec3 p) {
  p = noChapeu(p);
  float aba = cilindro(p, 0.345, 0.018, 0.012);
  float copa = cilindro(p - vec3(0.0, 0.19, 0.0), 0.205 + 0.03 * p.y, 0.18, 0.02);
  return min(aba, copa);
}
float cenoura(vec3 p) { return capsula(p, vec3(0.0, 0.42, 0.24), vec3(0.03, 0.385, 0.6), 0.055, 0.008) + 0.004 * sin(p.z * 90.0); }
float carvao(vec3 p) {
  float d = min(length(p - vec3(-0.1, 0.5, 0.235)), length(p - vec3(0.1, 0.5, 0.235))) - 0.036;
  for (int i = 0; i < 5; i++) {
    float a = -0.62 + float(i) * 0.31;
    d = min(d, length(p - vec3(sin(a) * 0.17, 0.36 - cos(a) * 0.075, 0.245 - abs(a) * 0.035)) - 0.021);
  }
  d = min(d, length(p - vec3(0.0, 0.08, 0.35)) - 0.038);
  d = min(d, length(p - vec3(0.0, -0.09, 0.385)) - 0.038);
  d = min(d, length(p - vec3(0.0, -0.26, 0.345)) - 0.038);
  return d + (grao(p * 50.0) - 0.5) * 0.01;
}
float cachecol(vec3 p) {
  vec3 q = p - vec3(0.0, 0.205, 0.0);
  q.xy = gira(-0.06) * q.xy;
  float d = length(vec2(length(q.xz) - 0.235, q.y * 0.86)) - 0.078;
  vec3 r = p - vec3(0.17, -0.06, 0.345);
  r.xy = gira(0.16) * r.xy;
  r.yz = gira(0.14) * r.yz;
  d = funde(d, caixa(r, vec3(0.072, 0.24, 0.026), 0.02), 0.04);
  vec3 s = p - vec3(0.04, 0.0, 0.33);
  s.xy = gira(-0.2) * s.xy;
  s.yz = gira(0.12) * s.yz;
  d = min(d, caixa(s, vec3(0.066, 0.17, 0.024), 0.018));
  return d + 0.006 * sin(p.y * 95.0 + p.x * 20.0);
}
float galhos(vec3 p) {
  float d = capsula(p, vec3(-0.32, 0.02, 0.05), vec3(-0.84, 0.36, 0.1), 0.03, 0.016);
  d = min(d, capsula(p, vec3(-0.69, 0.26, 0.09), vec3(-0.72, 0.5, 0.12), 0.015, 0.008));
  d = min(d, capsula(p, vec3(-0.75, 0.3, 0.09), vec3(-0.95, 0.31, 0.14), 0.014, 0.008));
  d = min(d, capsula(p, vec3(0.32, 0.0, 0.05), vec3(0.82, 0.14, 0.16), 0.03, 0.016));
  d = min(d, capsula(p, vec3(0.7, 0.105, 0.13), vec3(0.8, 0.33, 0.15), 0.015, 0.008));
  d = min(d, capsula(p, vec3(0.74, 0.12, 0.14), vec3(0.93, 0.03, 0.2), 0.014, 0.008));
  return d + (grao(p * 34.0) - 0.5) * 0.012;
}
float mapa(vec3 p) {
  p = vira(p);
  return min(min(min(neve(p), chapeu(p)), min(cenoura(p), carvao(p))), min(cachecol(p), galhos(p))) * 0.88;
}
void materia(vec3 p, inout vec3 n) {
  p = vira(p);
  float a = neve(p), b = chapeu(p), c = cenoura(p), d = carvao(p), e = cachecol(p), f = galhos(p);
  float m = min(min(min(a, b), min(c, d)), min(e, f));
  m_aspero = 0.8;
  if (m == c) { m_cor = lin(vec3(0.95, 0.42, 0.1)) * (0.8 + 0.3 * grao(vec3(p.xy * 9.0, p.z * 40.0))); m_aspero = 0.55; return; }
  if (m == d) { m_cor = vec3(0.012); m_aspero = 0.35; return; }
  if (m == f) { m_cor = lin(vec3(0.33, 0.21, 0.13)) * (0.6 + 0.8 * grao(p * 38.0)); return; }
  if (m == e) {
    float faixa = step(0.5, fract((p.z > 0.27 && p.y < 0.12 ? p.y * 7.0 : atan(p.x, p.z) * 2.6)));
    m_cor = lin(mix(mix(u_cor[1], vec3(0.8, 0.05, 0.09), 0.65), mix(u_cor[0], vec3(0.95), 0.6), faixa)) * (0.8 + 0.2 * sin(p.y * 95.0 + p.x * 20.0));
    m_aspero = 0.9;
    return;
  }
  if (m == b) {
    vec3 q = noChapeu(p);
    bool fita = q.y > 0.03 && q.y < 0.11;
    m_cor = fita ? lin(mix(u_cor[1], vec3(0.8, 0.05, 0.09), 0.6)) : vec3(0.022, 0.024, 0.032);
    m_aspero = fita ? 0.5 : 0.62;
    float gelo = smoothstep(0.55, 0.9, n.y + (graos(p * 14.0) - 0.5) * 0.7);
    m_cor = mix(m_cor, vec3(0.86, 0.91, 0.97), gelo);
    return;
  }
  m_cor = vec3(0.86, 0.9, 0.96) * (0.93 + 0.12 * graos(p * 24.0));
  m_aspero = 0.62;
  m_passa = 0.75;
}
vec3 aura(vec3 ro, vec3 rd, float t) { return vec3(0.0); }
`,
}

/* ---------- OS DOCES ESPETADOS NA NEVE ---------- */

export const DOCES: Escultura = {
  cores: ['fg', 'blood2', 'ok', 'gold2', 'gold'],
  frag: `
vec3 naBengala(vec3 p) {
  p -= vec3(-0.5, 0.0, 0.0);
  p.xy = gira(-0.13) * p.xy;
  p.xz = gira(0.3) * p.xz;
  return p;
}
float bengala(vec3 p, out vec2 onde) {
  p = naBengala(p);
  vec2 c = vec2(0.3, 0.5);
  float r = 0.115;
  float haste = capsula(p, vec3(0.0, -1.5, 0.0), vec3(0.0, 0.5, 0.0), r, r);
  vec2 q = p.xy - c;
  float arco = p.y > 0.5 ? length(vec2(length(q) - 0.3, p.z)) - r : 9.0;
  float ponta = capsula(p, vec3(0.6, 0.5, 0.0), vec3(0.6, 0.34, 0.0), r, r);
  float d = min(min(haste, arco), ponta);
  if (d == arco) { float a = atan(q.y, -q.x); onde = vec2(0.5 + a * 0.3, atan(p.z, length(q) - 0.3)); }
  else if (d == ponta) onde = vec2(0.5 + 0.9425 + 0.5 - p.y, atan(p.z, 0.6 - p.x) + 3.14159);
  else onde = vec2(p.y, atan(p.z, -p.x) + 3.14159);
  if (d == arco) onde.y = atan(p.z, 0.3 - length(q) ) + 3.14159;
  return d;
}
vec3 noPirulito(vec3 p) {
  p -= vec3(0.6, 0.02, 0.12);
  p.xy = gira(0.14) * p.xy;
  p.xz = gira(-0.3) * p.xz;
  return p;
}
float pirulito(vec3 p) {
  p = noPirulito(p);
  float r = length(p.xy);
  vec2 d = vec2(r - 0.4, abs(p.z) - 0.075) + 0.07;
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - 0.07;
}
float palito(vec3 p) { return capsula(noPirulito(p), vec3(0.0, -0.3, 0.0), vec3(0.0, -1.7, 0.0), 0.034, 0.034); }
float laco(vec3 p) {
  p = naBengala(p) - vec3(0.0, 0.12, 0.13);
  float d = elipse(p, vec3(0.062, 0.055, 0.05));
  vec3 q = vec3(abs(p.x) - 0.15, p.y - 0.035, p.z);
  q.xy = gira(0.35) * q.xy;
  d = min(d, max(abs(length(q.xy * vec2(1.0, 1.7)) - 0.12) - 0.012, abs(q.z) - 0.05) * 0.6);
  vec3 s = vec3(abs(p.x) - 0.08, p.y + 0.16, p.z);
  s.xy = gira(0.4) * s.xy;
  return min(d, caixa(s, vec3(0.038, 0.13, 0.012), 0.01));
}
float mapa(vec3 p) {
  vec2 o;
  return min(min(bengala(p, o), laco(p)), min(pirulito(p), palito(p))) * 0.9;
}
void materia(vec3 p, inout vec3 n) {
  vec2 o;
  float a = bengala(p, o), b = pirulito(p), c = palito(p), d = laco(p);
  float m = min(min(a, b), min(c, d));
  vec3 branco = vec3(0.92, 0.93, 0.92);
  vec3 rubro = lin(mix(u_cor[1], vec3(0.86, 0.03, 0.08), 0.75));
  vec3 folha = lin(mix(u_cor[2], vec3(0.1, 0.5, 0.25), 0.5));
  m_aspero = 0.16;
  if (m == d) { m_cor = lin(mix(u_cor[4], vec3(1.0, 0.74, 0.3), 0.6)); m_metal = 0.6; m_aspero = 0.34; return; }
  if (m == c) { m_cor = branco * 0.9; m_aspero = 0.5; return; }
  if (m == b) {
    vec3 q = noPirulito(p);
    float g = fract(atan(q.y, q.x) / 6.2831853 * 5.0 + length(q.xy) * 3.4);
    m_cor = g < 0.4 ? rubro : (g < 0.62 ? branco : (g < 0.86 ? folha : branco));
    m_passa = 0.5;
    return;
  }
  float s = fract(o.x * 3.1 + o.y / 6.2831853);
  m_cor = s < 0.46 ? rubro : (s > 0.68 && s < 0.76 ? folha : branco);
  m_passa = 0.4;
  float neve = smoothstep(0.62, 0.95, n.y + (graos(p * 12.0) - 0.5) * 0.5);
  m_cor = mix(m_cor, vec3(0.9, 0.94, 0.98), neve);
  m_aspero = mix(m_aspero, 0.7, neve);
}
vec3 aura(vec3 ro, vec3 rd, float t) { return vec3(0.0); }
`,
}

/* ---------- A BOLA DE VIDRO ---------- */

export const BOLA: Escultura = {
  cores: ['blood2', 'gold2', 'ok', 'fg', 'gold'],
  frag: `
float vidro(vec3 p) { return length(p - vec3(0.0, -0.22, 0.0)) - 0.86; }
float tampa(vec3 p) {
  vec3 q = p - vec3(0.0, 0.68, 0.0);
  float d = max(length(q.xz) - 0.2 - 0.012 * cos(atan(q.x, q.z) * 14.0), abs(q.y) - 0.1);
  return min(d, argola(p - vec3(0.0, 0.88, 0.0), 0.11, 0.028));
}
float mapa(vec3 p) { return min(vidro(p), tampa(p)); }
void materia(vec3 p, inout vec3 n) {
  if (tampa(p) < vidro(p)) { m_cor = lin(vec3(1.0, 0.8, 0.42)); m_metal = 1.0; m_aspero = 0.28; return; }
  vec3 tinta = u_k < 0.3 ? mix(u_cor[0], vec3(0.86, 0.02, 0.07), 0.72) : (u_k < 0.5 ? vec3(1.0, 0.68, 0.2) : (u_k < 0.7 ? mix(u_cor[2], vec3(0.05, 0.5, 0.26), 0.6) : vec3(0.76, 0.83, 0.93)));
  m_cor = lin(tinta);
  m_metal = 0.62;
  m_aspero = 0.09;
  vec3 q = p - vec3(0.0, -0.22, 0.0);
  float a = atan(q.x, q.z) / 6.2831853;
  float zig = abs(fract(a * 12.0) - 0.5) * 0.24;
  float traco = smoothstep(0.035, 0.02, abs(abs(q.y + 0.02) - 0.13 - zig));
  traco = max(traco, smoothstep(0.03, 0.015, abs(abs(q.y + 0.02) - 0.36)));
  m_cor = mix(m_cor, lin(u_k < 0.5 && u_k > 0.3 ? vec3(0.98) : vec3(1.0, 0.86, 0.52)), traco);
  m_aspero = mix(m_aspero, 0.45, traco);
  m_luz = m_cor * 0.07;
}
vec3 aura(vec3 ro, vec3 rd, float t) { return vec3(0.0); }
`,
}
