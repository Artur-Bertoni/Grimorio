import {
  Body,
  ContactMaterial,
  ConvexPolyhedron,
  Material,
  Plane as PlanoFisico,
  Vec3,
  World,
  type ContactEquation,
} from 'cannon-es'
import {
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  EdgesGeometry,
  Float32BufferAttribute,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { corDoToken, esquemaClaro, numeroDoToken } from '@/immersion/colors'
import { rajada } from '@/immersion/engine'
import { manifestoAgora } from '@/immersion/registry'
import type { SkinDado } from '@/immersion/types'
import type { OpcoesDado3D } from './index'
import type { Dado3D } from './parse'
import { centro, formaDo, vetor, type Poliedro, type V3 } from './shapes'

type Arena = { x0: number; x1: number; z0: number; z1: number; lado: number }
type Peca = { dado: Dado3D; forma: Poliedro; corpo: Body; malha: Mesh | null; materiais: MeshStandardMaterial[] }
type Rodada = { cancela: () => void }
type Quique = { n: number; i: number; forca: number }
export type PontoNaTela = { x: number; y: number }

const PASSO = 1 / 60
const MAX_PASSOS = 200
const FREIOS: ReadonlyArray<readonly [number, number]> = [
  [70, 0.45],
  [110, 0.75],
  [150, 0.92],
]
const ESPERA_FIM = 1100
const SAIDA = 380

let renderizador: WebGLRenderer | null = null
let tela: HTMLCanvasElement | null = null
let atual: Rodada | null = null

/* ---------- TELA ---------- */

function prepara(): { r: WebGLRenderer; cv: HTMLCanvasElement } {
  if (!tela || !renderizador) {
    tela = document.createElement('canvas')
    tela.id = 'dados3d'
    tela.setAttribute('aria-hidden', 'true')
    document.body.appendChild(tela)
    renderizador = new WebGLRenderer({
      canvas: tela,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderizador.outputColorSpace = SRGBColorSpace
    renderizador.shadowMap.enabled = true
    renderizador.shadowMap.type = PCFShadowMap
    renderizador.setClearColor(0x000000, 0)
  }
  renderizador.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5))
  renderizador.setSize(innerWidth, innerHeight, false)
  tela.getAnimations().forEach((a) => a.cancel())
  tela.classList.add('vivo')
  return { r: renderizador, cv: tela }
}

function arenaDa(cam: PerspectiveCamera): Arena {
  const ray = new Raycaster()
  const chao = new Plane(new Vector3(0, 1, 0), 0)
  const ponto = (x: number, y: number): Vector3 => {
    ray.setFromCamera(new Vector2(x, y), cam)
    return ray.ray.intersectPlane(chao, new Vector3()) ?? new Vector3()
  }
  const topoDir = ponto(0.92, 0.82)
  const baseDir = ponto(0.92, -0.86)
  const x1 = Math.min(topoDir.x, baseDir.x)
  const z0 = topoDir.z
  const z1 = baseDir.z
  const lado = Math.max(0.55, Math.min(1.3, Math.min(2 * x1, z1 - z0) * 0.06))
  return { x0: -x1, x1, z0, z1, lado }
}

/* ---------- FISICA ---------- */

function parede(w: World, m: Material, pos: Vec3, rx: number, ry: number): Body {
  const b = new Body({ mass: 0, material: m, shape: new PlanoFisico() })
  b.quaternion.setFromEuler(rx, ry, 0)
  b.position.copy(pos)
  w.addBody(b)
  return b
}

function mundo(a: Arena): { w: World; m: Material; chao: Body } {
  const w = new World({ gravity: new Vec3(0, -62, 0), allowSleep: true })
  const m = new Material('dado')
  w.addContactMaterial(new ContactMaterial(m, m, { friction: 0.28, restitution: 0.32 }))
  const chao = parede(w, m, new Vec3(0, 0, 0), -Math.PI / 2, 0)
  parede(w, m, new Vec3(a.x0, 0, 0), 0, Math.PI / 2)
  parede(w, m, new Vec3(a.x1, 0, 0), 0, -Math.PI / 2)
  parede(w, m, new Vec3(0, 0, a.z0), 0, 0)
  parede(w, m, new Vec3(0, 0, a.z1), 0, Math.PI)
  return { w, m, chao }
}

const sorte = (a: number, b: number): number => a + Math.random() * (b - a)

function lanca(w: World, m: Material, a: Arena, dados: Dado3D[]): Peca[] {
  const s = a.lado
  const escala = (a.x1 - a.x0) / 20
  return dados.flatMap((dado, i) => {
    const forma = formaDo(dado.lados)
    if (!forma) return []
    const fator = dado.lados === 4 ? 1.25 : 1
    const forma3 = new ConvexPolyhedron({
      vertices: forma.vertices.map((v) => new Vec3(v[0] * s * fator, v[1] * s * fator, v[2] * s * fator)),
      faces: forma.faces,
    })
    const corpo = new Body({
      mass: 1,
      material: m,
      shape: forma3,
      linearDamping: 0.12,
      angularDamping: 0.14,
      allowSleep: true,
      sleepSpeedLimit: 0.3,
      sleepTimeLimit: 0.35,
    })
    corpo.position.set(
      a.x1 - s * (1.6 + (i % 3) * 1.9),
      s * (3 + Math.floor(i / 3) * 2.4),
      a.z1 - s * (1.8 + (i % 2) * 1.6),
    )
    corpo.quaternion.setFromEuler(sorte(0, 6.3), sorte(0, 6.3), sorte(0, 6.3))
    corpo.velocity.set(-sorte(16, 26) * escala, sorte(-2, 3), -sorte(12, 20) * escala)
    corpo.angularVelocity.set(sorte(-22, 22), sorte(-22, 22), sorte(-22, 22))
    w.addBody(corpo)
    return [{ dado, forma, corpo, malha: null, materiais: [] }]
  })
}

function freia(pecas: Peca[], n: number): void {
  const f = FREIOS.find(([passo]) => passo === n)
  if (!f) return
  for (const p of pecas) {
    p.corpo.linearDamping = f[1]
    p.corpo.angularDamping = f[1]
  }
}

function quase(a: Float32Array, b: Float32Array, lado: number): boolean {
  const passo = lado * 0.006
  for (let i = 0; i < a.length; i++) {
    const limite = i % 7 < 3 ? passo : 0.003
    if (Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > limite) return false
  }
  return true
}

function ouveQuiques(pecas: Peca[], chao: Body, passo: () => number): Quique[] {
  const quiques: Quique[] = []
  const ultimo = new Map<Body, number>()
  pecas.forEach((p, i) => {
    p.corpo.addEventListener('collide', (e: { body: Body; contact: ContactEquation }) => {
      if (e.body !== chao) return
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal())
      const n = passo()
      if (v < 4 || n - (ultimo.get(p.corpo) ?? -99) < 10) return
      ultimo.set(p.corpo, n)
      quiques.push({ n, i, forca: Math.min(1, v / 26) })
    })
  })
  return quiques
}

function simula(w: World, pecas: Peca[], lado: number, chao: Body): { quadros: Float32Array[]; quiques: Quique[] } {
  const quadros: Float32Array[] = []
  let quieto = 0
  let passo = 0
  const quiques = ouveQuiques(pecas, chao, () => passo)
  for (let n = 0; n < MAX_PASSOS; n++) {
    passo = n
    freia(pecas, n)
    w.step(PASSO)
    const q = new Float32Array(pecas.length * 7)
    pecas.forEach((p, i) => {
      const { position: o, quaternion: r } = p.corpo
      q.set([o.x, o.y, o.z, r.x, r.y, r.z, r.w], i * 7)
    })
    const antes = quadros.at(-1)
    quadros.push(q)
    quieto = n > 30 && antes && quase(antes, q, lado) ? quieto + 1 : 0
    if (quieto > 8) break
  }
  return { quadros, quiques }
}

/* ---------- QUAL FACE FICOU EM CIMA ---------- */

function alturas(p: Peca): number[] {
  const q = p.corpo.quaternion
  return p.forma.normais.map((n) => q.vmult(new Vec3(n[0], n[1], n[2])).y)
}

function rotulosDasFaces(p: Peca): string[][] {
  const ys = alturas(p)
  const { lados, valor } = p.dado
  if (lados === 4) return rotulosDoD4(p, ys)
  const topo = ys.indexOf(Math.max(...ys))
  const nums = p.forma.faces.map((_, i) => i + 1)
  const onde = nums.indexOf(valor)
  if (onde >= 0 && topo >= 0) [nums[topo], nums[onde]] = [nums[onde]!, nums[topo]!]
  return nums.map((n) => [lados >= 8 && (n === 6 || n === 9) ? n + '.' : String(n)])
}

function rotulosDoD4(p: Peca, ys: number[]): string[][] {
  const baixo = ys.indexOf(Math.min(...ys))
  const naBase = new Set(p.forma.faces[baixo] ?? [])
  const pico = p.forma.vertices.findIndex((_, i) => !naBase.has(i))
  const resto = [1, 2, 3, 4].filter((n) => n !== p.dado.valor)
  const doVertice = p.forma.vertices.map((_, i) => (i === pico ? p.dado.valor : (resto.shift() ?? 1)))
  return p.forma.faces.map((f) => f.map((v) => String(doVertice[v])))
}

/* ---------- DESENHO ---------- */

type Pincel = { skin: SkinDado; fonte: string; claro: boolean }

function uvDaFace(vs: V3[], ids: number[], n: V3): { c: V3; u: V3; w: V3; raio: number; uv: [number, number][] } {
  const ps = ids.map((i) => vs[i]!)
  const c = centro(ps)
  const u = vetor.unit(vetor.sub(ps[0]!, c))
  const w = vetor.cruz(n, u)
  const raio = Math.max(...ps.map((p) => vetor.tam(vetor.sub(p, c))))
  const uv = ps.map((p) => {
    const d = vetor.sub(p, c)
    return [0.5 + (0.5 * vetor.dot(d, u)) / raio, 0.5 + (0.5 * vetor.dot(d, w)) / raio] as [number, number]
  })
  return { c, u, w, raio, uv }
}

function geometria(f: Poliedro, s: number): BufferGeometry {
  const pos: number[] = []
  const nor: number[] = []
  const uvs: number[] = []
  const g = new BufferGeometry()
  let ini = 0
  f.faces.forEach((ids, fi) => {
    const n = f.normais[fi]!
    const { uv } = uvDaFace(f.vertices, ids, n)
    for (let k = 1; k < ids.length - 1; k++) {
      for (const j of [0, k, k + 1]) {
        const v = f.vertices[ids[j]!]!
        pos.push(v[0] * s, v[1] * s, v[2] * s)
        nor.push(n[0], n[1], n[2])
        uvs.push(uv[j]![0], uv[j]![1])
      }
    }
    const conta = (ids.length - 2) * 3
    g.addGroup(ini, conta, fi)
    ini += conta
  })
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  return g
}

const TAMANHO_DO_NUMERO: Record<number, number> = { 4: 0.2, 6: 0.46, 8: 0.34, 10: 0.3, 12: 0.36, 20: 0.3 }

function fundoDaFace(ctx: CanvasRenderingContext2D, t: number, p: Pincel): void {
  const g = ctx.createRadialGradient(t * 0.4, t * 0.35, t * 0.05, t * 0.5, t * 0.5, t * 0.75)
  g.addColorStop(0, corDoToken(p.skin.corpo))
  g.addColorStop(1, corDoToken(p.skin.corpo2 ?? p.skin.corpo))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, t, t)
  p.skin.textura?.(ctx, t, t, (k, a) => corDoToken(k, a))
}

function escreve(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  ang: number,
  px: number,
  p: Pincel,
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(ang)
  ctx.font = `700 ${Math.round(px)}px ${p.fonte}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (p.skin.borda) {
    ctx.lineWidth = Math.max(2, px * 0.08)
    ctx.strokeStyle = corDoToken(p.skin.borda, 0.7)
    ctx.strokeText(texto, 0, 0)
  }
  ctx.fillStyle = corDoToken(p.skin.numero)
  ctx.fillText(texto, 0, 0)
  ctx.restore()
}

function texturaDaFace(lados: number, rotulos: string[], uv: [number, number][], p: Pincel): CanvasTexture {
  const t = 128
  const cv = document.createElement('canvas')
  cv.width = t
  cv.height = t
  const ctx = cv.getContext('2d')
  if (ctx) {
    fundoDaFace(ctx, t, p)
    const px = t * (TAMANHO_DO_NUMERO[lados] ?? 0.3)
    if (lados === 4) {
      rotulos.forEach((r, i) => {
        const [s, v] = uv[i]!
        const dx = (s - 0.5) * t
        const dy = (0.5 - v) * t
        escreve(ctx, r, t / 2 + dx * 0.56, t / 2 + dy * 0.56, Math.atan2(dy, dx) + Math.PI / 2, px, p)
      })
    } else {
      escreve(ctx, rotulos[0] ?? '', t / 2, t / 2, 0, px, p)
    }
  }
  const tex = new CanvasTexture(cv)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function malhaDa(pc: Peca, s: number, p: Pincel): Mesh {
  const fator = pc.dado.lados === 4 ? 1.25 : 1
  const rotulos = rotulosDasFaces(pc)
  const geo = geometria(pc.forma, s * fator)
  const transp = p.skin.transparencia ?? 0
  pc.materiais = pc.forma.faces.map((ids, fi) => {
    const { uv } = uvDaFace(pc.forma.vertices, ids, pc.forma.normais[fi]!)
    return new MeshStandardMaterial({
      map: texturaDaFace(pc.dado.lados, rotulos[fi] ?? [], uv, p),
      roughness: p.skin.rugosidade,
      metalness: p.skin.metal,
      transparent: transp > 0,
      opacity: 1 - transp,
    })
  })
  const malha = new Mesh(geo, pc.materiais)
  malha.castShadow = true
  if (p.skin.borda) {
    const aresta = new LineSegments(
      new EdgesGeometry(geo, 1),
      new LineBasicMaterial({ color: numeroDoToken(p.skin.borda), transparent: true, opacity: 0.55 }),
    )
    malha.add(aresta)
  }
  return malha
}

function escudo(cena: Scene, a: Arena): void {
  const s = a.lado
  const geo = new PlaneGeometry(a.x1 - a.x0, s * 3.4)
  const m = new Mesh(
    geo,
    new MeshStandardMaterial({
      color: numeroDoToken('bg3'),
      transparent: true,
      opacity: 0.5,
      roughness: 0.6,
      metalness: 0.3,
    }),
  )
  m.position.set(0, s * 1.7, a.z1 - s * 0.4)
  m.add(new LineSegments(new EdgesGeometry(geo), new LineBasicMaterial({ color: numeroDoToken('line2') })))
  cena.add(m)
}

function luzes(cena: Scene, a: Arena, skin: SkinDado, claro: boolean): void {
  cena.add(new HemisphereLight(0xffffff, numeroDoToken('bg'), claro ? 1.6 : 1.25))
  const sol = new DirectionalLight(skin.luz ? numeroDoToken(skin.luz) : 0xffffff, 2.4)
  sol.position.set(6, 22, 10)
  sol.castShadow = true
  sol.shadow.mapSize.set(1024, 1024)
  const sc = sol.shadow.camera
  const raio = Math.max(a.x1, -a.z0, a.z1) + 6
  sc.left = -raio
  sc.right = raio
  sc.top = raio
  sc.bottom = -raio
  sc.near = 1
  sc.far = 80
  cena.add(sol)
  const chao = new Mesh(
    new PlaneGeometry(200, 200),
    new ShadowMaterial({ color: numeroDoToken(claro ? 'fg' : 'bg'), opacity: claro ? 0.22 : 0.55 }),
  )
  chao.rotation.x = -Math.PI / 2
  chao.receiveShadow = true
  cena.add(chao)
}

async function fonteDoDado(skin: SkinDado): Promise<string> {
  const f = skin.fonte ?? (getComputedStyle(document.documentElement).getPropertyValue('--disp').trim() || 'serif')
  await Promise.race([
    document.fonts.load(`700 48px ${f}`),
    new Promise((ok) => {
      setTimeout(ok, 300)
    }),
  ]).catch(() => undefined)
  return f
}

function destaca(pc: Peca): void {
  const { lados, valor, fora } = pc.dado
  for (const m of pc.materiais) {
    if (fora) {
      m.transparent = true
      m.opacity = 0.35
    } else if (valor === lados || valor === 1) {
      m.emissive.setHex(numeroDoToken(valor === 1 ? 'blood' : 'gold2'))
      m.emissiveIntensity = 0.35
    }
    m.needsUpdate = true
  }
}

function solta(cena: Scene): void {
  cena.traverse((o) => {
    if (o instanceof Mesh || o instanceof LineSegments) {
      o.geometry.dispose()
      const ms = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of ms) {
        if (m instanceof MeshStandardMaterial) m.map?.dispose()
      }
    }
  })
}

/* ---------- RODADA ---------- */

export async function rola(dados: Dado3D[], o: OpcoesDado3D): Promise<PontoNaTela | null> {
  atual?.cancela()
  const skin = manifestoAgora().dado
  const claro = esquemaClaro()
  const fonte = await fonteDoDado(skin)
  const { r, cv } = prepara()
  const cam = new PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200)
  cam.position.set(0, 26, 9)
  cam.lookAt(0, 0, 0)
  cam.updateMatrixWorld()
  const arena = arenaDa(cam)
  const { w, m, chao } = mundo(arena)
  const pecas = lanca(w, m, arena, dados)
  const { quadros, quiques } = simula(w, pecas, arena.lado, chao)
  const cena = new Scene()
  luzes(cena, arena, skin, claro)
  if (o.escudo) escudo(cena, arena)
  const pincel: Pincel = { skin, fonte, claro }
  for (const pc of pecas) {
    pc.malha = malhaDa(pc, arena.lado, pincel)
    cena.add(pc.malha)
  }
  return roda(r, cv, cena, cam, pecas, { quadros, quiques, extremo: o.extremo ?? 0 })
}

const projecao = new Vector3()

function naTela(cam: PerspectiveCamera, x: number, y: number, z: number): PontoNaTela {
  projecao.set(x, y, z).project(cam)
  return { x: ((projecao.x + 1) / 2) * innerWidth, y: ((1 - projecao.y) / 2) * innerHeight }
}

function quica(cam: PerspectiveCamera, q: Quique, quadro: Float32Array): void {
  const efeito = manifestoAgora().quique
  if (!efeito) return
  const k = q.i * 7
  const p = naTela(cam, quadro[k] ?? 0, 0, quadro[k + 2] ?? 0)
  rajada({ ...efeito, n: Math.max(3, Math.round(efeito.n * (0.4 + q.forca))) }, p)
}

function decisiva(pecas: Peca[], extremo: number): Peca | undefined {
  const dentro = pecas.filter((p) => !p.dado.fora)
  if (extremo > 0) return dentro.find((p) => p.dado.valor === p.dado.lados) ?? dentro[0]
  if (extremo < 0) return dentro.find((p) => p.dado.valor === 1) ?? dentro[0]
  return dentro[0]
}

function poe(pecas: Peca[], q: Float32Array): void {
  pecas.forEach((pc, i) => {
    const k = i * 7
    pc.malha?.position.set(q[k]!, q[k + 1]!, q[k + 2]!)
    pc.malha?.quaternion.set(q[k + 3]!, q[k + 4]!, q[k + 5]!, q[k + 6]!)
  })
}

type Filme = { quadros: Float32Array[]; quiques: Quique[]; extremo: number }

function roda(
  r: WebGLRenderer,
  cv: HTMLCanvasElement,
  cena: Scene,
  cam: PerspectiveCamera,
  pecas: Peca[],
  { quadros, quiques, extremo }: Filme,
): Promise<PontoNaTela | null> {
  return new Promise<PontoNaTela | null>((assentou) => {
    let proximo = 0
    let raf = 0
    let relogio: ReturnType<typeof setTimeout> | undefined
    let vivo = true
    const t0 = performance.now()
    const encerra = () => {
      if (!vivo) return
      vivo = false
      cancelAnimationFrame(raf)
      clearTimeout(relogio)
      cv.classList.remove('vivo')
      r.clear()
      solta(cena)
      if (atual === rodada) atual = null
      assentou(null)
    }
    const rodada: Rodada = { cancela: encerra }
    atual = rodada
    const sai = () => {
      if (!vivo) return
      const a = cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SAIDA, easing: 'ease-in', fill: 'forwards' })
      a.onfinish = encerra
    }
    const laco = () => {
      if (!vivo) return
      const n = Math.min(quadros.length - 1, Math.floor(((performance.now() - t0) / 1000) * 60))
      poe(pecas, quadros[n]!)
      r.render(cena, cam)
      while (proximo < quiques.length && quiques[proximo]!.n <= n) {
        quica(cam, quiques[proximo]!, quadros[quiques[proximo]!.n]!)
        proximo++
      }
      if (n < quadros.length - 1) {
        raf = requestAnimationFrame(laco)
        return
      }
      pecas.forEach(destaca)
      r.render(cena, cam)
      const alvo = decisiva(pecas, extremo)?.malha?.position
      assentou(alvo ? naTela(cam, alvo.x, alvo.y, alvo.z) : null)
      relogio = setTimeout(sai, ESPERA_FIM)
    }
    raf = requestAnimationFrame(laco)
  })
}
