import { corDoToken, esquemaClaro } from '@/immersion/colors'
import { preparaPintura, pintaAvulso } from '@/immersion/sky'
import type { ContextoAmbiente, TokenCor } from '@/immersion/types'
import { intensidadeAgora } from '@/motion/level'

/* ---------- FIGURAS EM 3D PARA AS CENAS ---------- */

export type Escultura = { cores: readonly TokenCor[]; frag: string }

const AJUDAS = `
uniform float u_k;
vec3 m_cor;
vec3 m_luz;
float m_aspero;
float m_metal;
float m_passa;
mat2 gira(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float passo(float a, float b) { return smoothstep(a, b, u_k); }
float mola(float a, float b) {
  float k = clamp((u_k - a) / (b - a), 0.0, 1.0);
  return 1.0 - exp(-5.0 * k) * cos(9.0 * k) * (1.0 - k);
}
float elipse(vec3 p, vec3 r) {
  float a = length(p / r);
  float b = length(p / (r * r));
  return a * (a - 1.0) / max(b, 1e-4);
}
float caixa(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float capsula(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float argola(vec3 p, float R, float r) { return length(vec2(length(p.xy) - R, p.z)) - r; }
float funde(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float cava(float a, float b, float k) { return -funde(-a, b, k); }
float grao(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 z = vec2(i.z * 17.13, i.z * 9.71);
  vec2 y = z + vec2(17.13, 9.71);
  float a = mix(mix(hash(i.xy + z), hash(i.xy + vec2(1, 0) + z), f.x), mix(hash(i.xy + vec2(0, 1) + z), hash(i.xy + vec2(1, 1) + z), f.x), f.y);
  float b = mix(mix(hash(i.xy + y), hash(i.xy + vec2(1, 0) + y), f.x), mix(hash(i.xy + vec2(0, 1) + y), hash(i.xy + vec2(1, 1) + y), f.x), f.y);
  return mix(a, b, f.z);
}
float graos(vec3 p) { return grao(p) * 0.53 + grao(p * 2.1 + 3.1) * 0.29 + grao(p * 4.3 + 7.7) * 0.18; }
vec3 lin(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
float perto(vec3 ro, vec3 rd, vec3 c, float t) {
  float s = dot(c - ro, rd);
  return s > t + 0.05 ? 9.0 : length(c - ro - rd * s);
}
`

const OFICINA = `
vec3 normalDe(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0014;
  return normalize(e.xyy * mapa(p + e.xyy) + e.yyx * mapa(p + e.yyx) + e.yxy * mapa(p + e.yxy) + e.xxx * mapa(p + e.xxx));
}
float sombra(vec3 p, vec3 l) {
  float r = 1.0, t = 0.05;
  for (int i = 0; i < 16; i++) {
    float h = mapa(p + l * t);
    r = min(r, 9.0 * h / t);
    t += clamp(h, 0.035, 0.18);
    if (r < 0.004 || t > 2.0) break;
  }
  return clamp(r, 0.0, 1.0);
}
float oclusao(vec3 p, vec3 n) {
  float s = 0.0, k = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.03 + 0.12 * float(i);
    s += (h - mapa(p + n * h)) * k;
    k *= 0.7;
  }
  return clamp(1.0 - 1.7 * s, 0.0, 1.0);
}
vec3 sala(vec3 r, vec3 l, float a) {
  float teto = smoothstep(-0.35, 0.95, r.y);
  vec3 c = mix(vec3(0.05, 0.05, 0.06), vec3(0.62), teto * teto);
  c += vec3(1.0, 0.95, 0.86) * pow(max(dot(r, l), 0.0), mix(60.0, 6.0, a)) * 2.4;
  c += vec3(0.8) * smoothstep(0.16, 0.0, abs(r.x * 0.8 + r.y * 0.35 - 0.42)) * (1.0 - a) * 0.8 * step(0.0, r.z + 0.4);
  return c;
}
void main() {
  vec2 q = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y * 2.0;
  vec3 ro = vec3(0.0, 0.35, 5.2);
  vec3 f = normalize(-ro);
  vec3 d = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
  vec3 rd = normalize(f * 4.3 + d * q.x + cross(d, f) * q.y);
  float b = dot(ro, rd);
  float c = dot(ro, ro) - 2.4;
  float disc = b * b - c;
  vec4 res = vec4(0.0);
  float t = 9.0;
  if (disc > 0.0) {
    float fim = -b + sqrt(disc);
    t = -b - sqrt(disc);
    bool bateu = false;
    for (int i = 0; i < 90; i++) {
      float h = mapa(ro + rd * t);
      if (h < 0.0012 * t * 0.4) { bateu = true; break; }
      t += h * 0.82;
      if (t > fim) break;
    }
    if (bateu) {
      vec3 p = ro + rd * t;
      vec3 n = normalDe(p);
      m_cor = vec3(0.5); m_luz = vec3(0.0); m_aspero = 0.6; m_metal = 0.0; m_passa = 0.0;
      materia(p, n);
      vec3 l = normalize(vec3(-0.78, 0.8, 0.52));
      vec3 v = -rd;
      vec3 h = normalize(l + v);
      float sh = sombra(p + n * 0.01, l);
      float oc = oclusao(p, n);
      float nl = dot(n, l);
      float dif = max(nl, 0.0) * sh;
      float macio = clamp(nl * 0.5 + 0.5, 0.0, 1.0);
      float fres = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 4.0);
      vec3 chave = vec3(1.0, 0.94, 0.85) * 1.55;
      vec3 encher = mix(vec3(0.05, 0.06, 0.09), vec3(0.17, 0.17, 0.18), n.y * 0.5 + 0.5);
      vec3 contra = vec3(0.7, 0.78, 1.0) * pow(max(dot(n, normalize(vec3(0.85, 0.25, -0.55))), 0.0), 2.0) * 0.7;
      vec3 r = reflect(rd, n);
      vec3 reflexo = sala(r, l, m_aspero) * mix(0.35 + 0.65 * sh, 1.0, 0.5);
      vec3 fosco = m_cor * (chave * dif + encher * oc + contra * oc) + m_cor * m_passa * macio * macio * 0.35 * oc;
      float luzente = pow(max(dot(n, h), 0.0), mix(260.0, 9.0, sqrt(m_aspero))) * mix(2.6, 0.18, m_aspero) * sh;
      fosco += vec3(luzente) + reflexo * oc * mix(0.05, 1.0, fres) * (1.0 - m_aspero) * 0.75;
      vec3 metal = m_cor * (reflexo * mix(0.35, 1.0, oc) + chave * dif * 0.28) + mix(m_cor, vec3(1.0), 0.5) * luzente * 0.8;
      vec3 cor = mix(fosco, metal, m_metal) + m_luz;
      cor = cor * (1.0 + cor * 0.2) / (1.0 + cor * 0.55);
      res = vec4(pow(max(cor, 0.0), vec3(1.0 / 2.2)), 1.0);
    } else t = 9.0;
  }
  vec3 au = aura(ro, rd, t);
  vec3 brilho = clamp(au * smoothstep(1.0, 0.55, length(q)), 0.0, 1.0);
  float a = max(max(brilho.r, brilho.g), brilho.b);
  res.rgb = 1.0 - (1.0 - clamp(res.rgb, 0.0, 1.0)) * (1.0 - brilho);
  res.a = max(res.a, a);
  float some = smoothstep(0.0, 0.07, u_k);
  saida = vec4(min(res.rgb, vec3(res.a)), res.a) * some;
}`

const fonte = (e: Escultura): string => AJUDAS + e.frag

/* ---------- PREPARAR COM CALMA E ESCULPIR NA HORA ---------- */

export function aqueceEscultura(...lista: Escultura[]): void {
  const faz = () => {
    if (intensidadeAgora() === 'epico') lista.forEach((e) => preparaPintura(fonte(e), OFICINA))
  }
  if ('requestIdleCallback' in globalThis) requestIdleCallback(faz, { timeout: 4000 })
  else setTimeout(faz, 1500)
}

export function esculturaPronta(e: Escultura): boolean {
  return preparaPintura(fonte(e), OFICINA)
}

export function desenhaEscultura(ctx: CanvasRenderingContext2D, e: Escultura, k: number, t: number): boolean {
  return pintaAvulso(fonte(e), ctx, { cores: e.cores.map((c) => corDoToken(c)), t, k, claro: esquemaClaro() })
}

/* ---------- UMA FIGURA PARADA, PINTADA UMA VEZ SO ---------- */

const retratos = new Map<string, HTMLCanvasElement>()
const MAX_RETRATOS = 72
let liberado = 0

export function retrato(c: ContextoAmbiente, e: Escultura, lado: number, k = 1, t = 0): HTMLCanvasElement | null {
  const px = Math.max(24, Math.min(720, Math.round(lado / 8) * 8))
  const cores = e.cores.map((x) => c.cor(x, 1))
  const chave = [e.frag.length, px, k, t, c.claro, ...cores].join('|')
  const pronto = retratos.get(chave)
  if (pronto) return pronto
  const agora = performance.now()
  if (agora < liberado || !preparaPintura(fonte(e), OFICINA)) return null
  const cv = document.createElement('canvas')
  cv.width = cv.height = px
  const ctx = cv.getContext('2d')
  if (!ctx || !pintaAvulso(fonte(e), ctx, { cores, t, k, claro: c.claro })) return null
  liberado = agora + 60
  if (retratos.size >= MAX_RETRATOS) retratos.delete(retratos.keys().next().value ?? '')
  retratos.set(chave, cv)
  return cv
}

export function esculpe(palco: HTMLElement, e: Escultura): boolean {
  if (!esculturaPronta(e)) return false
  const cv = document.createElement('canvas')
  const ctx = cv.getContext('2d')
  if (!ctx) return false
  cv.className = 'ktescultura'
  cv.setAttribute('aria-hidden', 'true')
  palco.appendChild(cv)
  const ms = Number.parseFloat(getComputedStyle(palco).getPropertyValue('--ktms')) || 3000
  let ini = 0
  let ultimo = 0
  const quadro = (agora: number) => {
    if (!cv.isConnected) return
    requestAnimationFrame(quadro)
    if (agora - ultimo < 15) return
    ultimo = agora
    if (!ini) {
      ini = agora
      const lado = Math.min(620, Math.round(cv.clientHeight * Math.max(1.35, Math.min(2, devicePixelRatio))))
      cv.width = cv.height = Math.max(64, lado)
    }
    desenhaEscultura(ctx, e, Math.min(1, (agora - ini) / ms), (agora - ini) / 1000)
  }
  requestAnimationFrame(quadro)
  return true
}
