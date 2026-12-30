/* ---------- A TINTA ---------- */

export type Bolhas = { d: Float32Array; n: number }

export type Material = {
  cor: [number, number, number]
  fundo: [number, number, number]
  brilho: [number, number, number]
  agua: boolean
}

const POR_BOLHA = 4

export function criaBolhas(max: number): Bolhas {
  return { d: new Float32Array(max * POR_BOLHA), n: 0 }
}

export function poeBolha(b: Bolhas, x: number, y: number, r: number, forca = 1): void {
  const i = b.n * POR_BOLHA
  if (i >= b.d.length || r <= 0.05) return
  b.d[i] = x
  b.d[i + 1] = y
  b.d[i + 2] = r
  b.d[i + 3] = forca
  b.n++
}

/* ---------- GLSL ---------- */

const V_BOLHA = `#version 300 es
in vec2 canto;
in vec4 bolha;
uniform vec2 u_res;
out vec2 v_c;
out float v_f;
void main() {
  v_c = canto;
  v_f = bolha.w;
  vec2 p = (bolha.xy + canto * bolha.z * 2.0) / u_res;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`

const F_BOLHA = `#version 300 es
precision highp float;
in vec2 v_c;
in float v_f;
out vec4 saida;
void main() {
  float k = max(0.0, 1.0 - dot(v_c, v_c));
  saida = vec4(k * k * v_f, 0.0, 0.0, 1.0);
}`

const V_TELA = `#version 300 es
in vec2 canto;
out vec2 v_uv;
void main() { v_uv = canto * 0.5 + 0.5; gl_Position = vec4(canto, 0.0, 1.0); }`

const F_TELA = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_campo;
uniform vec2 u_px;
uniform vec2 u_corte;
uniform vec3 u_cor;
uniform vec3 u_fundo;
uniform vec3 u_brilho;
uniform float u_agua;
out vec4 saida;
const float LIMIAR = 0.42;
float campo(vec2 uv) { return texture(u_campo, uv).r; }
float altura(vec2 uv) {
  float t = clamp((campo(uv) - LIMIAR) / 1.1, 0.0, 1.0);
  return sqrt(t * (2.0 - t));
}
void main() {
  vec2 uv = v_uv * u_corte;
  float f = campo(uv);
  float borda = max(fwidth(f), 0.02);
  float a = smoothstep(LIMIAR - borda, LIMIAR + borda, f);
  vec2 e = u_px * 1.2;
  float h = altura(uv);
  vec2 g = vec2(altura(uv + vec2(e.x, 0.0)) - altura(uv - vec2(e.x, 0.0)), altura(uv + vec2(0.0, e.y)) - altura(uv - vec2(0.0, e.y)));
  vec3 n = normalize(vec3(-g * 1.35, 0.62));
  vec3 l = normalize(vec3(-0.45, 0.75, 0.6));
  float luz = dot(n, l);
  float foco = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 34.0);
  float janela = smoothstep(0.55, 0.8, dot(n, normalize(vec3(-0.35, 0.55, 0.75)))) * smoothstep(0.98, 0.8, n.z);
  float aro = 1.0 - n.z;
  float corpo = smoothstep(0.02, 0.3, (f - LIMIAR) / 1.1);
  foco *= corpo;
  janela *= corpo;
  if (u_agua > 0.5) {
    float claro = foco * 1.1 + smoothstep(0.0, 0.85, -n.y) * 0.42 * corpo + 0.05;
    float escuro = smoothstep(0.1, 0.8, n.y) * 0.5 + aro * aro * 0.4;
    vec3 c = mix(u_fundo, u_brilho, clamp(claro / max(0.001, claro + escuro), 0.0, 1.0));
    float ag = a * clamp(0.04 + claro + escuro, 0.0, 0.9);
    saida = vec4(c * ag, ag);
    return;
  }
  vec3 c = mix(u_cor * 1.12, mix(u_cor, u_fundo, 0.52), smoothstep(0.0, 1.0, h));
  c = mix(c, u_fundo, aro * aro * 0.75);
  c *= 0.74 + 0.34 * luz;
  c += u_brilho * (foco * 0.8 + janela * 0.13);
  float sombra = smoothstep(LIMIAR * 0.2, LIMIAR, campo(uv + vec2(-u_px.x, u_px.y) * 2.5)) * 0.32 * (1.0 - a);
  float at = a * 0.97 + sombra;
  saida = vec4(c * a * 0.97, at);
}`

/* ---------- O CONTEXTO ---------- */

type Oficina = {
  gl: WebGL2RenderingContext
  tela: HTMLCanvasElement
  bolha: WebGLProgram
  junta: WebGLProgram
  dados: WebGLBuffer
  vaoBolha: WebGLVertexArrayObject
  vaoTela: WebGLVertexArrayObject
  tex: WebGLTexture
  fbo: WebGLFramebuffer
  w: number
  h: number
}

let oficina: Oficina | null = null
let quebrado = false

function monta(gl: WebGL2RenderingContext, v: string, f: string, nomes: string[]): WebGLProgram | null {
  const p = gl.createProgram()
  for (const [tipo, fonte] of [
    [gl.VERTEX_SHADER, v],
    [gl.FRAGMENT_SHADER, f],
  ] as const) {
    const s = gl.createShader(tipo)
    if (!s) return null
    gl.shaderSource(s, fonte)
    gl.compileShader(s)
    gl.attachShader(p, s)
  }
  nomes.forEach((n, i) => gl.bindAttribLocation(p, i, n))
  gl.linkProgram(p)
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null
}

function abreOficina(): Oficina | null {
  if (oficina || quebrado) return oficina
  quebrado = true
  const tela = document.createElement('canvas')
  const gl = tela.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  if (!gl?.getExtension('EXT_color_buffer_float') || !gl.getExtension('EXT_float_blend')) return null
  if (!gl.getExtension('OES_texture_float_linear')) return null
  const bolha = monta(gl, V_BOLHA, F_BOLHA, ['canto', 'bolha'])
  const junta = monta(gl, V_TELA, F_TELA, ['canto'])
  if (!bolha || !junta) return null
  const quadro = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quadro)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const vaoTela = gl.createVertexArray()
  gl.bindVertexArray(vaoTela)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const vaoBolha = gl.createVertexArray()
  gl.bindVertexArray(vaoBolha)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const dados = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, dados)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0)
  gl.vertexAttribDivisor(1, 1)
  const tex = gl.createTexture()
  const fbo = gl.createFramebuffer()
  tela.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    oficina = null
  })
  quebrado = false
  oficina = { gl, tela, bolha, junta, dados, vaoBolha, vaoTela, tex, fbo, w: 0, h: 0 }
  return oficina
}

export function fluidoDisponivel(): boolean {
  return !!abreOficina()
}

function cabe(o: Oficina, w: number, h: number): void {
  if (o.w >= w && o.h >= h) return
  const { gl } = o
  o.w = Math.max(o.w, w)
  o.h = Math.max(o.h, h)
  o.tela.width = o.w
  o.tela.height = o.h
  gl.bindTexture(gl.TEXTURE_2D, o.tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, o.w, o.h, 0, gl.RED, gl.HALF_FLOAT, null)
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const)
    gl.texParameteri(gl.TEXTURE_2D, k, v)
  gl.bindFramebuffer(gl.FRAMEBUFFER, o.fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0)
}

/* ---------- DESENHA AS BOLHAS JUNTAS ---------- */

export function pintaFluido(
  ctx: CanvasRenderingContext2D,
  b: Bolhas,
  w: number,
  h: number,
  escala: number,
  m: Material,
): boolean {
  const o = abreOficina()
  if (!o) return false
  const { gl } = o
  const rw = Math.max(2, Math.round(w * escala))
  const rh = Math.max(2, Math.round(h * escala))
  cabe(o, rw, rh)
  gl.viewport(0, 0, rw, rh)
  gl.bindFramebuffer(gl.FRAMEBUFFER, o.fbo)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE)
  gl.useProgram(o.bolha)
  gl.uniform2f(gl.getUniformLocation(o.bolha, 'u_res'), w, h)
  gl.bindVertexArray(o.vaoBolha)
  gl.bindBuffer(gl.ARRAY_BUFFER, o.dados)
  gl.bufferData(gl.ARRAY_BUFFER, b.d.subarray(0, b.n * POR_BOLHA), gl.DYNAMIC_DRAW)
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.disable(gl.BLEND)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.useProgram(o.junta)
  const u = (n: string) => gl.getUniformLocation(o.junta, n)
  gl.uniform2f(u('u_px'), escala / o.w, escala / o.h)
  gl.uniform2f(u('u_corte'), rw / o.w, rh / o.h)
  gl.uniform3fv(u('u_cor'), m.cor)
  gl.uniform3fv(u('u_fundo'), m.fundo)
  gl.uniform3fv(u('u_brilho'), m.brilho)
  gl.uniform1f(u('u_agua'), m.agua ? 1 : 0)
  gl.bindVertexArray(o.vaoTela)
  gl.bindTexture(gl.TEXTURE_2D, o.tex)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  gl.bindVertexArray(null)
  ctx.drawImage(o.tela, 0, o.h - rh, rw, rh, 0, 0, w, h)
  return true
}

/* ---------- CORES ---------- */

export function cor01(css: string): [number, number, number] {
  const m = /(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/.exec(css)
  return m ? [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255] : [0.5, 0.5, 0.5]
}

/* ---------- O QUE ESCORRE ---------- */

type Rastro = { x: number; y: number; r: number }

export type Fio = {
  x: number
  x0: number
  y: number
  r: number
  cheio: number
  v: number
  incha: number
  espera: number
  deriva: number
  fase: number
  rastro: Rastro[]
  resto: number
  parado: boolean
}

export type Fisica = {
  peso: number
  segura: number
  perde: number
  fino: number
  seca: number
  passo: number
}

const acaso = (a: number, b: number) => a + Math.random() * (b - a)

export function novoFio(x: number, y: number, cheio: number, espera: number): Fio {
  return {
    x,
    x0: x,
    y,
    r: 0,
    cheio,
    v: 0,
    incha: acaso(0.7, 1.7),
    espera,
    deriva: 0,
    fase: acaso(0, 40),
    rastro: [],
    resto: 0,
    parado: false,
  }
}

export function escorreFio(f: Fio, dt: number, k: Fisica): void {
  if (f.espera > 0) {
    f.espera -= dt
    return
  }
  for (const p of f.rastro) p.r += (f.cheio * k.fino - p.r) * Math.min(1, dt * k.seca)
  if (f.incha > 0 && f.r < f.cheio * 0.98) {
    f.r += ((f.cheio * 1.06 - f.r) * dt * 2.6) / f.incha
    f.y += f.r * 0.55 * dt
    if (f.r < f.cheio * 0.9) return
    f.incha = 0
  }
  const agarra = 0.55 + 0.45 * Math.sin(f.y * 0.11 + f.fase) * Math.sin(f.y * 0.043 + f.fase * 1.7)
  const alvo = Math.max(0, f.r * f.r - k.segura * f.cheio * f.cheio) * k.peso * agarra
  f.v += (alvo - f.v) * Math.min(1, dt * (alvo > f.v ? 2.2 : 5))
  f.parado = f.v < 0.25
  const anda = f.v * dt
  f.y += anda
  f.deriva += (Math.sin(f.y * 0.031 + f.fase) * 0.6 + Math.sin(f.y * 0.09 + f.fase * 2.3) * 0.4 - f.deriva) * 0.2
  f.x += f.deriva * anda * 0.13
  f.r = Math.max(f.cheio * 0.42, f.r - anda * k.perde * f.cheio * 0.01)
  f.resto += anda
  const passo = Math.max(1, f.cheio * k.passo)
  while (f.resto >= passo) {
    f.resto -= passo
    f.rastro.push({ x: f.x, y: f.y - f.resto, r: f.r * 0.7 })
  }
}

export function engrossa(f: Fio, quanto: number): void {
  f.r = Math.min(f.cheio * 1.25, Math.sqrt(f.r * f.r + quanto * quanto))
  f.parado = false
}

export function poeFio(b: Bolhas, f: Fio): void {
  if (f.espera > 0 || f.r <= 0) return
  for (const p of f.rastro) poeBolha(b, p.x, p.y, p.r, 0.62)
  const estica = Math.min(1, f.v / 60)
  poeBolha(b, f.x, f.y, f.r)
  poeBolha(b, f.x, f.y - f.r * (0.6 + estica * 0.5), f.r * 0.82, 0.8)
  poeBolha(b, f.x, f.y - f.r * (1.25 + estica), f.r * 0.62, 0.6)
}
