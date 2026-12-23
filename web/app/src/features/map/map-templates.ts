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
    nome: 'Masmorra',
    estilos: ['fantasia'],
    desc: 'Salas e corredores na rocha, portas, armadilhas e a sala do chefe.',
    gera: masmorra,
  },
  {
    id: 'taverna',
    nome: 'Taverna',
    estilos: ['fantasia'],
    desc: 'Salão com mesas, balcão e lareira, cozinha e despensa com alçapão.',
    gera: taverna,
  },
  {
    id: 'vila',
    nome: 'Vila',
    estilos: ['fantasia'],
    desc: 'Praça com poço e feira, casas, ferreiro e templo, ruas de terra.',
    gera: vila,
  },
  {
    id: 'caverna',
    nome: 'Caverna ou mina',
    estilos: ['fantasia'],
    desc: 'Galerias irregulares, rio subterrâneo e o covil no fundo.',
    gera: caverna,
  },
  {
    id: 'castelo',
    nome: 'Salão do trono',
    estilos: ['fantasia'],
    desc: 'Trono no estrado, colunas, guarda, arsenal, biblioteca e capela.',
    gera: castelo,
  },
  {
    id: 'estrada',
    nome: 'Emboscada na estrada',
    estilos: ['fantasia', 'moderno'],
    desc: 'Estrada na mata, carroça tombada e bandidos atrás das árvores.',
    gera: estrada,
  },
  {
    id: 'acampamento',
    nome: 'Acampamento',
    estilos: ['fantasia'],
    desc: 'Fogueira, barracas, cavalos e sentinelas numa clareira.',
    gera: acampamento,
  },
  {
    id: 'navio',
    nome: 'Navio',
    estilos: ['fantasia'],
    desc: 'Convés com mastros e canhões, cabine do capitão e porão. Às vezes atracado.',
    gera: navio,
  },
  {
    id: 'mansao',
    nome: 'Casa ou mansão',
    estilos: ['moderno'],
    desc: 'Cômodos mobiliados, jardim cercado e uma escada para o porão.',
    gera: mansao,
  },
  {
    id: 'fazenda',
    nome: 'Fazenda',
    estilos: ['moderno', 'fantasia'],
    desc: 'Casa, celeiro, curral, plantação e o que se esconde no milharal.',
    gera: fazenda,
  },
  {
    id: 'hospital',
    nome: 'Hospital ou laboratório',
    estilos: ['moderno', 'scifi'],
    desc: 'Corredor longo, alas, cirurgia, portas trancadas e estacionamento.',
    gera: hospital,
  },
  {
    id: 'rua',
    nome: 'Quarteirão',
    estilos: ['moderno'],
    desc: 'Cruzamento com carros, lojas, bar, beco e postes.',
    gera: rua,
  },
  {
    id: 'nave',
    nome: 'Nave espacial',
    estilos: ['scifi'],
    desc: 'Ponte, corredor central, engenharia, carga e câmara de descompressão.',
    gera: nave,
  },
  {
    id: 'base',
    nome: 'Estação ou base',
    estilos: ['scifi'],
    desc: 'Módulos ligados por túneis, hangar, controle e gerador.',
    gera: estacao,
  },
  {
    id: 'arena',
    nome: 'Arena',
    estilos: ['fantasia', 'moderno', 'scifi'],
    desc: 'Areia, coberturas espelhadas e dois portões. Combate em qualquer sistema.',
    gera: arena,
  },
]

export const FILTROS: [string, string][] = [
  ['todos', 'Todos'],
  ['fantasia', 'Fantasia'],
  ['moderno', 'Moderno'],
  ['scifi', 'Ficção científica'],
]

export function gera(m: Molde, semente: number): Planta {
  const p = m.gera(sorteio(semente))
  p.semente = semente
  return p
}
