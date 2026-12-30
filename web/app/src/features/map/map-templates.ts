import { t } from '@/shared/i18n/i18n'
import { arena } from './templates/arena'
import { acampamento } from './templates/camp'
import { castelo } from './templates/castle'
import { caverna } from './templates/cave'
import { rua } from './templates/city-block'
import { masmorra } from './templates/dungeon'
import { fazenda } from './templates/farm'
import { hospital } from './templates/hospital'
import { mansao } from './templates/house'
import { type Planta, type Sorteio, sorteio, U } from './templates/plan'
import { estrada } from './templates/road'
import { navio } from './templates/ship'
import { nave } from './templates/spaceship'
import { estacao } from './templates/station'
import { taverna } from './templates/tavern'
import { vila } from './templates/village'

/* ---------- CATALOGO ---------- */

export const CASA_MOLDE = U

export type Molde = { id: string; nome: string; estilos: string[]; desc: string; gera: (r: Sorteio) => Planta }

export const MOLDES: Molde[] = [
  {
    id: 'masmorra',
    get nome() {
      return t('Masmorra')
    },
    estilos: ['fantasia'],
    get desc() {
      return t('Salas e corredores na rocha, portas, armadilhas e a sala do chefe.')
    },
    gera: masmorra,
  },
  {
    id: 'taverna',
    get nome() {
      return t('Taverna')
    },
    estilos: ['fantasia'],
    get desc() {
      return t('Salão com mesas, balcão e lareira, cozinha e despensa com alçapão.')
    },
    gera: taverna,
  },
  {
    id: 'vila',
    get nome() {
      return t('Vila')
    },
    estilos: ['fantasia'],
    get desc() {
      return t('Praça com poço e feira, casas, ferreiro e templo, ruas de terra.')
    },
    gera: vila,
  },
  {
    id: 'caverna',
    get nome() {
      return t('Caverna ou mina')
    },
    estilos: ['fantasia'],
    get desc() {
      return t('Galerias irregulares, rio subterrâneo e o covil no fundo.')
    },
    gera: caverna,
  },
  {
    id: 'castelo',
    get nome() {
      return t('Salão do trono')
    },
    estilos: ['fantasia'],
    get desc() {
      return t('Trono no estrado, colunas, guarda, arsenal, biblioteca e capela.')
    },
    gera: castelo,
  },
  {
    id: 'estrada',
    get nome() {
      return t('Emboscada na estrada')
    },
    estilos: ['fantasia', 'moderno'],
    get desc() {
      return t('Estrada na mata, carroça tombada e bandidos atrás das árvores.')
    },
    gera: estrada,
  },
  {
    id: 'acampamento',
    get nome() {
      return t('Acampamento')
    },
    estilos: ['fantasia'],
    get desc() {
      return t('Fogueira, barracas, cavalos e sentinelas numa clareira.')
    },
    gera: acampamento,
  },
  {
    id: 'navio',
    get nome() {
      return t('Navio')
    },
    estilos: ['fantasia'],
    get desc() {
      return t('Convés com mastros e canhões, cabine do capitão e porão. Às vezes atracado.')
    },
    gera: navio,
  },
  {
    id: 'mansao',
    get nome() {
      return t('Casa ou mansão')
    },
    estilos: ['moderno'],
    get desc() {
      return t('Cômodos mobiliados, jardim cercado e uma escada para o porão.')
    },
    gera: mansao,
  },
  {
    id: 'fazenda',
    get nome() {
      return t('Fazenda')
    },
    estilos: ['moderno', 'fantasia'],
    get desc() {
      return t('Casa, celeiro, curral, plantação e o que se esconde no milharal.')
    },
    gera: fazenda,
  },
  {
    id: 'hospital',
    get nome() {
      return t('Hospital ou laboratório')
    },
    estilos: ['moderno', 'scifi'],
    get desc() {
      return t('Corredor longo, alas, cirurgia, portas trancadas e estacionamento.')
    },
    gera: hospital,
  },
  {
    id: 'rua',
    get nome() {
      return t('Quarteirão')
    },
    estilos: ['moderno'],
    get desc() {
      return t('Cruzamento com carros, lojas, bar, beco e postes.')
    },
    gera: rua,
  },
  {
    id: 'nave',
    get nome() {
      return t('Nave espacial')
    },
    estilos: ['scifi'],
    get desc() {
      return t('Ponte, corredor central, engenharia, carga e câmara de descompressão.')
    },
    gera: nave,
  },
  {
    id: 'base',
    get nome() {
      return t('Estação ou base')
    },
    estilos: ['scifi'],
    get desc() {
      return t('Módulos ligados por túneis, hangar, controle e gerador.')
    },
    gera: estacao,
  },
  {
    id: 'arena',
    get nome() {
      return t('Arena')
    },
    estilos: ['fantasia', 'moderno', 'scifi'],
    get desc() {
      return t('Areia, coberturas espelhadas e dois portões. Combate em qualquer sistema.')
    },
    gera: arena,
  },
]

export const FILTROS = (): [string, string][] => [
  ['todos', t('Todos')],
  ['fantasia', t('Fantasia')],
  ['moderno', t('Moderno')],
  ['scifi', t('Ficção científica')],
]

export function gera(m: Molde, semente: number): Planta {
  const p = m.gera(sorteio(semente))
  p.semente = semente
  return p
}
