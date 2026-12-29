export type Raio = { raio: number; espessura: number }
export type FilmeDaMoeda = { quadros: Float32Array[]; quiques: { n: number; forca: number }[] }
export type Lancamento = {
  de: [number, number, number]
  para: [number, number]
  lado: number
  valor: number
  voltas: number
  giro: number
}

const VOO = 40
const NO_CANTO = 46
const QUEDA = 20
const ASSENTA = 14

export function medidasDaMoeda(lado: number): Raio {
  return { raio: lado * 1.05, espessura: lado * 0.2 }
}

function quaternion(psi: number, teta: number): [number, number, number, number] {
  const sy = Math.sin(psi / 2)
  const cy = Math.cos(psi / 2)
  const sx = Math.sin(teta / 2)
  const cx = Math.cos(teta / 2)
  return [cy * sx, sy * cx, -sy * sx, cy * cx]
}

const saida = (u: number): number => 1 - (1 - u) * (1 - u)

export function filmeDaMoeda(l: Lancamento): FilmeDaMoeda {
  const { raio, espessura } = medidasDaMoeda(l.lado)
  const quadros: Float32Array[] = []
  const k = Math.max(2, Math.round(l.voltas))
  const tetaDoCanto = Math.PI / 2 + Math.PI * k
  const sinal = (k % 2 === 0) === (l.valor === 1) ? -1 : 1
  const pico = l.lado * 7
  let psi = l.giro
  const quadro = (x: number, y: number, z: number, teta: number) => {
    const q = quaternion(psi, teta)
    quadros.push(new Float32Array([x, y, z, ...q]))
  }
  const altura = (fi: number) => raio * Math.cos(fi) + (espessura / 2) * Math.sin(fi)
  const [x0, y0, z0] = l.de
  const [xa, za] = l.para

  for (let n = 0; n <= VOO; n++) {
    const u = n / VOO
    const e = saida(u)
    const y = y0 * (1 - u) + raio * u + pico * 4 * u * (1 - u)
    quadro(x0 + (xa - x0) * e, y, z0 + (za - z0) * e, tetaDoCanto * saida(u))
  }
  for (let n = 1; n <= NO_CANTO; n++) {
    const u = n / NO_CANTO
    psi += (20 - 14 * u) / 60
    const fi = 0.2 * u * u
    quadro(xa, altura(fi), za, tetaDoCanto + sinal * fi)
  }
  for (let n = 1; n <= QUEDA; n++) {
    const u = n / QUEDA
    psi += (6 - 4 * u) / 60
    const fi = 0.2 + (Math.PI / 2 - 0.2) * u * u
    quadro(xa, altura(fi), za, tetaDoCanto + sinal * fi)
  }
  for (let n = 1; n <= ASSENTA; n++) {
    const u = n / ASSENTA
    psi += (2 * (1 - u)) / 60
    const pulo = l.lado * 0.14 * Math.sin(Math.PI * u) * (1 - u)
    quadro(xa, espessura / 2 + pulo, za, tetaDoCanto + (sinal * Math.PI) / 2)
  }
  return {
    quadros,
    quiques: [
      { n: VOO, forca: 0.55 },
      { n: VOO + NO_CANTO + QUEDA, forca: 0.8 },
    ],
  }
}

export function faceDeCima(q: ArrayLike<number>): 1 | 2 {
  const [x, , z] = [q[3] ?? 0, q[4] ?? 0, q[5] ?? 0]
  const yy = 1 - 2 * (x * x + z * z)
  return yy >= 0 ? 1 : 2
}
