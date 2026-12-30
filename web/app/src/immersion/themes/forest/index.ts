import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, Rotulos, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import { copaSeAbre, voltaATerra } from './cinema'
import sons from './sounds'
import { aviso, janela, tela, travessia } from './transitions'
import './theme.css'
import cursor from './cursor'

/* ---------- RAJADAS ---------- */

const FOLHAS_DOURADAS: Rajada = {
  n: 40,
  forma: 'folha',
  cores: ['gold2', 'ok', 'blood2'],
  velocidade: [140, 420],
  vida: [1, 1.8],
  tamanho: [2.5, 4.5],
  gravidade: 110,
  arrasto: 1.5,
}
const GALHOS: Rajada = {
  n: 22,
  forma: 'traco',
  cores: ['line2', 'fg3', 'warn'],
  velocidade: [90, 260],
  vida: [0.7, 1.3],
  tamanho: [2, 4],
  gravidade: 520,
  arrasto: 1.2,
}
const VENTANIA: Rajada = {
  n: 36,
  forma: 'folha',
  cores: ['blood', 'blood2', 'warn'],
  velocidade: [220, 420],
  vida: [1.2, 2],
  tamanho: [2.5, 4],
  gravidade: 40,
  arrasto: 0.8,
  direcao: 0.45,
  espalha: 0.6,
}
const VAGALUMES: Rajada = {
  n: 30,
  forma: 'ponto',
  cores: ['gold2', 'blood2', 'ok'],
  velocidade: [20, 90],
  vida: [1.6, 2.8],
  tamanho: [1.4, 2.6],
  gravidade: -30,
  arrasto: 0.9,
  brilho: true,
}
const BROTOS: Rajada = {
  n: 18,
  forma: 'folha',
  cores: ['ok', 'blood2'],
  velocidade: [40, 140],
  vida: [0.9, 1.6],
  tamanho: [2, 3.5],
  gravidade: -110,
  arrasto: 1.6,
  direcao: -Math.PI / 2,
  espalha: 1.4,
}
const FOLHAS_CAINDO: Rajada = {
  n: 10,
  forma: 'folha',
  cores: ['blood', 'warn', 'fg3'],
  velocidade: [60, 160],
  vida: [0.8, 1.4],
  tamanho: [2, 3.5],
  gravidade: 320,
  arrasto: 1.4,
}
const FLORADA: Rajada = {
  n: 70,
  forma: 'folha',
  cores: ['ok', 'blood2', 'gold2'],
  velocidade: [80, 320],
  vida: [1.2, 2.2],
  tamanho: [2.5, 4.5],
  gravidade: -50,
  arrasto: 1.3,
}
const POEIRA: Rajada = {
  n: 8,
  forma: 'folha',
  cores: ['blood2', 'ok', 'fg3'],
  velocidade: [20, 70],
  vida: [0.4, 0.8],
  tamanho: [1.5, 2.5],
  gravidade: 50,
  arrasto: 3,
}

/* ---------- PALAVRAS ---------- */

const rotulos: Rotulos = {
  get critico() {
    return t('A copa se abre')
  },
  get falha() {
    return t('Galho partido')
  },
  get combate() {
    return t('A mata se agita')
  },
  get vitoria() {
    return t('A mata se acalma')
  },
  get nivel() {
    return t('Novos ramos')
  },
  get queda() {
    return t('Volta à terra')
  },
  get descanso() {
    return t('Sombra e descanso')
  },
  get mensagem() {
    return t('Recado no vento')
  },
  get carregando() {
    return t('A semente brota')
  },
  get despertando() {
    return t('A floresta desperta')
  },
  get salvou() {
    return t('Guardado na casca')
  },
}

const valor = (d: { valor?: number }, nome: string) => (d.valor === undefined ? nome : nome + ' · ' + d.valor)

/* ---------- DADO ---------- */

const dado: SkinDado = {
  corpo: 'blood-dim',
  corpo2: 'blood',
  numero: 'fg',
  borda: 'blood2',
  rugosidade: 0.85,
  metal: 0,
  brilho: 0.15,
  luz: 'gold2',
  textura(ctx, w, h, cor) {
    ctx.lineWidth = Math.max(1, w / 160)
    for (let i = 0; i < 14; i++) {
      const x0 = (i / 14) * w + (i % 3) * 2
      ctx.strokeStyle = cor(i % 2 ? 'bg' : 'blood-dim', 0.35)
      ctx.beginPath()
      ctx.moveTo(x0, 0)
      for (let y = 0; y <= h; y += h / 12) ctx.lineTo(x0 + Math.sin((y / h) * 9 + i) * w * 0.012, y)
      ctx.stroke()
    }
    ctx.fillStyle = cor('blood2', 0.18)
    for (let i = 0; i < 40; i++) {
      const x = (((i * 37) % 100) / 100) * w
      const y = (((i * 61) % 100) / 100) * h
      ctx.beginPath()
      ctx.arc(x, y, ((1 + (i % 3)) * w) / 256, 0, Math.PI * 2)
      ctx.fill()
    }
  },
}

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'floresta',
  materia: 'casca',
  revela: 'entalhe',
  movimento: {
    entra: [0.22, 0.8, 0.32, 1],
    sai: [0.45, 0.05, 0.55, 0.95],
    enfase: [0.34, 1.32, 0.64, 1],
    micro: 0.18,
    base: 0.36,
    painel: 0.5,
    cinema: 2.6,
    mola: { stiffness: 170, damping: 21, mass: 1.1 },
  },
  ambiente,
  transicoes: { tela, janela, aviso, travessia },
  cursor,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:critico': {
      som: 'max',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: FOLHAS_DOURADAS,
      banner: (d) => ({ titulo: rotulos.critico, sub: valor(d, t('Crítico')), ms: 1500 }),
      cinema: (palco, d, kit) => copaSeAbre(palco, d, kit, rotulos.critico),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'warn', forca: 0.3 },
      tremor: 4,
      rajada: GALHOS,
      banner: (d) => ({ titulo: rotulos.falha, sub: valor(d, t('Falha')), ms: 1500 }),
    },
    'dado:rolou': { som: 'cai' },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'warn', forca: 0.3 },
      tremor: 4,
      abafa: 2400,
      rajada: VENTANIA,
      onde: 'topo',
      banner: () => ({ titulo: rotulos.combate, sub: t('Combate'), ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: VAGALUMES,
      onde: 'base',
      banner: () => ({ titulo: rotulos.vitoria, sub: t('Fim do combate'), ms: 1700 }),
    },
    dano: { som: 'dano', flash: { cor: 'warn', forca: 0.3 }, tremor: 4, rajada: FOLHAS_CAINDO },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: BROTOS },
    buff: { som: 'cura', rajada: { ...BROTOS, n: 12, cores: ['gold2', 'ok'] } },
    debuff: { som: 'dano', rajada: { ...FOLHAS_CAINDO, n: 9, cores: ['warn', 'fg3'] } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.3 },
      rajada: FLORADA,
      banner: (d) => ({
        titulo: rotulos.nivel,
        sub: d.quem ? t('{{quem}} subiu de nível', { quem: d.quem }) : t('Subiu de nível'),
        ms: 2600,
      }),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem ?? rotulos.queda, sub: d.texto ?? '', solene: true, ms: 3600 }),
      cinema: (palco, d, kit) => voltaATerra(palco, d, kit, rotulos.queda),
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      rajada: { ...VAGALUMES, n: 16 },
      onde: 'base',
      banner: () => ({ titulo: rotulos.descanso, sub: t('Descanso'), ms: 2600 }),
    },
    mensagem: {
      som: 'mensagem',
      banner: (d) => (d.texto ? { titulo: d.texto, sub: rotulos.mensagem, classe: 'mensagem', ms: 7000 } : null),
    },
    revela: { som: 'revela' },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min' },
  },
  rotulos,
  get dicas() {
    return [
      t('Ctrl+K ou / abre a busca da campanha, como uma trilha aberta no meio da mata.'),
      t('Tirou algo sem querer? Ctrl+Z desfaz logo depois, enquanto o aviso ainda está na tela.'),
      t('No mapa, R mede a distância e I marca um ponto para a mesa ver.'),
      t('O ? ao lado do título de cada aba abre o tour daquela parte.'),
      t('Arraste pelas três barrinhas para mudar a ordem das listas.'),
      t('Em Configurações › Imersão dá para deixar tudo mais calmo, ou parado.'),
      t('O mestre pode levar a visão de todos até um ponto do mapa.'),
      t('Dentro de uma campanha, a Aparência deixa você escolher um tema só para ela.'),
      t('O F5 reabre a tela onde você estava.'),
    ]
  },
  get vazio() {
    return [
      t('Só folhas secas por aqui.'),
      t('Nenhuma trilha foi aberta ainda.'),
      t('A clareira está vazia.'),
      t('Nada brotou neste canto.'),
      t('O musgo cobre um espaço sem nada.'),
      t('Nem um vagalume por aqui.'),
    ]
  },
  get prologo() {
    return t('Entre sob as copas, onde os vagalumes guardam as histórias antigas.')
  },
  dado,
  quique: {
    n: 8,
    forma: 'folha',
    cores: ['ok', 'gold'],
    velocidade: [60, 150],
    vida: [0.6, 1.1],
    tamanho: [4, 7],
    gravidade: 160,
    arrasto: 1.6,
    espalha: 2.6,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg', alfa: 0.96, velocidade: 0.7, borda: 1.4 },
    poeira: POEIRA,
    rastro: { cor: 'blood2', largura: 3, ms: 600 },
    ping: { cor: 'ok', aneis: 3, ms: 1500 },
    aura: { cor: 'blood2', pulso: 2.2 },
  },
}

export default manifesto
