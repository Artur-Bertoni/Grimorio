import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { DadosEvento, Manifesto, Rajada, Rotulos } from '@/immersion/types'
import ambiente from './ambient'
import cursor from './cursor'
import { contagem, obito } from './cinema'
import { sons } from './sounds'
import { aviso, janela, tela, travessia } from './transitions'
import './theme.css'

/* ---------- PALAVRAS ---------- */

const ROTULOS: Rotulos = {
  get critico() {
    return t('Na mosca')
  },
  get falha() {
    return t('Beco sem saída')
  },
  get combate() {
    return t('Confronto')
  },
  get vitoria() {
    return t('A poeira baixou')
  },
  get nivel() {
    return t('Mais calejado')
  },
  get queda() {
    return t('Fora de cena')
  },
  get descanso() {
    return t('Pausa para o café')
  },
  get mensagem() {
    return t('Bilhete')
  },
  get carregando() {
    return t('Revelando o filme')
  },
  get despertando() {
    return t('Acendendo as luzes do escritório')
  },
  get salvou() {
    return t('Arquivado')
  },
}

const valor = (d: DadosEvento) => (d.valor === undefined ? '' : String(d.valor))

/* ---------- RAJADAS ---------- */

const FAISCAS: Rajada = {
  n: 26,
  forma: 'faisca',
  cores: ['gold2', 'gold'],
  velocidade: [140, 380],
  vida: [0.35, 0.8],
  tamanho: [1.5, 3],
  gravidade: 420,
  arrasto: 2.2,
  espalha: 1.6,
}
const CINZAS: Rajada = {
  n: 22,
  forma: 'cinza',
  cores: ['fg3', 'line2'],
  velocidade: [30, 120],
  vida: [1.2, 2.2],
  tamanho: [1.5, 3.5],
  gravidade: 70,
  arrasto: 1.8,
}
const FUMO: Rajada = {
  n: 14,
  forma: 'fumaca',
  cores: ['fg3', 'fg2'],
  velocidade: [20, 60],
  vida: [1.6, 2.8],
  tamanho: [8, 16],
  gravidade: -40,
  arrasto: 1.2,
  espalha: 1.2,
}
const BRASA: Rajada = {
  n: 18,
  forma: 'ponto',
  cores: ['gold2', 'fg2'],
  velocidade: [20, 80],
  vida: [1, 1.8],
  tamanho: [1.2, 2.4],
  gravidade: -50,
  arrasto: 1.6,
}
const RECORTES: Rajada = {
  n: 28,
  forma: 'papel',
  cores: ['fg2', 'fg3', 'line2'],
  velocidade: [20, 90],
  vida: [2, 3.2],
  tamanho: [3, 6],
  gravidade: 90,
  arrasto: 1.4,
  direcao: Math.PI / 2,
}

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'noir',
  materia: 'filme',
  revela: 'maquina',
  ambiente,
  cursor,
  movimento: {
    entra: [0.33, 0, 0.15, 1],
    sai: [0.55, 0, 1, 0.45],
    enfase: [0.7, 0, 0.2, 1],
    micro: 0.16,
    base: 0.38,
    painel: 0.52,
    cinema: 3,
    mola: { stiffness: 180, damping: 32, mass: 1.2 },
  },
  transicoes: { tela, janela, aviso, travessia },
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: 'gold2', forca: 0.3 },
      rajada: FAISCAS,
      banner: (d) => ({ titulo: ROTULOS.critico, sub: valor(d), ms: 1500 }),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      rajada: CINZAS,
      banner: (d) => ({ titulo: ROTULOS.falha, sub: valor(d), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
      cinema: contagem,
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 3,
      abafa: 2400,
      banner: () => ({ titulo: ROTULOS.combate, sub: t('A coisa ficou feia'), ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: FUMO,
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.vitoria, ms: 1600 }),
    },
    dano: { som: 'dano', flash: { cor: 'blood', forca: 0.35 }, tremor: 4 },
    cura: { som: 'cura', flash: { cor: 'gold2', forca: 0.15 }, rajada: BRASA },
    buff: { som: 'cura', rajada: { ...BRASA, n: 12 } },
    debuff: { som: 'dano', rajada: { ...CINZAS, n: 12 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.25 },
      rajada: RECORTES,
      onde: 'topo',
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2600 }),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem || ROTULOS.queda, sub: d.texto || ROTULOS.queda, solene: true, ms: 3600 }),
      cinema: obito,
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      rajada: { ...FUMO, n: 8 },
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.descanso, sub: t('Lá fora, só a chuva'), ms: 2600 }),
    },
    mensagem: {
      som: 'mensagem',
      banner: (d) => (d.texto ? { titulo: d.texto, sub: ROTULOS.mensagem, classe: 'mensagem', ms: 7000 } : null),
    },
    revela: { som: 'revela' },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min' },
  },
  rotulos: ROTULOS,
  get dicas() {
    return [
      t('Ctrl+K ou / abre a busca. Toda pista começa com uma pergunta.'),
      t('Apagou o que não devia? Ctrl+Z desfaz, e o aviso traz o botão por alguns segundos.'),
      t('Cada bloco tem o próprio lápis: edite no lugar, sem abrir janela.'),
      t('No mapa, R abre a régua e I marca um ponto para a mesa toda ver.'),
      t('No mapa, ? mostra todos os atalhos.'),
      t('Para mudar a ordem de uma lista, arraste pelas três barrinhas.'),
      t('Na ficha, clique num número para rolar.'),
      t('Em Configurações › Imersão dá para desligar clarões, tremor e partículas, um por um.'),
      t('O Voltar do navegador fecha a janela de cima antes de trocar de tela.'),
    ]
  },
  get vazio() {
    return [
      t('Nenhuma pista nesta gaveta.'),
      t('A pasta está vazia. Por enquanto.'),
      t('Nem uma digital por aqui.'),
      t('Só poeira e fumaça neste arquivo.'),
      t('Ninguém abriu a boca ainda.'),
      t('O arquivo está em branco.'),
    ]
  },
  get prologo() {
    return t('A chuva não para, o neon pisca lá fora e há um caso esperando na mesa.')
  },
  dado: {
    corpo: 'bg3',
    corpo2: 'bg4',
    numero: 'fg',
    borda: 'line2',
    rugosidade: 0.62,
    metal: 0.05,
    brilho: 0.2,
    fonte: '"Special Elite", "Courier New", monospace',
    luz: 'gold2',
    textura(ctx, w, h, cor) {
      ctx.fillStyle = cor('fg', 0.05)
      for (let i = 0; i < 260; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1)
      ctx.strokeStyle = cor('fg', 0.07)
      ctx.lineWidth = 1
      for (let i = 0; i < 7; i++) {
        const x = Math.random() * w
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + (Math.random() - 0.5) * 6, h)
        ctx.stroke()
      }
      ctx.strokeStyle = cor('blood2', 0.12)
      ctx.beginPath()
      ctx.arc(w * 0.72, h * 0.3, Math.min(w, h) * 0.08, 0, Math.PI * 1.7)
      ctx.stroke()
    },
  },
  quique: {
    n: 6,
    forma: 'fumaca',
    cores: ['fg3'],
    velocidade: [20, 60],
    vida: [0.7, 1.2],
    tamanho: [10, 18],
    gravidade: -40,
    espalha: 2.8,
  },
  mapa: {
    nevoa: { forma: 'persiana', tinta: 'bg', alfa: 0.96, velocidade: 0.6, borda: 1.2 },
    poeira: {
      n: 10,
      forma: 'fumaca',
      cores: ['fg3'],
      velocidade: [15, 50],
      vida: [0.5, 1],
      tamanho: [3, 6],
      gravidade: -30,
      arrasto: 2,
    },
    rastro: { cor: 'blood2', largura: 2, ms: 700 },
    ping: { cor: 'blood2', aneis: 2, ms: 1600 },
    aura: { cor: 'gold2', pulso: 2.4 },
  },
}

export default manifesto
