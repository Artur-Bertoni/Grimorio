import { cena, deQuem, doValor, peca } from '@/immersion/kit/stage'
import type { Rajada } from '@/immersion/types'
import { aqueceEscultura, esculpe } from '@/immersion/kit/sculpt'
import { CAVEIRA, REI } from './sculpture'
import { caveira, COROA } from './skull'

aqueceEscultura(CAVEIRA, REI)

const OSSOS: Rajada = {
  n: 34,
  forma: 'cinza',
  cores: ['gold', 'gold2', 'blood2'],
  velocidade: [140, 420],
  vida: [0.7, 1.4],
  tamanho: [2, 5],
  gravidade: 360,
  arrasto: 1.2,
  espalha: 2.2,
}

export const critico = (rotulo: string) =>
  cena({
    nome: 'caveira',
    rotulo,
    sub: doValor,
    figura(f) {
      if (!esculpe(f, CAVEIRA)) peca(f, 'sk-caixa', caveira())
    },
    entrada: 'dado',
    auge: { em: 0.42, som: 'max', cor: 'blood2', rajada: OSSOS, revela: 'entalhe' },
  })

export const nivel = (rotulo: string) =>
  cena({
    nome: 'rei',
    rotulo,
    sub: deQuem,
    figura(f) {
      if (!esculpe(f, REI)) peca(f, 'sk-caixa', caveira(COROA))
    },
    entrada: 'dado',
    auge: {
      em: 0.44,
      som: 'nivel',
      cor: 'gold2',
      rajada: { ...OSSOS, forma: 'brasa', gravidade: -90, brilho: true },
      onde: 'base',
      revela: 'entalhe',
    },
  })
