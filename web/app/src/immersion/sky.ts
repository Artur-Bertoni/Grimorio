import type { Ceu, Clima, ContextoAmbiente, FabricaPintor, PintorAmbiente } from './types'

/* ---------- GLSL COMUM ---------- */

const VERTICE = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`

const CABECA = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_t;
uniform vec3 u_mouse;
uniform vec4 u_clima;
uniform vec3 u_cor[6];
uniform float u_forca;
uniform float u_claro;
out vec4 saida;
float g_firme = 0.0;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float ruido(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash2(i) * 2.0 - 1.0, f);
  float b = dot(hash2(i + vec2(1.0, 0.0)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(hash2(i + vec2(0.0, 1.0)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(hash2(i + 1.0) * 2.0 - 1.0, f - 1.0);
  return clamp(mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 1.2 + 0.5, 0.0, 1.0);
}
const mat2 GIRA = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * ruido(p); p = GIRA * p * 2.03; a *= 0.5; }
  return s / 0.96875;
}
float fbm3(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * ruido(p); p = GIRA * p * 2.03; a *= 0.5; }
  return s / 0.875;
}
float celula(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float d = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = hash2(i + g);
    o = 0.5 + 0.5 * sin(u_t * 0.6 + 6.2831 * o);
    d = min(d, length(g + o - f));
  }
  return d;
}
float vinheta(vec2 uv, float k) {
  vec2 q = uv * (1.0 - uv);
  return pow(clamp(q.x * q.y * 16.0, 0.0, 1.0), k);
}
float pontos(vec2 p, float escala, float limiar, float t) {
  vec2 g = p * escala;
  vec2 i = floor(g);
  vec2 f = fract(g) - 0.5;
  vec2 h = hash2(i);
  if (h.x < limiar) return 0.0;
  vec2 o = (h - 0.5) * 0.7;
  float d = length(f - o);
  float pisca = 0.6 + 0.4 * sin(t * (1.0 + h.y * 2.0) + h.x * 40.0);
  return smoothstep(0.06, 0.0, d) * pisca;
}
float agito() { return dot(u_clima, vec4(1.0, 1.8, 0.6, 0.45)); }
float luto() { return u_clima.w; }
float combate() { return u_clima.y; }
vec4 camada(vec3 c, float a) { a = clamp(a, 0.0, 1.0); return vec4(c * a, a); }
vec4 sobre(vec4 b, vec4 c) { return c + b * (1.0 - c.a); }
vec4 discreto(vec4 antes, vec4 depois, float k) {
  float l = dot(depois.rgb, vec3(0.3, 0.59, 0.11));
  depois.rgb = mix(vec3(l), depois.rgb, 0.82);
  return mix(antes, depois, k * mix(1.0, 0.62, u_claro));
}
float raios(vec2 uv, vec2 o, float n, float t) {
  vec2 d = uv - o;
  float ang = atan(d.x, -d.y);
  return ruido(vec2(ang * n, t)) * ruido(vec2(ang * n * 2.3 + 7.0, t * 1.3));
}
float batida(float t, float periodo) {
  float f = fract(t / periodo);
  float a = (f - 0.06) * 16.0;
  float b = (f - 0.24) * 16.0;
  return exp(-a * a) + 0.6 * exp(-b * b);
}
float poeira(vec2 p, float t, float escala, float limiar) {
  vec2 q = p * escala + vec2(sin(t * 0.13) * 0.7, t * 0.09);
  return pontos(q, 1.0, limiar, t);
}
`

const RODAPE = `
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  vec4 c = clamp(cena(uv, p), 0.0, 1.0);
  c *= u_forca * mix(1.0, mix(0.5, 1.0, clamp(g_firme, 0.0, 1.0)), u_claro);
  float pontilha = (hash(gl_FragCoord.xy + fract(u_t) * 61.0) - 0.5) / 255.0;
  saida = vec4(clamp(c.rgb + pontilha * step(0.003, c.a), vec3(0.0), vec3(c.a)), c.a);
}`

/* ---------- O CONTEXTO COMPARTILHADO ---------- */

type Programa = { prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

const UNIFORMES = ['u_res', 'u_t', 'u_mouse', 'u_clima', 'u_cor', 'u_forca', 'u_claro', 'u_k']

let tela: HTMLCanvasElement | null = null
let gl: WebGL2RenderingContext | null = null
let quebrado = false
const programas = new Map<string, Programa | null>()
const montando = new Map<string, WebGLProgram>()
const ceusPedidos = new Set<string>()

function contexto(): WebGL2RenderingContext | null {
  if (quebrado) return null
  if (gl) return gl
  try {
    tela = document.createElement('canvas')
    tela.width = 2
    tela.height = 2
    gl = tela.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    })
  } catch {
    gl = null
  }
  if (!gl || !tela) {
    quebrado = true
    return null
  }
  tela.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    quebrado = true
    gl = null
    delete document.documentElement.dataset.gl
    programas.clear()
    montando.clear()
  })
  tela.addEventListener('webglcontextrestored', () => {
    tela = null
    quebrado = false
  })
  document.documentElement.dataset.gl = '1'
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  return gl
}

function comeca(g: WebGL2RenderingContext, frag: string, rodape: string): void {
  if (programas.has(frag) || montando.has(frag)) return
  const prog = g.createProgram()
  for (const [tipo, fonte] of [
    [g.VERTEX_SHADER, VERTICE],
    [g.FRAGMENT_SHADER, CABECA + frag + rodape],
  ] as const) {
    const s = g.createShader(tipo)
    if (!s) continue
    g.shaderSource(s, fonte)
    g.compileShader(s)
    g.attachShader(prog, s)
    g.deleteShader(s)
  }
  g.bindAttribLocation(prog, 0, 'p')
  g.linkProgram(prog)
  montando.set(frag, prog)
}

function programa(g: WebGL2RenderingContext, frag: string, rodape = RODAPE): Programa | null {
  if (programas.has(frag)) return programas.get(frag) ?? null
  comeca(g, frag, rodape)
  const prog = montando.get(frag)
  montando.delete(frag)
  let pr: Programa | null = null
  if (prog && g.getProgramParameter(prog, g.LINK_STATUS)) {
    const u: Programa['u'] = {}
    for (const n of UNIFORMES) u[n] = g.getUniformLocation(prog, n)
    pr = { prog, u }
  }
  programas.set(frag, pr)
  return pr
}

/* ---------- UMA PINTURA AVULSA ---------- */

export function preparaPintura(frag: string, rodape: string): boolean {
  const g = contexto()
  if (!g) return false
  if (programas.has(frag)) return !!programas.get(frag)
  comeca(g, frag, rodape)
  const prog = montando.get(frag)
  const paralelo = g.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null
  if (!prog || (paralelo && !g.getProgramParameter(prog, paralelo.COMPLETION_STATUS_KHR))) return false
  return !!programa(g, frag, rodape)
}

export function pintaAvulso(
  frag: string,
  destino: CanvasRenderingContext2D,
  o: { cores: readonly string[]; t: number; k: number; claro: boolean },
): boolean {
  const g = contexto()
  const p = g ? programas.get(frag) : null
  if (!g || !p || !tela) return false
  const { width: w, height: h } = destino.canvas
  if (tela.width < w || tela.height < h) {
    tela.width = Math.max(tela.width, w)
    tela.height = Math.max(tela.height, h)
  }
  const cores = new Float32Array(18)
  o.cores.slice(0, 6).forEach((c, i) => cores.set(rgb01(c), i * 3))
  g.viewport(0, 0, w, h)
  g.useProgram(p.prog)
  g.enableVertexAttribArray(0)
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)
  g.uniform2f(p.u.u_res ?? null, w, h)
  g.uniform1f(p.u.u_t ?? null, o.t)
  g.uniform1f(p.u.u_k ?? null, o.k)
  g.uniform3fv(p.u.u_cor ?? null, cores)
  g.uniform1f(p.u.u_claro ?? null, o.claro ? 1 : 0)
  g.drawArrays(g.TRIANGLES, 0, 3)
  destino.clearRect(0, 0, w, h)
  destino.drawImage(tela, 0, tela.height - h, w, h, 0, 0, w, h)
  return true
}

export function ceuDisponivel(): boolean {
  return !!contexto()
}

export function ceuMontando(): boolean {
  for (const f of ceusPedidos) if (preparaPintura(f, RODAPE) || quebrado || programas.has(f)) ceusPedidos.delete(f)
  return ceusPedidos.size > 0
}

/* ---------- CORES E CLIMA ---------- */

function rgb01(css: string): [number, number, number] {
  const [r = 128, g = 128, b = 128] = (css.match(/[\d.]+/g) ?? []).map(Number)
  return [r / 255, g / 255, b / 255]
}

const ALVO: Record<Clima, [number, number, number, number]> = {
  normal: [1, 0, 0, 0],
  combate: [0, 1, 0, 0],
  descanso: [0, 0, 1, 0],
  luto: [0, 0, 0, 1],
}

/* ---------- O PINTOR COM CEU ---------- */

export function comCeu(ceu: Ceu, fundo: FabricaPintor): FabricaPintor {
  return (c: ContextoAmbiente): PintorAmbiente => {
    const g = c.intensidade === 'epico' || c.intensidade === 'equilibrado' ? contexto() : null
    if (!g || !tela || programas.get(ceu.frag) === null) return fundo({ ...c, ceu: false })
    let pintor = fundo({ ...c, ceu: true })
    let pronto = preparaPintura(ceu.frag, RODAPE)
    let surge = pronto ? 1 : 0
    if (!pronto) ceusPedidos.add(ceu.frag)
    const cores = new Float32Array(18)
    ceu.cores.slice(0, 6).forEach((t, i) => cores.set(rgb01(c.cor(t, 1)), i * 3))
    const escala = (ceu.escala ?? 0.5) * (c.intensidade === 'epico' ? 1 : 0.8)
    const forca = c.intensidade === 'epico' ? 1 : 0.75
    const clima: [number, number, number, number] = [...ALVO[c.clima()]]
    let w = c.w
    let h = c.h
    let t = 0
    let desistiu = false
    const semCeu = (): void => {
      if (desistiu) return
      desistiu = true
      pintor.fim?.()
      pintor = fundo({ ...c, ceu: false })
      pintor.redimensiona?.(w, h)
    }
    return {
      redimensiona(nw, nh) {
        w = nw
        h = nh
        pintor.redimensiona?.(nw, nh)
      },
      quadro(dt, s) {
        pintor.quadro(dt, s)
        t += dt
        if (desistiu) return
        const gg = contexto()
        if (!gg || !tela || gg !== g) {
          semCeu()
          return
        }
        pronto ||= preparaPintura(ceu.frag, RODAPE)
        if (!pronto) {
          if (programas.get(ceu.frag) === null) semCeu()
          return
        }
        surge = Math.min(1, surge + dt * 1.6)
        const rw = Math.max(2, Math.round(w * escala))
        const rh = Math.max(2, Math.round(h * escala))
        if (tela.width < rw || tela.height < rh) {
          tela.width = Math.max(tela.width, rw)
          tela.height = Math.max(tela.height, rh)
        }
        const alvo = ALVO[c.clima()]
        const k = Math.min(1, dt * 1.2)
        for (let i = 0; i < 4; i++) clima[i] = (clima[i] ?? 0) + ((alvo[i] ?? 0) - (clima[i] ?? 0)) * k
        const p = programa(gg, ceu.frag)
        if (!p) return
        gg.viewport(0, 0, rw, rh)
        gg.useProgram(p.prog)
        gg.enableVertexAttribArray(0)
        gg.vertexAttribPointer(0, 2, gg.FLOAT, false, 0, 0)
        gg.uniform2f(p.u.u_res ?? null, rw, rh)
        gg.uniform1f(p.u.u_t ?? null, t)
        const m = c.mouse
        gg.uniform3f(p.u.u_mouse ?? null, m.x / Math.max(1, w), 1 - m.y / Math.max(1, h), m.ativo ? 1 : 0)
        gg.uniform4f(p.u.u_clima ?? null, clima[0] ?? 1, clima[1] ?? 0, clima[2] ?? 0, clima[3] ?? 0)
        gg.uniform3fv(p.u.u_cor ?? null, cores)
        gg.uniform1f(p.u.u_forca ?? null, forca)
        gg.uniform1f(p.u.u_claro ?? null, c.claro ? 1 : 0)
        gg.drawArrays(gg.TRIANGLES, 0, 3)
        const ctx = c.ctx
        ctx.save()
        ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0)
        ctx.globalCompositeOperation = 'destination-over'
        ctx.globalAlpha = surge
        ctx.imageSmoothingEnabled = true
        ctx.drawImage(tela, 0, tela.height - rh, rw, rh, 0, 0, w, h)
        ctx.restore()
      },
      fim() {
        pintor.fim?.()
      },
    }
  }
}
