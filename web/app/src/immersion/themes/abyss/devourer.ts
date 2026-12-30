import { ida, type Passagem } from '@/immersion/kit/passage'
import { tela } from '@/immersion/kit/paint'
import { pintaAvulso, preparaPintura } from '@/immersion/sky'
import type { ContextoAmbiente, TokenCor } from '@/immersion/types'

/* ---------- AS CORES DA CRIATURA ---------- */

const CORES: readonly TokenCor[] = ['bg', 'blood-dim', 'blood', 'blood2', 'gold2', 'fg']
const CORES_NO_CLARO: readonly TokenCor[] = ['fg', 'blood2', 'blood', 'blood', 'gold2', 'bg']

/* ---------- O CORPO, A BOCA, OS DENTES E OS OLHOS ---------- */

const CRIATURA = `
uniform float u_k;
float g_boca;
int g_que;
vec3 g_olho;
vec3 g_dir;
float g_abre;

float passo(float a, float b) { return smoothstep(a, b, u_k); }
float funde(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float elipse(vec3 p, vec3 r) {
  float a = length(p / r);
  return a * (a - 1.0) / max(length(p / (r * r)), 1e-4);
}
float dente(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  pa.z += 0.05 * sin(h * 3.14);
  return (length(pa - ba * h) - r * (1.0 - h) * (1.0 + 0.25 * h) - 0.002) * 0.8;
}
float relevo(vec3 p) {
  return sin(p.x * 4.1 + sin(p.y * 3.3) * 1.3) * sin(p.y * 5.2 + p.z * 2.7) * 0.03
    + sin(p.x * 11.0 + p.z * 7.0) * sin(p.y * 13.0 + p.x * 3.0) * 0.01;
}
float cabeca(vec3 p) {
  vec3 s = vec3(abs(p.x), p.yz);
  float d = elipse(p - vec3(0.0, 0.2, -0.05), vec3(1.42, 0.66, 1.25));
  d = funde(d, elipse(p - vec3(0.0, -0.5 - g_boca * 0.42, 0.0), vec3(1.34, 0.44, 1.22)), 0.3);
  d = funde(d, elipse(p - vec3(0.0, 0.25, -3.2), vec3(3.1, 2.3, 3.0)), 0.9);
  d = funde(d, elipse(s - vec3(0.8, 0.66 - 0.16 * (1.0 - s.x), 0.72), vec3(0.5, 0.13, 0.4)), 0.16);
  d = funde(d, elipse(p - vec3(0.0, 0.62, 0.35), vec3(0.16, 0.2, 0.95)), 0.3);
  d += 0.05 * smoothstep(0.55, 1.0, sin(s.x * 17.0 + p.y * 2.0)) * smoothstep(1.15, 1.4, s.x) * smoothstep(0.2, -0.3, p.y);
  return d + relevo(p);
}
float frente(vec2 q) {
  vec2 e = vec2(q.x / 1.4, (q.y + 0.1) / 1.05);
  return 1.2 * sqrt(max(1.0 - dot(e, e), 0.03));
}
const float RX = 1.12;
float meia(float x) { return sqrt(max(1.0 - x * x / (RX * RX), 0.0)); }
float centro(float x) { return -0.2 - g_boca * 0.22 - 0.26 * x * x; }
float dentes(vec3 p) {
  float ab = 0.012 + g_boca * 0.56;
  float d = 9.0;
  for (int v = 0; v < 4; v++) {
    float l = v < 2 ? 1.0 : -1.0;
    float n = 0.094;
    float i = floor(p.x / n - 0.5) + float(v & 1);
    vec2 r = hash2(vec2(i, l * 7.0 + 13.0));
    float x = (i + 0.3 + 0.4 * r.x) * n;
    float m = meia(x);
    float y = centro(x) + l * ab * m;
    float c = (0.09 + 0.34 * r.y * r.y * r.y + 0.09 * r.x) * (0.4 + 0.6 * m);
    vec3 a = vec3(x, y + l * 0.07, frente(vec2(x, y)) - 0.07);
    vec3 b = vec3(x + (r.x - 0.5) * 0.09, y - l * c, a.z + 0.06 - 0.16 * g_boca - 0.05 * r.y);
    float q = dente(p, a, b, 0.022 + 0.06 * c);
    d = min(d, abs(x) > RX * 0.95 ? 9.0 : q);
  }
  return d;
}
float boca(vec3 p) {
  p.y -= centro(p.x);
  return elipse(p - vec3(0.0, 0.0, 0.9), vec3(RX, 0.012 + g_boca * 0.56, 0.7 + g_boca * 1.5)) * 0.8;
}
const vec4 OLHOS[3] = vec4[3](vec4(0.8, 0.31, 0.77, 0.25), vec4(1.2, 0.22, 0.42, 0.075), vec4(0.42, 0.56, 0.98, 0.055));
float mapa(vec3 p) {
  float d = cabeca(p);
  vec3 s = vec3(abs(p.x), p.yz);
  for (int i = 0; i < 3; i++) d = -funde(-d, length(s - OLHOS[i].xyz - vec3(0.0, 0.0, OLHOS[i].w * 0.55)) - OLHOS[i].w * 1.05, OLHOS[i].w * 0.6);
  float vao = boca(p);
  d = -funde(-d, vao, 0.05);
  g_que = 0;
  float e = 9.0;
  for (int i = 0; i < 3; i++) {
    float o = length(s - OLHOS[i].xyz) - OLHOS[i].w;
    if (o < e) { e = o; g_olho = OLHOS[i].xyz * vec3(sign(p.x), 1.0, 1.0); g_abre = float(i); }
  }
  if (e < d) { d = e; g_que = 1; }
  float z = max(dentes(p), vao - 0.012);
  if (z < d) { d = z; g_que = 2; }
  return d;
}
vec3 normalDe(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = min(int(u_k), 0); i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0);
    n += e * mapa(p + e * 0.003);
  }
  return normalize(n);
}
`

/* ---------- A PELE, A IRIS E A AGUA ---------- */

const CENA = `
float ruida(vec3 q) { return fbm3(q.xy * 1.6 + q.z + 9.0); }
float palpebra(float qual) {
  float a = qual < 0.5 ? passo(0.07, 0.17) : qual < 1.5 ? passo(0.24, 0.29) : passo(0.3, 0.35);
  float pisca = smoothstep(0.012, 0.0, abs(u_k - 0.415)) * step(qual, 0.5);
  return a * (1.0 - pisca);
}
vec3 iris(vec3 n, vec3 v, float qual, out float brilha) {
  vec3 z = normalize(vec3(-g_olho.x * 0.12, -0.1, 1.0) + vec3(sin(u_t * 0.31) * 0.05, sin(u_t * 0.23) * 0.04, 0.0));
  vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z));
  vec3 y = cross(z, x);
  vec2 q = vec2(dot(n, x), dot(n, y));
  float ab = palpebra(qual);
  float cima = q.y - mix(0.0, 0.42 - 0.2 * q.x * sign(g_olho.x), ab) + q.x * q.x * 0.5;
  float baixo = -q.y - mix(0.0, 0.68, ab) + q.x * q.x * 0.55;
  float fecha = max(cima, baixo);
  brilha = 0.0;
  if (fecha > 0.0 || dot(n, z) < 0.0) {
    float dobra = 0.5 + 0.5 * sin(fecha * 46.0 + ruido(q * 9.0) * 3.0);
    return mix(u_cor[0], u_cor[1], 0.3) * (0.35 + 0.3 * dobra);
  }
  float r = length(q);
  float a = atan(q.y, q.x);
  float fib = fbm3(vec2(a * 5.0, r * 2.2)) * 0.6 + ruido(vec2(a * 19.0, r * 3.0)) * 0.4;
  float mancha = fbm3(q * 7.0 + 3.0);
  float aperta = mix(0.3, 0.13, passo(0.17, 0.46)) + 0.01 * sin(u_t * 1.3);
  float fenda = length(vec2(q.x / aperta, q.y / 0.42));
  vec3 ambar = mix(u_cor[4], vec3(dot(u_cor[4], vec3(0.33))), 0.45);
  vec3 cor = mix(ambar, u_cor[2], smoothstep(0.2, 0.66, r));
  cor *= 0.16 + 0.95 * fib * fib * (0.55 + 0.9 * mancha);
  cor += ambar * 0.3 * smoothstep(1.7, 1.05, fenda);
  cor *= 1.0 - 0.9 * smoothstep(0.42, 0.72, r);
  cor *= smoothstep(0.86, 1.2, fenda);
  cor *= smoothstep(0.0, 0.3, -cima) * 0.85 + 0.15;
  cor *= 1.0 + 0.7 * (1.0 - passo(0.3, 0.6));
  brilha = 1.0;
  return cor;
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float ir = clamp((u_k - 0.16) / 0.68, 0.0, 1.0);
  float bote = passo(0.64, 0.84);
  g_boca = 0.05 + 0.03 * sin(u_t * 0.5) + 0.12 * passo(0.46, 0.63) + 0.83 * bote;
  float longe = mix(mix(7.4, 3.9, pow(ir, 0.9)), 0.4, bote * bote);
  float cy = centro(0.0);
  vec3 ro = vec3(sin(u_t * 0.17) * 0.16 * (1.0 - bote), mix(0.12, cy, bote) + sin(u_t * 0.29) * 0.05, longe);
  float giro = sin(u_t * 0.13) * 0.1 * (1.0 - bote);
  vec3 rd = normalize(vec3(p, -1.45));
  mat2 m = mat2(cos(giro), -sin(giro), sin(giro), cos(giro));
  ro.xz = m * ro.xz;
  rd.xz = m * rd.xz;
  float turvo = fbm3(p * 2.2 + vec2(u_t * 0.03, u_t * 0.02));
  vec3 agua = mix(u_cor[0] * 0.5, u_cor[1], (0.1 + 0.3 * uv.y * uv.y) * (0.6 + 0.7 * turvo) * (1.0 - 0.8 * bote));
  float t = max(longe - 1.75, 0.0);
  bool bate = false;
  for (int i = 0; i < 80; i++) {
    float h = mapa(ro + rd * t);
    if (h < 0.0016 * (1.0 + t)) { bate = true; break; }
    t += h * 0.86;
    if (t > longe + 4.0) break;
  }
  vec3 cor = agua;
  float brilho = 0.0;
  float nitido = 0.0;
  if (bate) {
    vec3 q = ro + rd * t;
    int que = g_que;
    vec3 olho = g_olho;
    float qual = g_abre;
    vec3 n = normalDe(q);
    vec3 v = -rd;
    vec3 l = normalize(vec3(-0.25, 1.0, 0.42));
    float dentro = smoothstep(0.04, -0.12, boca(q)) + smoothstep(0.25, -0.5, q.z - frente(q.xy) + 0.2) * smoothstep(0.3, 0.0, boca(q));
    dentro = clamp(dentro, 0.0, 1.0);
    if (que == 1) {
      g_olho = olho;
      cor = iris(n, v, qual, brilho);
      cor += brilho * u_cor[5] * pow(max(dot(reflect(-l, n), v), 0.0), 40.0) * 0.45;
    } else {
      vec2 g = q.xy * 3.4 + q.z * 1.7;
      float ruga = fbm(g + vec2(0.0, fbm3(g * 0.7) * 1.5));
      float poro = ruido(q.xy * 34.0 + q.z * 21.0);
      n = normalize(n + (vec3(ruga, ruido(g * 2.3 + 5.0), 0.5) - 0.5) * 0.7);
      float dif = max(dot(n, l), 0.0);
      float cara = max(dot(n, v), 0.0);
      float fio = pow(1.0 - cara, 3.0);
      float molha = pow(max(dot(reflect(-l, n), v), 0.0), 22.0);
      if (que == 2) {
        float ponta = smoothstep(0.0, 0.32, abs(q.y - centro(q.x)));
        cor = mix(u_cor[5], u_cor[4], 0.3) * (0.05 + 0.32 * dif + 0.26 * cara * cara) * mix(0.9, 0.45, ponta) * (0.85 + 0.25 * ruido(q.xy * vec2(40.0, 5.0))) + molha * 0.2;
        cor *= mix(0.1, 1.0, passo(0.38, 0.6));
      } else {
        float craca = smoothstep(0.32, 0.12, celula(q.xy * 7.0 + q.z * 3.0)) * smoothstep(0.52, 0.7, ruida(q));
        vec3 couro = mix(u_cor[0] * 0.9, u_cor[1], 0.25 + 0.6 * ruga) * (0.45 + 0.7 * ruga) * (0.8 + 0.4 * poro);
        couro = mix(couro, u_cor[5] * 0.2, craca * 0.5);
        cor = couro * (0.05 + 0.75 * dif + 0.12 * cara) + u_cor[2] * fio * (0.05 + 0.3 * dif) + u_cor[3] * molha * 0.2;
        cor *= 1.0 - 0.95 * dentro;
        float o1 = length(vec3(abs(q.x), q.yz) - OLHOS[0].xyz) - OLHOS[0].w;
        cor += mix(u_cor[2], u_cor[4], 0.35) * exp(-max(o1, 0.0) * 11.0) * palpebra(0.0) * 0.07;
      }
    }
    float some = exp(-t * mix(0.62, 0.17, ir));
    nitido = mix(some, 0.8, brilho);
    cor = mix(agua, cor, mix(some, pow(some, 0.2), brilho));
  }
  for (int i = 0; i < 3; i++) for (int l = 0; l < 2; l++) {
    vec3 o = OLHOS[i].xyz * vec3(l == 0 ? 1.0 : -1.0, 1.0, 1.0) + vec3(0.0, 0.0, OLHOS[i].w);
    float d = length(cross(rd, o - ro));
    float a = palpebra(float(i)) * exp(-d / (OLHOS[i].w * 0.85)) * exp(-longe * 0.1) * (1.0 - bote);
    cor += mix(u_cor[2], u_cor[4], 0.4) * a * 0.12;
  }
  float engole = passo(0.79, 0.86);
  cor = mix(cor, u_cor[0] * 0.25, engole);
  float corpo = bate ? 1.0 : 0.0;
  float a = max(passo(0.0, 0.13) * mix(0.72, 0.94, corpo * passo(0.1, 0.3)), engole);
  a = mix(a, max(nitido * passo(0.05, 0.2) * (1.0 - engole), engole * 0.4), u_claro);
  a *= 1.0 - passo(0.89, 1.0);
  a *= mix(1.0, smoothstep(1.25, 0.35, length(p * vec2(0.72, 1.0))), 0.35 * (1.0 - bote) * (1.0 - corpo));
  cor = clamp(cor + (hash(gl_FragCoord.xy + fract(u_t) * 61.0) - 0.5) / 170.0, 0.0, 1.0);
  saida = vec4(cor * a, a);
}`

/* ---------- ELA ACORDA, CHEGA PERTO E ENGOLE A TELA ---------- */

export function devoradora(c: ContextoAmbiente, som: Passagem['som']): Passagem {
  const cores = (c.claro ? CORES_NO_CLARO : CORES).map((x) => c.cor(x, 1))
  const cv = tela(2, 2, () => {})
  const g = cv.getContext('2d')
  const teto = c.intensidade === 'epico' ? 860 : 620
  let falta = 0
  const prepara = () => preparaPintura(CRIATURA, CENA)
  if ('requestIdleCallback' in globalThis) requestIdleCallback(prepara, { timeout: 6000 })
  return {
    dura: 25,
    som,
    forca: (p) => (c.claro ? 0.3 : 0.62 + 0.26 * ida(p, 0.62, 0.8)),
    desenha({ ctx, w, h, t, dt, p }) {
      if (!g || !prepara()) return
      falta -= dt
      const larg = Math.round(Math.min(teto, w * 0.6))
      const alt = Math.round((larg * h) / w)
      if (cv.width !== larg || cv.height !== alt) {
        cv.width = larg
        cv.height = alt
        falta = 0
      }
      if (falta <= 0) {
        falta = 1 / 32
        pintaAvulso(CRIATURA, g, { cores, t, k: p, claro: c.claro })
      }
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(cv, 0, 0, w, h)
    },
  }
}
