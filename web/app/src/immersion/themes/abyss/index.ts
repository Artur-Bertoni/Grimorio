import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rotulos, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import cursor from './cursor'
import { descida, olho } from './cinema'
import { BOLHAS, CURA, ESPOROS, LODO } from './particles'
import { sons } from './sounds'
import { aviso, janela, tela, travessia } from './transitions'
import './theme.css'

/* ---------- PALAVRAS ---------- */

const ROTULOS: Rotulos = {
  get critico() {
    return t('Luz no abismo')
  },
  get falha() {
    return t('A pressão vence')
  },
  get combate() {
    return t('Algo se move')
  },
  get vitoria() {
    return t('As águas se acalmam')
  },
  get nivel() {
    return t('Mais fundo')
  },
  get queda() {
    return t('Afundou')
  },
  get descanso() {
    return t('Maré mansa')
  },
  get mensagem() {
    return t('Sinal do fundo')
  },
  get carregando() {
    return t('Descendo')
  },
  get despertando() {
    return t('Subindo das profundezas')
  },
  get salvou() {
    return t('Lacrado')
  },
}

const valor = (v?: number) => (v === undefined ? '' : String(v))

/* ---------- DADO ---------- */

const dado: SkinDado = {
  corpo: 'bg3',
  corpo2: 'blood-dim',
  numero: 'blood2',
  borda: 'blood',
  rugosidade: 0.28,
  metal: 0.15,
  brilho: 0.6,
  transparencia: 0.25,
  luz: 'blood2',
  textura(ctx, w, h, cor) {
    ctx.lineCap = 'round'
    ctx.strokeStyle = cor('blood2', 0.18)
    ctx.lineWidth = Math.max(1, w / 160)
    for (let k = 0; k < 5; k++) {
      const y0 = ((k + 0.5) / 5) * h
      ctx.beginPath()
      for (let i = 0; i <= 24; i++) {
        const x = (i / 24) * w
        ctx.lineTo(x, y0 + Math.sin((i / 24) * Math.PI * 4 + k * 1.3) * h * 0.04)
      }
      ctx.stroke()
    }
    for (let k = 0; k < 14; k++) {
      const x = Math.random() * w
      const y = Math.random() * h
      const r = (0.004 + Math.random() * 0.01) * w
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3)
      g.addColorStop(0, cor('blood2', 0.6))
      g.addColorStop(1, cor('blood2', 0))
      ctx.fillStyle = g
      ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6)
    }
  },
}

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'abismo',
  materia: 'aguaprofunda',
  revela: 'emerge',
  ambiente,
  cursor,
  movimento: {
    entra: [0.1, 0.82, 0.12, 1],
    sai: [0.55, 0, 0.8, 0.45],
    enfase: [0.16, 0.9, 0.24, 1],
    micro: 0.2,
    base: 0.42,
    painel: 0.56,
    cinema: 3.2,
    mola: { stiffness: 120, damping: 24, mass: 1.5 },
  },
  transicoes: { tela, janela, aviso, travessia },
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:critico': {
      som: 'max',
      flash: { cor: 'blood2', forca: 0.45 },
      rajada: ESPOROS,
      banner: (d) => ({ titulo: ROTULOS.critico, sub: valor(d.valor), ms: 1600 }),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood-dim', forca: 0.5 },
      tremor: 5,
      rajada: BOLHAS,
      banner: (d) => ({ titulo: ROTULOS.falha, sub: valor(d.valor), ms: 1600 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
      cinema: (palco, d, kit) => descida(palco, d, kit),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      abafa: 2600,
      banner: () => ({ titulo: ROTULOS.combate, ms: 1800 }),
      cinema: (palco, _d, kit) => olho(palco, ROTULOS.combate, kit),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: CURA,
      banner: () => ({ titulo: ROTULOS.vitoria, ms: 1800 }),
    },
    dano: { som: 'dano', flash: { cor: 'blood-dim', forca: 0.4 }, tremor: 4, rajada: { ...BOLHAS, n: 12 } },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.22 }, rajada: CURA },
    buff: { som: 'cura', rajada: { ...ESPOROS, n: 18, cores: ['blood2', 'ok'] } },
    debuff: { som: 'dano', rajada: LODO },
    nivel: {
      som: 'nivel',
      flash: { cor: 'blood2', forca: 0.35 },
      rajada: { ...ESPOROS, n: 80, gravidade: -90 },
      onde: 'base',
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2600 }),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem ?? ROTULOS.queda, sub: d.texto ?? '', solene: true, ms: 3600 }),
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      rajada: { ...BOLHAS, n: 10, velocidade: [20, 60] },
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.descanso, ms: 2600 }),
    },
    mensagem: {
      som: 'mensagem',
      banner: (d) => (d.texto ? { titulo: d.texto, sub: ROTULOS.mensagem, classe: 'mensagem', ms: 7000 } : null),
    },
    revela: { som: 'revela', rajada: { ...ESPOROS, n: 14 } },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min' },
  },
  rotulos: ROTULOS,
  get dicas() {
    return [
      t('Ctrl+K ou / abre a busca e sonda a campanha inteira.'),
      t('Ctrl+Z desfaz a última remoção enquanto o aviso ainda boia na tela.'),
      t('Esc fecha a janela de cima e traz você de volta à tona.'),
      t('No mapa, R mede a distância e I lança um ping para a mesa.'),
      t('Arraste pelas três barrinhas para mudar a ordem de uma lista.'),
      t('Cada bloco tem o próprio lápis: edite no lugar, sem abrir janela.'),
      t('No leitor de PDF, as setas do teclado viram as páginas.'),
      t('O mestre pode levar a visão de todos até um ponto do mapa.'),
      t('Em Configurações › Imersão você decide o quanto o abismo se mexe.'),
    ]
  },
  get vazio() {
    return [
      t('Só água escura por aqui.'),
      t('O sonar não encontrou nada.'),
      t('Nenhum eco volta deste fundo.'),
      t('Nem um peixe passa por aqui.'),
      t('Areia e silêncio, nada mais.'),
      t('Este fundo ainda está vazio.'),
    ]
  },
  get prologo() {
    return t('Desça devagar: lá embaixo, algo já sabe o seu nome.')
  },
  dado,
  quique: {
    n: 9,
    forma: 'bolha',
    cores: ['fg2', 'gold'],
    velocidade: [40, 120],
    vida: [0.6, 1.1],
    tamanho: [2, 5],
    gravidade: -120,
    espalha: 1.6,
  },
  mapa: {
    nevoa: { forma: 'escuridao', tinta: 'bg', alfa: 1, velocidade: 0.5, borda: 1.4 },
    poeira: {
      n: 10,
      forma: 'bolha',
      cores: ['blood2', 'fg3'],
      velocidade: [20, 60],
      vida: [0.6, 1.1],
      tamanho: [1.5, 3.5],
      gravidade: -80,
      arrasto: 2.5,
    },
    rastro: { cor: 'blood2', largura: 3, ms: 900 },
    ping: { cor: 'blood2', aneis: 4, ms: 2000 },
    aura: { cor: 'blood2', pulso: 2.6 },
  },
}

export default manifesto
