import { describe, expect, it } from 'vitest'
import { VOZ_PADRAO } from './default'
import {
  CONTORNOS,
  contornoDe,
  DUR_MAX,
  DUR_MIN,
  ehMomentoDoMurmurio,
  escolheVogal,
  extremosDoPlano,
  MAX_VOZES,
  MOMENTOS_DO_MURMURIO,
  PISO_HZ,
  planeja,
  TETO_HZ,
  vogaisDe,
  type VozMurmurio,
} from './murmur-plan'

const modulos = import.meta.glob<{ default: VozMurmurio }>('./themes/*/murmur.ts', { eager: true })
const VOZES: [string, VozMurmurio][] = [
  ['padrao', VOZ_PADRAO],
  ...Object.entries(modulos).map(([k, m]): [string, VozMurmurio] => [k, m.default]),
]

function semente(n: number): () => number {
  let x = n >>> 0 || 1
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0
    return x / 4294967296
  }
}

describe('murmurio: contornos', () => {
  it('cobre os oito momentos e nada mais', () => {
    expect(Object.keys(CONTORNOS).sort()).toEqual([...MOMENTOS_DO_MURMURIO].sort())
    expect(ehMomentoDoMurmurio('mensagem')).toBe(false)
    expect(ehMomentoDoMurmurio('combate')).toBe(true)
    expect(ehMomentoDoMurmurio(undefined)).toBe(false)
  })

  it('cada contorno tem um tempo por grau', () => {
    for (const m of MOMENTOS_DO_MURMURIO) expect(CONTORNOS[m].graus).toHaveLength(CONTORNOS[m].tempos.length)
  })

  it('o critico sobe e a falha desce', () => {
    const c = CONTORNOS.critico
    const f = CONTORNOS.falha
    expect(c.graus.at(-1)).toBeGreaterThan(c.graus[0] ?? 0)
    expect(f.graus.at(-1)).toBeLessThan(f.graus[0] ?? 0)
    expect(c.cor).toBe(1)
    expect(f.cor).toBe(-1)
  })

  it('o descanso e a queda soam mais baixo e mais devagar que o combate', () => {
    for (const calmo of [CONTORNOS.descanso, CONTORNOS.queda]) {
      expect(calmo.vol).toBeLessThan(CONTORNOS.combate.vol)
      expect(calmo.ritmo).toBeGreaterThan(CONTORNOS.combate.ritmo)
    }
  })

  it('o tema troca só o que define', () => {
    const v: VozMurmurio = { ...VOZ_PADRAO, contornos: { critico: { graus: [0, 7], tempos: [1, 2] } } }
    const c = contornoDe(v, 'critico')
    expect(c.graus).toEqual([0, 7])
    expect(c.vol).toBe(CONTORNOS.critico.vol)
    expect(contornoDe(v, 'falha')).toEqual(CONTORNOS.falha)
  })
})

describe('murmurio: vogais', () => {
  it('ignora letra que não é vogal e nunca fica vazio', () => {
    expect(vogaisDe('axz-o')).toEqual(['a', 'o'])
    expect(vogaisDe('')).toEqual(['a', 'o'])
  })

  it('o claro pede vogal aberta, o escuro fechada, e não repete a anterior', () => {
    const l = vogaisDe('aeiou')
    const s = semente(7)
    for (let k = 0; k < 40; k++) {
      expect(['a', 'e', 'i']).toContain(escolheVogal(l, 1, null, s))
      expect(['o', 'u']).toContain(escolheVogal(l, -1, null, s))
      expect(escolheVogal(l, 0, 'a', s)).not.toBe('a')
    }
  })

  it('sem vogal da cor pedida, usa a paleta inteira', () => {
    expect(escolheVogal(vogaisDe('mu'), 1, null, semente(3))).toMatch(/[mu]/)
  })
})

describe('murmurio: plano', () => {
  it('a mesma semente dá a mesma fala', () => {
    expect(planeja(VOZ_PADRAO, 'nivel', semente(42))).toEqual(planeja(VOZ_PADRAO, 'nivel', semente(42)))
  })

  it('as sílabas de cada voz vêm em ordem e somam a duração', () => {
    const p = planeja(VOZ_PADRAO, 'combate', semente(5))
    for (const v of p.vozes) {
      let t = 0
      for (const s of v.silabas) {
        expect(s.ini).toBeCloseTo(t, 6)
        t += s.dur
      }
      expect(t).toBeCloseTo(p.dur, 6)
    }
  })

  it('a multidão fala solta: mais sílabas e vogais próprias por voz', () => {
    const solta: VozMurmurio = { ...VOZ_PADRAO, naipes: [0, 3, -3], folga: 0.9 }
    const p = planeja(solta, 'sessao', semente(11))
    const coro = planeja({ ...solta, folga: 0.1 }, 'sessao', semente(11))
    expect(p.vozes[0]?.silabas.length).toBeGreaterThan(coro.vozes[0]?.silabas.length ?? 0)
    const seqs = coro.vozes.map((v) => v.silabas.map((s) => s.vogal).join(''))
    expect(new Set(seqs).size).toBe(1)
  })

  it('as vozes se abrem no estéreo dentro de -1 e 1', () => {
    const p = planeja({ ...VOZ_PADRAO, naipes: [0, 0, 0, 0], largura: 1.4 }, 'critico', semente(2))
    for (const v of p.vozes) expect(Math.abs(v.pan)).toBeLessThanOrEqual(1)
    expect(p.vozes[0]?.pan).toBeLessThan(0)
    expect(p.vozes.at(-1)?.pan).toBeGreaterThan(0)
  })
})

describe.each(VOZES)('murmurio do tema %s', (_nome, voz) => {
  it('cabe nos limites de voz, sala e volume', () => {
    expect(voz.naipes.length).toBeGreaterThan(0)
    expect(voz.naipes.length).toBeLessThanOrEqual(MAX_VOZES)
    expect(voz.volume).toBeGreaterThan(0)
    expect(voz.volume).toBeLessThanOrEqual(1.2)
    expect(voz.sala.mistura).toBeLessThanOrEqual(0.7)
    expect(voz.sala.dur).toBeLessThanOrEqual(4)
    if (voz.banda) expect(voz.banda[0]).toBeLessThan(voz.banda[1])
    expect(vogaisDe(voz.vogais)).toHaveLength([...voz.vogais].length)
  })

  it.each(MOMENTOS_DO_MURMURIO)('%s dura de 0,8 a 2 s, sem grave abaixo de 40 Hz nem formante acima do teto', (m) => {
    for (const n of [1, 2, 3, 4, 5]) {
      const p = planeja(voz, m, semente(n * 97))
      expect(p.dur).toBeGreaterThanOrEqual(DUR_MIN)
      expect(p.dur).toBeLessThanOrEqual(DUR_MAX)
      for (const v of p.vozes) expect(v.atraso + p.dur).toBeLessThanOrEqual(DUR_MAX + 0.16)
      const x = extremosDoPlano(voz, p)
      if (voz.fonte !== 'sopro') expect(x.grave).toBeGreaterThanOrEqual(PISO_HZ)
      expect(x.agudo).toBeLessThan(2000)
      expect(x.formante).toBeLessThanOrEqual(TETO_HZ)
    }
  })
})

it('os dezesseis temas têm voz', () => {
  expect(Object.keys(modulos)).toHaveLength(16)
})
