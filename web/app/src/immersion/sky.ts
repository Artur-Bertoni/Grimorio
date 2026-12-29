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
  c *= u_forca * mix(1.0, 0.5, u_claro);
  float pontilha = (hash(gl_FragCoord.xy + fract(u_t) * 61.0) - 0.5) / 255.0;
  saida = vec4(clamp(c.rgb + pontilha * step(0.003, c.a), vec3(0.0), vec3(c.a)), c.a);
}`

/* ---------- O CONTEXTO COMPARTILHADO ---------- */

type Programa = { prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

const UNIFORMES = ['u_res', 'u_t', 'u_mouse', 'u_clima', 'u_cor', 'u_forca', 'u_claro']

let tela: HTMLCanvasElement | null = null
let gl: WebGL2RenderingContext | null = null
let quebrado = false
const programas = new Map<string, Programa | null>()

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
    programas.clear()
  })
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  return gl
}

function compila(g: WebGL2RenderingContext, tipo: number, fonte: string): WebGLShader | null {
  const s = g.createShader(tipo)
  if (!s) return null
  g.shaderSource(s, fonte)
  g.compileShader(s)
  if (g.getShaderParameter(s, g.COMPILE_STATUS)) return s
  g.deleteShader(s)
  return null
}

function programa(g: WebGL2RenderingContext, frag: string): Programa | null {
  if (programas.has(frag)) return programas.get(frag) ?? null
  const v = compila(g, g.VERTEX_SHADER, VERTICE)
  const f = compila(g, g.FRAGMENT_SHADER, CABECA + frag + RODAPE)
  let pr: Programa | null = null
  if (v && f) {
    const prog = g.createProgram()
    g.attachShader(prog, v)
    g.attachShader(prog, f)
    g.bindAttribLocation(prog, 0, 'p')
    g.linkProgram(prog)
    if (g.getProgramParameter(prog, g.LINK_STATUS)) {
      const u: Programa['u'] = {}
      for (const n of UNIFORMES) u[n] = g.getUniformLocation(prog, n)
      pr = { prog, u }
    }
  }
  programas.set(frag, pr)
  return pr
}

export function ceuDisponivel(): boolean {
  return !!contexto()
}

/* ---------- CORES E CLIMA ---------- */

function rgb01(css: string): [number, number, number] {
  const m = /(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/.exec(css)
  return m ? [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255] : [0.5, 0.5, 0.5]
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
    const pr = g ? programa(g, ceu.frag) : null
    const pintor = fundo({ ...c, ceu: !!pr })
    if (!g || !pr || !tela) return pintor
    const cores = new Float32Array(18)
    ceu.cores.slice(0, 6).forEach((t, i) => cores.set(rgb01(c.cor(t, 1)), i * 3))
    const escala = (ceu.escala ?? 0.5) * (c.intensidade === 'epico' ? 1 : 0.8)
    const forca = c.intensidade === 'epico' ? 1 : 0.75
    const clima: [number, number, number, number] = [...ALVO[c.clima()]]
    let w = c.w
    let h = c.h
    let t = 0
    return {
      redimensiona(nw, nh) {
        w = nw
        h = nh
        pintor.redimensiona?.(nw, nh)
      },
      quadro(dt, s) {
        pintor.quadro(dt, s)
        t += dt
        const gg = contexto()
        if (!gg || !tela || quebrado) return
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
        ctx.globalAlpha = 1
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
