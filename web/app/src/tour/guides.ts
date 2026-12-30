import { navega } from '@/shared/navigation/navigation'
import {
  ehTelaDoJogador,
  formatarRota,
  lerRota,
  rotuloDaVisao,
  telaDaSecao,
  type Rota,
  type View,
  type ViewDoJogador,
} from '@/shared/navigation/routes'
import { api } from '@/shared/lib/api'
import { lojaGuia } from '@/shared/state/guide'
import { lojaSessao } from '@/features/sessions/session-state'
import { lojaApp, marcaTourVisto, tourVisto, vocabAgora, type Papel } from '@/shared/state/state'
import type { Vocab } from '@/shared/lib/vocab'
import { t } from '@/shared/i18n/i18n'
import { partesDesligadas } from '@/shared/state/parts'
import { focar } from '@/shared/layers/focus'
import { musicaPara, musicaToca } from './music'
import { lojaTour, registraFechador, type Passo } from './state'

/* ---------- CATALOGO ---------- */

const GUIAS_MESTRE = ['m-campanha', 'm-sessoes', 'm-elenco', 'm-biblioteca', 'm-mesa', 'm-mapa', 'm-topo']
const GUIAS_JOGADOR = ['j-diario', 'j-descobertas', 'j-personagem', 'j-mapa', 'j-consulta', 'j-topo']

type Voc = { Vm: Vocab; vmin: Vocab }

type InfoGuia = { id: string; nome: string; desc: string }

export function guiaInfo(id: string, v: Voc = vocabAgora()): InfoGuia {
  const { Vm, vmin } = v
  const j = vmin('jogadores')
  const m = vmin('mestre')
  const I: Record<string, [string, string]> = {
    'inicio-m': [t('Tour inicial do {{m}}', { m }), t('Uma passada rápida por todas as abas.')],
    'inicio-j': [
      t('Tour inicial do {{jogador}}', { jogador: vmin('jogador') }),
      t('Uma passada rápida pelo que os {{j}} têm.', { j }),
    ],
    'm-campanha': [
      Vm('campanha'),
      t('Apresentação, próxima {{sessao}}, seções e o índice dos livros.', { sessao: vmin('sessao') }),
    ],
    'm-sessoes': [
      Vm('sessoes'),
      t('A lista, o {{quadro}}, o painel, a iniciativa, mostrar aos {{jogadores}} e encerrar.', {
        quadro: vmin('quadro'),
        jogadores: vmin('jogadores'),
      }),
    ],
    'm-elenco': [
      t('Elenco'),
      t('Personagens e NPCs com a {{ficha}}, locais e {{evidencias}}, e o que mostrar aos {{jogadores}}.', {
        ficha: vmin('ficha'),
        evidencias: vmin('evidencias'),
        jogadores: vmin('jogadores'),
      }),
    ],
    'm-biblioteca': [t('Biblioteca'), t('Livros em PDF, trilha sonora e imagens.')],
    'm-mesa': [rotuloDaVisao(vmin), t('O que os {{j}} veem: resumos, mural e o que você mostrou.', { j })],
    'm-mapa': [Vm('mapa'), t('{{tokens}}, régua, desenhos, paredes, névoa e iniciativa.', { tokens: vmin('tokens') })],
    'm-topo': [t('Barra do topo'), t('Busca, trilha, dados e rolagens, amigos, configurações e suporte.')],
    'j-diario': [
      t('Diário'),
      t('Os resumos de cada {{sessao}}, o mural e quem está na {{mesa}}.', {
        sessao: vmin('sessao'),
        mesa: vmin('mesa'),
      }),
    ],
    'j-descobertas': [
      t('Descobertas'),
      t('{{evidencias}}, pessoas e lugares que o grupo conheceu.', { evidencias: vmin('evidencias') }),
    ],
    'j-personagem': [Vm('meuPersonagem'), t('A sua {{ficha}} e as suas anotações.', { ficha: vmin('ficha') })],
    'j-mapa': [Vm('mapa'), t('Mover o {{token}}, medir e apontar.', { token: vmin('token') })],
    'j-consulta': [Vm('consulta'), t('O resumo das regras da {{mesa}}.', { mesa: vmin('mesa') })],
    'j-topo': [t('Barra do topo'), t('Busca, dados e rolagens, amigos, configurações e suporte.')],
  }
  const [nome, desc] = I[id] ?? [id, '']
  return { id, nome, desc }
}

export function guiaInicial(papel: Papel | null): string {
  return papel === 'MESTRE' ? 'inicio-m' : 'inicio-j'
}

export function guiaVisto(id: string): boolean {
  return tourVisto('guia-' + id)
}

const DO_MESTRE: Partial<Record<View, string>> = {
  home: 'm-campanha',
  sessoes: 'm-sessoes',
  sessao: 'm-sessoes',
  elenco: 'm-elenco',
  biblioteca: 'm-biblioteca',
  mesa: 'm-mesa',
  mapa: 'm-mapa',
}

export function guiaDaTela(r: Rota, papel: Papel | null): string | null {
  if (r.tela !== 'campanha' || !papel) return null
  if (papel === 'MESTRE') return DO_MESTRE[r.view] ?? null
  if (r.view === 'mapa') return 'j-mapa'
  if (ehTelaDoJogador(r.view)) return 'j-' + r.view
  if (r.view === 'mesa') return 'j-' + telaDaSecao(r.sub)
  return null
}

type GrupoDeGuias = { titulo: string; abas: boolean; itens: string[] }

export function gruposDeGuias(papel: Papel | null, v: Voc): GrupoDeGuias[] {
  if (papel !== 'MESTRE')
    return [
      { titulo: t('Tour inicial'), abas: false, itens: ['inicio-j'] },
      { titulo: t('Cada aba'), abas: true, itens: GUIAS_JOGADOR },
    ]
  return [
    { titulo: t('Tours iniciais'), abas: false, itens: ['inicio-m', 'inicio-j'] },
    { titulo: t('Abas do {{mestre}}', { mestre: v.vmin('mestre') }), abas: true, itens: GUIAS_MESTRE },
    { titulo: t('Abas dos {{jogadores}}', { jogadores: v.vmin('jogadores') }), abas: false, itens: GUIAS_JOGADOR },
  ]
}

/* ---------- ROTEIROS ---------- */

type Ctx = Voc & { cid: number; sessoes: { id: string; status?: string }[]; mapas: { ativo?: boolean }[] }

function vai(c: Ctx, view: View, sub = '', extra = ''): () => void {
  return () => navega({ tela: 'campanha', cid: c.cid, view, sub, extra }, { substitui: true })
}

const ABA_DO_MESTRE: Record<ViewDoJogador | 'mapa', string> = {
  diario: '[data-msec="resumos"]',
  descobertas: '[data-msec="ev"]',
  personagem: '.tabs [data-aba="elenco"]',
  consulta: '[data-msec="regras"]',
  mapa: '.tabs [data-aba="mapa"]',
}

function abaJ(v: ViewDoJogador | 'mapa'): string {
  return '.tabs [data-aba="' + v + '"], ' + ABA_DO_MESTRE[v]
}

function passoGuias(c: Ctx): Passo {
  return {
    a: '.guiasabas .guialista',
    ir: vai(c, 'ajustes', 'tours'),
    t: t('Os tours de cada aba'),
    x: t(
      'Cada aba tem um tour com os detalhes. Eles não abrem sozinhos: abra por aqui ou pelo botão ? ao lado do título.',
    ),
  }
}

function inicioMestre(c: Ctx): Passo[] {
  const { Vm, vmin } = c
  return [
    {
      t: t('Bem-vindo à sua mesa'),
      x: t('Uma volta rápida pelo Grimório. Use as setas ou os botões. A música se cala no botão ♪.'),
      logo: true,
    },
    {
      a: '.brand',
      t: t('Suas {{campanhas}}', { campanhas: vmin('campanhas') }),
      x: t('A logo leva à página inicial do Grimório. De lá, a aba Campanhas mostra todas as suas {{campanhas}}.', {
        campanhas: vmin('campanhas'),
      }),
    },
    {
      a: '.tabs [data-aba="home"]',
      ir: vai(c, 'home'),
      t: Vm('campanha'),
      x: t('A página da {{campanha}}: apresentação, a próxima {{sessao}} e as seções que você escreve.', {
        campanha: vmin('campanha'),
        sessao: vmin('sessao'),
      }),
    },
    {
      a: '.tabs [data-aba="sessoes"]',
      ir: vai(c, 'sessoes'),
      t: Vm('sessoes'),
      x: t(
        'Onde cada {{sessao}} é preparada e conduzida: {{cenas}} num {{quadro}}, iniciativa e o que mostrar aos {{jogadores}}.',
        { sessao: vmin('sessao'), cenas: vmin('cenas'), quadro: vmin('quadro'), jogadores: vmin('jogadores') },
      ),
    },
    {
      a: '.tabs [data-aba="elenco"]',
      ir: vai(c, 'elenco'),
      t: t('Elenco'),
      x: t(
        'Personagens e NPCs com a {{ficha}}, locais e {{evidencias}}, cadastrados uma vez e usados em qualquer {{sessao}}.',
        { ficha: vmin('ficha'), evidencias: vmin('evidencias'), sessao: vmin('sessao') },
      ),
    },
    {
      a: '.tabs [data-aba="biblioteca"]',
      ir: vai(c, 'biblioteca'),
      t: t('Biblioteca'),
      x: t('Livros em PDF, trilha sonora e imagens.'),
    },
    {
      a: '.tabs [data-aba="mesa"]',
      ir: vai(c, 'mesa', 'resumos'),
      t: rotuloDaVisao(vmin),
      x: t('Exatamente o que os {{jogadores}} veem. Daqui você publica resumos e mostra conteúdo a eles.', {
        jogadores: vmin('jogadores'),
      }),
    },
    {
      a: '.tabs [data-aba="mapa"]',
      t: Vm('mapa'),
      x: t('Um {{mapa}} interativo, ao vivo para a {{mesa}}: {{tokens}}, régua, paredes e névoa.', {
        mapa: vmin('mapa'),
        mesa: vmin('mesa'),
        tokens: vmin('tokens'),
      }),
    },
    {
      a: '.acts',
      t: t('Sempre à mão'),
      x: t('No alto ficam a busca (tecla /), a trilha sonora, os dados e as rolagens e as Configurações.'),
    },
    passoGuias(c),
    {
      a: '[aria-labelledby="passosT"]',
      opc: true,
      ir: vai(c, 'home'),
      t: t('Por onde começar'),
      x: t(
        'Os Primeiros passos, na página da {{campanha}}, mostram o que falta, com um atalho para cada um. Boa {{sessao}}!',
        { campanha: vmin('campanha'), sessao: vmin('sessao') },
      ),
    },
  ]
}

function inicioJogador(c: Ctx): Passo[] {
  const { Vm, vmin } = c
  const m = vmin('mestre')
  return [
    {
      t: t('Bem-vindo à {{mesa}}', { mesa: vmin('mesa') }),
      x: t('Uma volta rápida pelo Grimório. Use as setas ou os botões. A música se cala no botão ♪.'),
      logo: true,
    },
    {
      a: '.brand',
      t: t('Suas {{campanhas}}', { campanhas: vmin('campanhas') }),
      x: t('A logo leva à página inicial do Grimório. De lá, a aba Campanhas mostra todas as suas {{campanhas}}.', {
        campanhas: vmin('campanhas'),
      }),
    },
    {
      a: abaJ('diario'),
      ir: vai(c, 'diario'),
      t: t('Diário'),
      x: t('O que aconteceu em cada {{sessao}}, escrito pelo {{m}}, o mural de recados e quem joga com você.', {
        sessao: vmin('sessao'),
        m,
      }),
    },
    {
      a: abaJ('descobertas'),
      ir: vai(c, 'descobertas'),
      t: t('Descobertas'),
      x: t('O que o grupo encontrou e as pessoas e os lugares que vocês já conhecem.'),
    },
    {
      a: abaJ('personagem'),
      ir: vai(c, 'personagem'),
      t: c.Vm('meuPersonagem'),
      x: t('A sua {{ficha}}, que rola o dado ao clicar num número, e um caderno só seu: nem o {{m}} lê.', {
        ficha: vmin('ficha'),
        m,
      }),
    },
    {
      a: abaJ('mapa'),
      t: Vm('mapa'),
      x: t('O {{mapa}} que o {{m}} mostrar, com o seu {{token}} para mover.', {
        mapa: vmin('mapa'),
        m,
        token: vmin('token'),
      }),
    },
    {
      a: abaJ('consulta'),
      ir: vai(c, 'consulta'),
      t: c.Vm('consulta'),
      x: t('O resumo das regras da {{mesa}}, para consultar no meio do jogo.', { mesa: vmin('mesa') }),
    },
    {
      a: '.acts',
      ir: vai(c, 'diario'),
      t: t('Sempre à mão'),
      x: t('No alto ficam a busca (tecla /), os dados e as rolagens e as Configurações.'),
    },
    passoGuias(c),
    {
      a: '[aria-labelledby="passosJ"]',
      opc: true,
      ir: vai(c, 'diario'),
      t: t('Por onde começar'),
      x: t('Os primeiros passos, no Diário, levam à sua {{ficha}}, ao {{mapa}} e aos dados. Bom jogo!', {
        ficha: vmin('ficha'),
        mapa: vmin('mapa'),
      }),
    },
  ]
}

function guiaCampanha(c: Ctx): Passo[] {
  const ir = vai(c, 'home')
  const cp = c.vmin('campanha')
  return [
    {
      ir,
      t: t('A página da {{cp}}', { cp }),
      x: t('A apresentação da {{cp}} e o que você quer ter sempre à vista. Só você vê esta página.', { cp }),
    },
    {
      a: '[data-nl-abre="cp"]',
      ir,
      t: t('Nome e apresentação'),
      x: t('Clique no lápis para editar ali mesmo. Salva sozinho.'),
    },
    {
      a: '.proxima',
      opc: true,
      ir,
      t: t('Próxima {{sessao}}', { sessao: c.vmin('sessao') }),
      x: t('A próxima {{sessao}} fica em destaque, pronta para abrir.', { sessao: c.vmin('sessao') }),
    },
    {
      a: '.agenda, #agMarca',
      ir,
      t: t('Agenda'),
      x: t('Marque a próxima data. Cada um responde se vai, e quem está na {{mesa}} recebe o lembrete.', {
        mesa: c.vmin('mesa'),
      }),
    },
    {
      a: '[aria-labelledby="passosT"]',
      opc: true,
      ir,
      t: t('Primeiros passos'),
      x: t('O que falta para a {{cp}} ficar pronta, com atalhos para cada passo.', { cp }),
    },
    {
      a: '.seccols .sec-wrap[data-item]',
      opc: true,
      ir,
      t: t('Seções'),
      x: t('Regras da casa, tom, o que quiser. Cada seção pode ser texto, lista ou cartões.'),
    },
    {
      a: '.seccols .sec-wrap[data-item] .alca',
      opc: true,
      ir,
      t: t('Mudar a ordem'),
      x: t('Arraste pelas três barrinhas.'),
    },
    {
      a: '.seccols .sec-wrap[data-item] .edb',
      opc: true,
      ir,
      t: t('Editar e remover'),
      x: t('O lápis edita a seção ali mesmo. Removeu sem querer? Dá para desfazer.'),
    },
    { a: '#secAdd', ir, t: t('Nova seção'), x: t('Escolha o tipo e a seção entra no fim.') },
    {
      a: '[aria-labelledby="idxT"]',
      opc: true,
      ir,
      t: t('Índice dos livros'),
      x: t('Os capítulos dos seus livros. Clique numa página para abrir o PDF nela.'),
    },
    {
      a: '[aria-labelledby="ptT"]',
      opc: true,
      ir,
      t: t('Quando precisar'),
      x: t('As partes que ainda estão desligadas, como a trilha e a iniciativa. Ligue uma de cada vez, ou todas.'),
    },
  ]
}

function guiaSessoes(c: Ctx): Passo[] {
  const { Vm, vmin } = c
  const ir = vai(c, 'sessoes')
  const s = vmin('sessao')
  const L: Passo[] = [
    { ir, t: Vm('sessoes'), x: t('Prepare cada {{s}} e conduza o jogo daqui.', { s }) },
    { a: '#sesNova', ir, t: t('Nova {{s}}', { s }), x: t('Cria a próxima {{s}}.', { s }) },
    { a: '.eps', opc: true, ir, t: t('A lista'), x: t('Clique numa {{s}} para abrir.', { s }) },
  ]
  if (!c.sessoes.length) {
    L.push({
      ir,
      t: t('Abra uma {{s}}', { s }),
      x: t('Crie a primeira {{s}} e abra este tour de novo pelo botão ?.', { s }),
    })
    return L
  }
  const sid = (c.sessoes.find((x) => x.status !== 'encerrada') ?? c.sessoes[0])?.id ?? ''
  const abre = (extra: string, painel?: boolean) => () => {
    lojaSessao.set((e) => ({ ...e, escolheu: true, painel: painel ?? e.painel }))
    navega({ tela: 'campanha', cid: c.cid, view: 'sessao', sub: sid, extra }, { substitui: true })
  }
  const quadro = abre('', true)
  const roteiro = abre('roteiro')
  const j = vmin('jogadores')
  L.push(
    {
      a: '#sesEd, #sesMais',
      ir: quadro,
      t: t('Editar a {{s}}', { s }),
      x: t('Título, número, resumo e data da {{s}}.', { s }),
    },
    {
      a: '.cvwrap',
      ir: quadro,
      t: 'O ' + vmin('quadro'),
      x: t('As {{cenas}} viram cartões, agrupados em {{territorios}} do jeito que você preferir.', {
        cenas: vmin('cenas'),
        territorios: vmin('territorios'),
      }),
    },
    {
      a: '.terr .card',
      opc: true,
      ir: quadro,
      t: t('O cartão da {{cena}}', { cena: vmin('cena') }),
      x: t('Clique para abrir, arraste para mudar de lugar e marque a caixinha quando terminar.'),
    },
    {
      a: '.terr .tl',
      opc: true,
      ir: quadro,
      t: Vm('territorios'),
      x: t('Arraste pelo nome para mover e use + {{cena}} para criar uma dentro dele.', { cena: vmin('cena') }),
    },
    {
      a: '.cvwrap .cvtools',
      ir: quadro,
      t: t('Zoom e {{territorio}} novo', { territorio: vmin('territorio') }),
      x: t('Aproximar, afastar, enquadrar tudo e ⬡ para criar um {{territorio}}.', { territorio: vmin('territorio') }),
    },
    {
      a: '#railFloat',
      ir: quadro,
      t: t('O painel'),
      x: t('Preparação, o elenco da {{s}} e as notas, sempre à mão.', { s }),
    },
    {
      a: '#railFloat [data-rb="obrig"]',
      ir: quadro,
      t: t('Não pode faltar'),
      x: t('O que é essencial para a {{s}}, para nada ficar para trás.', { s }),
    },
    {
      a: '#railFloat [data-rb="prep"]',
      ir: quadro,
      t: t('Preparação e eventos fixos'),
      x: t('O que ter pronto e o que acontece de qualquer jeito.'),
    },
    {
      a: '#railFloat [data-rb="npcs"]',
      opc: true,
      ir: quadro,
      t: t('O elenco da {{s}}', { s }),
      x: t('Quem aparece nesta {{s}}. O olho mostra aos {{j}} na hora; outro clique esconde.', { s, j }),
    },
    {
      a: '#iniBtn, #sesMais',
      ir: quadro,
      t: t('Iniciativa'),
      x: t('Monte a ordem e passe a vez. Os {{j}} acompanham na tela deles.', { j }),
    },
    {
      a: '#momBtn, #sesMais',
      ir: quadro,
      t: t('Momentos da {{mesa}}', { mesa: vmin('mesa') }),
      x: t('Início, combate, descanso e mais: a tela de todos reage junto.'),
    },
    {
      a: '#libBtn',
      ir: quadro,
      t: t('Mostrar aos {{j}}', { j }),
      x: t('Tudo o que os {{j}} veem, num lugar só. O olho de cada item faz o mesmo.', { j }),
    },
    {
      a: '#encBtn, #sesMais',
      ir: quadro,
      t: t('Encerrar'),
      x: t('Fecha a {{s}}, leva o que faltou para a próxima e convida a escrever o resumo.', { s }),
    },
    {
      a: '[data-vm="roteiro"]',
      ir: quadro,
      t: t('{{quadro}} ou {{roteiro}}', { quadro: Vm('quadro'), roteiro: vmin('roteiro') }),
      x: t('A mesma {{s}} em lista. Os dois valem para preparar e para jogar.', { s }),
    },
    {
      a: '.roteiro',
      ir: roteiro,
      t: 'O ' + vmin('roteiro'),
      x: t('Cada {{cena}} abre e fecha no lugar.', { cena: vmin('cena') }),
    },
    {
      a: '.roteiro .scn',
      opc: true,
      ir: roteiro,
      t: t('Os blocos da {{cena}}', { cena: vmin('cena') }),
      x: t(
        'Texto para ler em voz alta, quem está lá, testes, segredos, trilha, imagens e mais. Escolha o tipo e use + bloco.',
      ),
    },
    {
      ir: roteiro,
      t: t('Durante o jogo'),
      x: t('Peça testes aos {{j}}, toque a trilha com um clique e use as setas para passar de {{cena}}.', {
        j,
        cena: vmin('cena'),
      }),
    },
  )
  return L
}

function guiaElenco(c: Ctx): Passo[] {
  const ir = (k: string) => vai(c, 'elenco', k)
  const j = c.vmin('jogadores')
  return [
    {
      ir: ir('personagens'),
      t: t('Elenco'),
      x: t('Cadastre uma vez e use em qualquer {{sessao}}.', { sessao: c.vmin('sessao') }),
    },
    { a: '#view .mesanav', ir: ir('personagens'), t: t('As listas'), x: t('Troque de lista por aqui.') },
    {
      a: '#elNovo',
      ir: ir('personagens'),
      t: t('Criar'),
      x: t('Dê o nome, diga de quem é e a {{ficha}} nasce junto: em branco, de um PDF ou pelos livros.', {
        ficha: c.vmin('ficha'),
      }),
    },
    {
      a: '.grid.pcs .pc',
      opc: true,
      ir: ir('personagens'),
      t: t('Jogáveis e {{npcs}}', { npcs: c.vmin('npcs') }),
      x: t('Clique para abrir. Dentro, História e {{ficha}} ficam lado a lado.', { ficha: c.Vm('ficha') }),
    },
    {
      a: '#fxModelo',
      ir: ir('personagens'),
      t: t('Modelo'),
      x: t('A engrenagem abre o modelo, que define os campos das {{fichas}} novas.', { fichas: c.vmin('fichas') }),
    },
    {
      a: '#elNovo',
      ir: ir('pistas'),
      t: c.Vm('evidencias'),
      x: t('O que a {{mesa}} vai descobrir. Crie aqui ou a partir de uma imagem da Biblioteca.', {
        mesa: c.vmin('mesa'),
      }),
    },
    {
      a: '.cadgrid .cad',
      opc: true,
      ir: ir('pistas'),
      t: t('Locais e {{evidencias}}', { evidencias: c.vmin('evidencias') }),
      x: t('Clique no cartão para ver de perto. O lápis edita.'),
    },
    {
      a: '.pc [data-ellib]',
      opc: true,
      ir: ir('personagens'),
      t: t('Mostrar aos {{j}}', { j }),
      x: t('O olho mostra o item aos {{j}}. Outro clique esconde.', { j }),
    },
    {
      ir: ir('personagens'),
      t: t('O que a {{mesa}} sabe', { mesa: c.vmin('mesa') }),
      x: t(
        'No NPC, "O que a mesa pode saber" vai para os {{j}} quando você o mostra; "Só para você" fica só com você.',
        { j },
      ),
    },
    {
      ir: ir('personagens'),
      t: t('Usar nas {{sessoes}}', { sessoes: c.vmin('sessoes') }),
      x: t('Puxe do Elenco quem vai aparecer em cada {{sessao}}.', { sessao: c.vmin('sessao') }),
    },
  ]
}

function guiaBiblioteca(c: Ctx): Passo[] {
  const ir = (k: string) => vai(c, 'biblioteca', k)
  const j = c.vmin('jogadores')
  return [
    {
      ir: ir('livros'),
      t: t('Biblioteca'),
      x: t('Livros, trilha e imagens da {{campanha}}. Envie uma vez e abra de qualquer aparelho.', {
        campanha: c.vmin('campanha'),
      }),
    },
    { a: '[data-bib="livros"]', ir: ir('livros'), t: t('Livros'), x: t('Os PDFs de regras e aventuras, com busca.') },
    { a: '#bbUp', ir: ir('livros'), t: t('Enviar'), x: t('Escolha um ou vários arquivos.') },
    {
      a: '#bbList',
      ir: ir('livros'),
      t: t('Cada livro'),
      x: t('O olho decide se os {{j}} podem abrir o livro. No ⋯ você renomeia, relê os capítulos ou remove.', { j }),
    },
    {
      a: '#view details > summary',
      opc: true,
      ir: ir('livros'),
      t: t('Avançado'),
      x: t('Opções extras para livros muito grandes.'),
    },
    {
      a: '[data-bib="trilha"]',
      ir: ir('trilha'),
      t: c.Vm('trilha'),
      x: t('Músicas e ambientes, organizados em categorias.'),
    },
    {
      a: '#bbList',
      ir: ir('trilha'),
      t: t('Faixas e categorias'),
      x: t('Toque cada faixa. No ⋯ dela você muda a categoria ou remove.'),
    },
    {
      a: '[data-bib="imagens"]',
      ir: ir('imagens'),
      t: t('Imagens'),
      x: t('Os {{j}} só veem as que você mostrar.', { j }),
    },
    {
      a: '#bbList [data-mais]',
      opc: true,
      ir: ir('imagens'),
      t: t('Criar {{evidencia}}', { evidencia: c.vmin('evidencia') }),
      x: t('No ⋯ da imagem, ela vira uma {{evidencia}} do Elenco, pronta para mostrar aos {{j}}.', {
        evidencia: c.vmin('evidencia'),
        j,
      }),
    },
    {
      ir: ir('imagens'),
      t: t('Remover daqui não tem volta'),
      x: t('Arquivo removido não volta, por isso o Grimório pergunta antes.'),
    },
  ]
}

function guiaMesaMestre(c: Ctx): Passo[] {
  const ir = (k: string) => vai(c, 'mesa', k)
  const j = c.vmin('jogadores')
  return [
    {
      ir: ir('resumos'),
      t: rotuloDaVisao(c.vmin),
      x: t('Exatamente o que os {{j}} veem. Daqui você publica os resumos.', { j }),
    },
    {
      a: '.gmstrip',
      ir: ir('resumos'),
      t: t('Mostrar aos {{j}}', { j }),
      x: t('Escolhe o que aparece para eles. O olho de cada NPC, local e {{evidencia}} faz o mesmo.', {
        evidencia: c.vmin('evidencia'),
      }),
    },
    {
      a: '#view .mesanav',
      ir: ir('resumos'),
      t: t('As partes'),
      x: t(
        'Os {{j}} veem estas partes em cinco abas: Diário, Descobertas, {{meuPersonagem}}, {{mapa}} e {{consulta}}.',
        { j, meuPersonagem: c.Vm('meuPersonagem'), mapa: c.Vm('mapa'), consulta: c.Vm('consulta') },
      ),
    },
    {
      a: '#mAddRes',
      ir: ir('resumos'),
      t: t('Resumos'),
      x: t('Conte aos {{j}} o que aconteceu em cada {{sessao}}.', { j, sessao: c.vmin('sessao') }),
    },
    {
      a: '#view [data-msec="ev"]',
      ir: ir('ev'),
      t: c.Vm('evidencias'),
      x: t('As {{evidencias}} que você mostrou. Elas são criadas no Elenco.', { evidencias: c.vmin('evidencias') }),
    },
    { a: '#view [data-msec="quem"]', ir: ir('quem'), t: t('Quem é quem'), x: t('NPCs e locais que você mostrou.') },
    {
      a: '#view [data-msec="regras"]',
      ir: ir('regras'),
      t: c.Vm('referencia'),
      x: t('O resumo das regras, para consulta rápida.'),
    },
    {
      ir: ir('resumos'),
      t: c.Vm('fichas'),
      x: t('As {{fichas}} de todos ficam no Elenco, dentro de cada um.', { fichas: c.vmin('fichas') }),
    },
    { a: '#mNotas', ir: ir('notas'), t: t('Minhas anotações'), x: t('Um caderno só seu.') },
    { a: '#mPost', ir: ir('mural'), t: t('Mural'), x: t('Recados para a {{mesa}} toda.', { mesa: c.vmin('mesa') }) },
    {
      a: '#view [data-msec="jogadores"]',
      ir: ir('jogadores'),
      t: c.Vm('jogadores'),
      x: t('Quem está na {{mesa}}. Clique numa pessoa para ver o perfil dela.', { mesa: c.vmin('mesa') }),
    },
  ]
}

function guiaMapaMestre(c: Ctx): Passo[] {
  const ir = vai(c, 'mapa')
  const { Vm, vmin } = c
  const mp = vmin('mapa')
  const tk = vmin('token')
  if (!c.mapas.length) {
    return [
      {
        a: '#mpNovo',
        ir,
        t: t('O primeiro {{mp}}', { mp }),
        x: t('Comece por um molde pronto, uma grade em branco ou uma imagem.'),
      },
      { ir, t: t('O que dá para fazer'), x: t('Depois de criar o primeiro, abra este tour de novo pelo botão ?.') },
    ]
  }
  return [
    {
      ir,
      t: Vm('mapa'),
      x: t('Um tabuleiro ao vivo. Prepare quantos {{mapas}} quiser e mostre um de cada vez.', { mapas: vmin('mapas') }),
    },
    {
      a: '#mpAtiva',
      ir,
      t: t('Mostrar aos {{jogadores}}', { jogadores: vmin('jogadores') }),
      x: t('O chip ao lado do nome diz se eles estão vendo.'),
    },
    {
      a: '#mpAjustes',
      opc: true,
      ir,
      t: t('Ajustes do {{mp}}', { mp }),
      x: t('Na engrenagem (no celular, em ⋯): imagem, grade e medidas, o tipo de névoa, o clima e as camadas.'),
    },
    {
      a: '#mpPainelBtn',
      ir,
      t: t('O painel'),
      x: t('Ele segue a ferramenta: os {{tokens}} e os {{mapas}}, ou as opções do que você usa.', {
        tokens: vmin('tokens'),
        mapas: vmin('mapas'),
      }),
    },
    {
      a: '#mpToken',
      opc: true,
      ir,
      t: t('Novo {{tk}}', { tk }),
      x: t(
        'No painel ou no Mais: avulso, de uma ficha ou de um NPC do elenco. Clique duas vezes num {{tk}} para editar.',
        { tk },
      ),
    },
    {
      a: '[data-mpf="selecionar"]',
      ir,
      t: t('Selecionar'),
      x: t('Arraste para pegar vários itens. As ações aparecem no painel.'),
    },
    {
      a: '#mpRapido',
      opc: true,
      ir,
      t: t('Ações rápidas'),
      x: t(
        'Clique em algo do {{mp}} e as ações dele aparecem ao lado: dano e cura, efeitos, mostrar ou esconder, abrir e trancar portas.',
        { mp },
      ),
    },
    {
      a: '[data-mpf="ping"]',
      ir,
      t: t('Apontar'),
      x: t('Clique num ponto para todos verem onde você quer chamar atenção.'),
    },
    { a: '#mpRegua', ir, t: t('Régua'), x: t('Meça em linha reta ou pelo caminho.') },
    { a: '#mpArea', ir, t: t('Áreas'), x: t('Cone, círculo, linha ou explosão.') },
    { a: '#mpDesBtn', ir, t: t('Desenhar'), x: t('Formas e desenho livre. Com uma delas, o painel mostra o estilo.') },
    {
      a: '[data-mpf="parede"]',
      ir,
      t: t('Paredes e portas'),
      x: t('Um clique por ponto, Enter termina. No jogo, as portas abrem e fecham pelo painel, na parte Portas.'),
    },
    {
      a: '[data-mpf="fog"]',
      ir,
      t: t('Névoa'),
      x: t('Desenhe áreas para revelar ou cobrir. O tipo de névoa e o clima ficam nos ajustes.'),
    },
    {
      a: '[data-mpf="pincel"]',
      ir,
      t: t('Pincel de névoa'),
      x: t('Pinte para revelar ou cobrir. O tamanho e o formato aparecem no painel.'),
    },
    {
      a: '#mpTranca',
      ir,
      t: t('Trancar tudo'),
      x: t(
        'O cadeado prende paredes, portas, desenhos e objetos de uma vez. Personagens e névoa continuam livres, e as portas ainda abrem pelo painel.',
      ),
    },
    { a: '#mpDesfaz', ir, t: t('Desfazer'), x: t('Ctrl+Z desfaz a sua última ação.') },
    {
      a: '#mpMais',
      ir,
      t: t('Mais'),
      x: t('Novo {{tk}}, histórico, {{turno}}, levar a visão de todos e outras opções. A tecla ? mostra os atalhos.', {
        tk,
        turno: vmin('turno'),
      }),
    },
    {
      a: '#iniBtn',
      opc: true,
      ir,
      t: t('Iniciativa no {{mp}}', { mp }),
      x: t('A iniciativa também abre aqui, com quem está no {{mp}}.', { mp }),
    },
    {
      a: '#mpCena',
      opc: true,
      ir,
      t: t('{{mapa}} e {{cena}}', { mapa: Vm('mapa'), cena: vmin('cena') }),
      x: t('O botão leva à {{cena}} ligada a este {{mp}}.', { cena: vmin('cena'), mp }),
    },
  ]
}

function guiaTopo(c: Ctx, mestre: boolean): Passo[] {
  const ir = mestre ? vai(c, 'home') : vai(c, 'diario')
  const { Vm, vmin } = c
  const L: Passo[] = [
    {
      ir,
      a: '#btnBusca',
      t: t('Buscar'),
      x: mestre
        ? t('Procura na {{campanha}} e nos livros. Abre com / ou Ctrl+K.', { campanha: vmin('campanha') })
        : t('Procura em tudo o que o {{mestre}} mostrou. Abre com / ou Ctrl+K.', { mestre: vmin('mestre') }),
    },
    {
      ir,
      a: '#btnBusca',
      t: t('Ações e telas'),
      x: mestre
        ? t(
            'Digite o que quer fazer: "d20" rola, "nova {{sessao}}" cria, "mostrar" mostra aos {{jogadores}}, "vocabulário" leva às opções. Setas e Enter escolhem.',
            { sessao: vmin('sessao'), jogadores: vmin('jogadores') },
          )
        : t(
            'Digite o que quer fazer: "d20" ou "2d6+3" rola, "tema" troca o visual, o nome de uma aba leva até ela. Setas e Enter escolhem.',
          ),
    },
  ]
  if (mestre) {
    L.push(
      {
        ir,
        a: '#btnBusca',
        t: t('Perguntar à IA'),
        x: t('Quando disponível, a IA responde com base nos seus livros e cita a página.'),
      },
      {
        ir,
        a: '#nbName, #btnTrilha',
        t: Vm('trilha'),
        x: t(
          'Com algo tocando, o nome da faixa ocupa o lugar do botão. Toca a trilha sonora da {{sessao}} para a {{mesa}} toda. Para tocar só para você, desligue "Tocar para a {{mesa}}" na janela.',
          { sessao: vmin('sessao'), mesa: vmin('mesa') },
        ),
      },
    )
  }
  L.push({
    ir,
    a: '#nowbar',
    opc: true,
    t: t('Trilha do mundo'),
    x: t('Cada tema tem um som de fundo próprio, que toca sozinho. Pause ou retome no topo ou na trilha sonora.'),
  })
  if (!mestre)
    L.push({
      ir,
      t: t('A trilha do {{mestre}}', { mestre: vmin('mestre') }),
      x: t('Quando o {{mestre}} toca uma faixa, você ouve junto. O volume é só seu.', { mestre: vmin('mestre') }),
    })
  L.push({
    ir,
    a: '#btnDados',
    t: t('Dados e rolagens'),
    x: t(
      'Clique num dado ou escreva a rolagem, como 2d6+3. Embaixo ficam as rolagens da {{mesa}}; Deixar na tela as mantém num painel ao lado.{{x}}',
      {
        mesa: vmin('mesa'),
        x: mestre ? ' ' + t('Pedir teste manda um pedido aos {{jogadores}}.', { jogadores: vmin('jogadores') }) : '',
      },
    ),
  })
  if (!mestre)
    L.push({
      ir,
      t: t('Pedidos de teste'),
      x: t('Quando o {{mestre}} pedir um teste, é só clicar em Rolar.', { mestre: vmin('mestre') }),
    })
  L.push(
    {
      ir,
      a: '#btnAmigos',
      t: t('Amigos'),
      x: t(
        'Os amigos, as conversas e os grupos. O número mostra mensagens e pedidos novos. Clique em você, no alto, para ver o seu perfil como os outros veem.',
      ),
    },
    {
      ir,
      a: '#btnAjustes',
      t: t('Configurações'),
      x: mestre
        ? t(
            'Tudo numa tela só, em grupos que abrem e fecham: Você (tema, sons e a sua conta) e Esta {{campanha}} (geral, divulgação, {{jogadores}} e convites, e o avançado). Dentro da {{campanha}}, o grupo dela já vem aberto.',
            { campanha: vmin('campanha'), jogadores: vmin('jogadores') },
          )
        : t('Tema, sons, tours e a sua conta, no grupo Você.'),
    },
    {
      ir,
      a: '#btnAjustes',
      t: t('Notificações'),
      x: t('Em Configurações › Notificações você escolhe o que chega como notificação e o que chega por e-mail.'),
    },
    {
      ir,
      a: '#btnAmigos',
      t: t('Conquistas'),
      x: t(
        'No seu perfil, o lápis ao lado das insígnias abre as Conquistas: o que você já fez no Grimório e até cinco insígnias para mostrar. Uma conquista nova aparece num aviso no canto.',
      ),
    },
    { ir, a: '#btnAjustes', t: t('Suporte'), x: t('Algum problema? Fale com a gente em Configurações › Suporte.') },
  )
  return L
}

function guiaDoJogador(c: Ctx, v: ViewDoJogador): Passo[] {
  const { Vm, vmin } = c
  const m = vmin('mestre')
  const ir = (k = '') => vai(c, v, k)
  const parte = (k: string) => '[data-msec="' + k + '"]'
  const R: Record<ViewDoJogador, Passo[]> = {
    diario: [
      {
        a: abaJ('diario'),
        ir: ir(),
        t: t('Diário'),
        x: t('O que aconteceu em cada {{sessao}}.', { sessao: vmin('sessao') }),
      },
      {
        a: '.agenda',
        opc: true,
        ir: ir(),
        t: t('Agenda'),
        x: t('A próxima data marcada. Diga se você vai e leve o dia para o seu calendário.'),
      },
      {
        a: '.anterior',
        opc: true,
        ir: ir(),
        t: t('Anteriormente em…'),
        x: t('O último resumo, para lembrar onde vocês pararam.'),
      },
      { a: '.reslist', opc: true, ir: ir(), t: t('Abrir um resumo'), x: t('Clique no título para abrir.') },
      { a: '#mIni', opc: true, ir: ir(), t: t('Iniciativa'), x: t('No combate, a ordem aparece no topo.') },
      { ir: ir(), t: t('Revelações'), x: t('Quando o {{m}} revela algo novo, uma carta vira na sua tela.', { m }) },
      {
        a: parte('mural'),
        ir: ir('mural'),
        t: t('Mural'),
        x: t('Recados para a {{mesa}} toda, inclusive o {{m}}.', { mesa: vmin('mesa'), m }),
      },
      { a: '#mPost', ir: ir('mural'), t: t('Escrever'), x: t('Escreva e publique. Você pode apagar os seus recados.') },
      {
        a: parte('jogadores'),
        ir: ir('jogadores'),
        t: Vm('jogadores'),
        x: t('Todo mundo da {{mesa}}, com a foto de cada um.', { mesa: vmin('mesa') }),
      },
      {
        a: '#view .jogcard',
        opc: true,
        ir: ir('jogadores'),
        t: t('O perfil'),
        x: t('Clique numa pessoa para ver o perfil dela e as campanhas. Dali você pede amizade.'),
      },
    ],
    descobertas: [
      { a: abaJ('descobertas'), ir: ir(), t: Vm('evidencias'), x: t('Tudo o que o grupo encontrou.') },
      { a: '.evgrid', opc: true, ir: ir(), t: t('Ver de perto'), x: t('Clique na imagem para ver em tela cheia.') },
      {
        a: '#btnBusca',
        ir: ir(),
        t: t('Procurar'),
        x: t('A busca (tecla /) também acha as {{evidencias}}.', { evidencias: vmin('evidencias') }),
      },
      {
        a: parte('quem'),
        ir: ir('quem'),
        t: t('Quem é quem'),
        x: t('As pessoas e os lugares que vocês já conhecem.'),
      },
      { a: '.qgrid', opc: true, ir: ir('quem'), t: t('Pessoas'), x: t('O que se sabe de cada um.') },
      {
        a: '.mloc',
        opc: true,
        ir: ir('quem'),
        t: t('Lugares'),
        x: t('Clique na imagem de um lugar para ver em tela cheia.'),
      },
    ],
    personagem: [
      {
        a: abaJ('personagem'),
        ir: ir(),
        t: c.Vm('meuPersonagem'),
        x: t('As fichas dos seus personagens. Só você e o {{m}} veem.', { m }),
      },
      {
        a: '#fxNova, #elNovo',
        ir: ir(),
        t: t('Nova {{ficha}}', { ficha: vmin('ficha') }),
        x: t('Em branco ou de um PDF (melhor com ficha preenchível). Dá para ter mais de uma.'),
      },
      {
        a: '#fxList, [data-elgrupo]',
        opc: true,
        ir: ir(),
        t: t('Usar a {{ficha}}', { ficha: vmin('ficha') }),
        x: t(
          'Clique num número para rolar. O lápis de cada parte edita, e dali você põe o seu {{token}} no {{mapa}}.',
          { token: vmin('token'), mapa: vmin('mapa') },
        ),
      },
      { ir: ir(), t: t('Os campos'), x: t('Textos, números, barras e caixas de marcar, organizados em seções.') },
      {
        a: parte('notas'),
        ir: ir('notas'),
        t: t('Minhas anotações'),
        x: t('Um caderno só seu: nem o {{m}} lê.', { m }),
      },
      { a: '#mNotas', ir: ir('notas'), t: t('Escrever'), x: t('Teorias, nomes, pistas soltas.') },
      { a: '#mNotaSave', ir: ir('notas'), t: t('Salvar'), x: t('Guarda as suas anotações.') },
    ],
    consulta: [
      {
        a: abaJ('consulta'),
        ir: ir(),
        t: Vm('referencia'),
        x: t('O resumo das regras, para consultar durante o jogo.'),
      },
      { a: '.reggrid', opc: true, ir: ir(), t: t('Por assunto'), x: t('Regras organizadas por assunto.') },
      {
        a: '#btnBusca',
        ir: ir(),
        t: t('Achar no livro'),
        x: t('A busca (tecla /) também procura nos livros que o {{m}} mostrou.', { m }),
      },
    ],
  }
  return R[v]
}

function guiaMapaJogador(c: Ctx): Passo[] {
  const ir = vai(c, 'mapa')
  const { Vm, vmin } = c
  const mp = vmin('mapa')
  const m = vmin('mestre')
  if (!c.mapas.some((x) => x.ativo))
    return [
      { a: '.tabs [data-aba="mapa"]', ir, t: Vm('mapa'), x: t('O {{m}} ainda não mostrou nenhum {{mp}}.', { m, mp }) },
    ]
  return [
    { a: '.tabs [data-aba="mapa"]', ir, t: Vm('mapa'), x: t('O {{mp}} que o {{m}} mostrar, ao vivo.', { mp, m }) },
    {
      ir,
      t: t('Mover o seu {{token}}', { token: vmin('token') }),
      x: t('Arraste o seu {{token}}. A roda do mouse dá zoom.', { token: vmin('token') }),
    },
    {
      a: '#mpPainelBtn',
      ir,
      t: t('O painel'),
      x: t('Os {{tokens}} à vista. Clique num para centralizar.', { tokens: vmin('tokens') }),
    },
    {
      a: '[data-mpf="ping"]',
      ir,
      t: t('Apontar'),
      x: t('Clique num ponto para a {{mesa}} toda ver onde você quer chamar atenção.', { mesa: vmin('mesa') }),
    },
    { a: '#mpRegua', ir, t: t('Régua'), x: t('Meça em linha reta ou pelo caminho.') },
    { a: '#mpArea', ir, t: t('Áreas'), x: t('Cone, círculo, linha ou explosão.') },
    { a: '#mpDesfaz', ir, t: t('Desfazer'), x: t('Ctrl+Z desfaz o seu último movimento.') },
    { a: '#mpMais', ir, t: t('Mais'), x: t('Histórico e outras opções. A tecla ? mostra os atalhos.') },
  ]
}

function passosGuia(id: string, c: Ctx): Passo[] {
  const tela = id.slice(2) as View
  if (id.startsWith('j-') && ehTelaDoJogador(tela)) return guiaDoJogador(c, tela)
  const R: Record<string, () => Passo[]> = {
    'inicio-m': () => inicioMestre(c),
    'inicio-j': () => inicioJogador(c),
    'm-campanha': () => guiaCampanha(c),
    'm-sessoes': () => guiaSessoes(c),
    'm-elenco': () => guiaElenco(c),
    'm-biblioteca': () => guiaBiblioteca(c),
    'm-mesa': () => guiaMesaMestre(c),
    'm-mapa': () => guiaMapaMestre(c),
    'm-topo': () => guiaTopo(c, true),
    'j-mapa': () => guiaMapaJogador(c),
    'j-topo': () => guiaTopo(c, false),
  }
  return R[id]?.() ?? []
}

const ABA_DA_PARTE: Partial<Record<string, string>> = { biblioteca: 'biblioteca', visao: 'mesa' }

function semPartesDesligadas(id: string, c: Ctx): Passo[] {
  const passos = passosGuia(id, c)
  if (id !== 'inicio-m') return passos
  const fora = partesDesligadas().map((p) => '.tabs [data-aba="' + (ABA_DA_PARTE[p] ?? '-') + '"]')
  return passos.filter((p) => !fora.includes(String(p.a)))
}

/* ---------- ABRIR E FECHAR ---------- */

let seq = 0

export async function abrirGuia(id: string, fim?: () => void): Promise<void> {
  const cid = lojaApp.get().cid
  if (cid === null) return
  let mapas: { ativo?: boolean }[] = []
  if (id === 'm-mapa' || id === 'j-mapa') {
    try {
      const l = await api<{ ativo?: boolean }[]>('/api/c/' + cid + '/mapas')
      mapas = Array.isArray(l) ? l : []
    } catch {
      mapas = []
    }
  }
  if (lojaApp.get().cid !== cid) return
  const v = vocabAgora()
  const passos = semPartesDesligadas(id, { ...v, cid, sessoes: lojaGuia.get().guia?.sessoes ?? [], mapas })
  if (!passos.length) return
  const antes = lojaTour.get().atual
  seq += 1
  lojaTour.set({
    aberto: id,
    pausaAte: 0,
    atual: {
      id,
      nome: guiaInfo(id, v).nome,
      passos,
      volta: antes?.volta ?? location.hash,
      fim,
      foco: antes?.foco ?? document.activeElement,
      seq,
    },
  })
  musicaToca()
}

function fecha(silencio: boolean): void {
  const t = lojaTour.get().atual
  if (!t) return
  lojaTour.set({ aberto: '', atual: null, pausaAte: Date.now() + 1500 })
  marcaTourVisto('guia-' + t.id)
  musicaPara()
  if (silencio) return
  const r = lerRota(t.volta)
  const muda = !!r && formatarRota(r) !== location.hash
  if (r && muda) navega(r, { substitui: true })
  else if (t.foco?.isConnected) requestAnimationFrame(() => focar(t.foco))
  t.fim?.()
}

registraFechador(fecha)
