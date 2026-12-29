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
    'inicio-m': ['Tour inicial do ' + m, 'Uma passada rápida por todas as abas.'],
    'inicio-j': ['Tour inicial do ' + vmin('jogador'), 'Uma passada rápida pelo que os ' + j + ' têm.'],
    'm-campanha': [Vm('campanha'), 'Apresentação, próxima ' + vmin('sessao') + ', seções e o índice dos livros.'],
    'm-sessoes': [
      Vm('sessoes'),
      'A lista, o ' + vmin('quadro') + ', o painel, a iniciativa, mostrar aos ' + vmin('jogadores') + ' e encerrar.',
    ],
    'm-elenco': [
      'Elenco',
      'Personagens, ' +
        vmin('fichas') +
        ', NPCs, locais e ' +
        vmin('evidencias') +
        ', e o que mostrar aos ' +
        vmin('jogadores') +
        '.',
    ],
    'm-biblioteca': ['Biblioteca', 'Livros em PDF, trilha sonora e imagens.'],
    'm-mesa': [rotuloDaVisao(vmin), 'O que os ' + j + ' veem: resumos, mural e o que você mostrou.'],
    'm-mapa': [Vm('mapa'), vmin('tokens') + ', régua, desenhos, paredes, névoa e iniciativa.'],
    'm-topo': ['Barra do topo', 'Busca, trilha, dados e rolagens, amigos, configurações e suporte.'],
    'j-diario': ['Diário', 'Os resumos de cada ' + vmin('sessao') + ', o mural e quem está na ' + vmin('mesa') + '.'],
    'j-descobertas': ['Descobertas', vmin('evidencias') + ', pessoas e lugares que o grupo conheceu.'],
    'j-personagem': [Vm('meuPersonagem'), 'A sua ' + vmin('ficha') + ' e as suas anotações.'],
    'j-mapa': [Vm('mapa'), 'Mover o ' + vmin('token') + ', medir e apontar.'],
    'j-consulta': [Vm('consulta'), 'O resumo das regras da ' + vmin('mesa') + '.'],
    'j-topo': ['Barra do topo', 'Busca, dados e rolagens, amigos, configurações e suporte.'],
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
      { titulo: 'Tour inicial', abas: false, itens: ['inicio-j'] },
      { titulo: 'Cada aba', abas: true, itens: GUIAS_JOGADOR },
    ]
  return [
    { titulo: 'Tours iniciais', abas: false, itens: ['inicio-m', 'inicio-j'] },
    { titulo: 'Abas do ' + v.vmin('mestre'), abas: true, itens: GUIAS_MESTRE },
    { titulo: 'Abas dos ' + v.vmin('jogadores'), abas: false, itens: GUIAS_JOGADOR },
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
    t: 'Os tours de cada aba',
    x: 'Cada aba tem um tour com os detalhes. Eles não abrem sozinhos: abra por aqui ou pelo botão ? ao lado do título.',
  }
}

function inicioMestre(c: Ctx): Passo[] {
  const { Vm, vmin } = c
  return [
    {
      t: 'Bem-vindo à sua mesa',
      x: 'Uma volta rápida pelo Grimório. Use as setas ou os botões. A música se cala no botão ♪.',
      logo: true,
    },
    {
      a: '.brand',
      t: 'Suas ' + vmin('campanhas'),
      x:
        'A logo leva à página inicial do Grimório. De lá, a aba Campanhas mostra todas as suas ' +
        vmin('campanhas') +
        '.',
    },
    {
      a: '.tabs [data-aba="home"]',
      ir: vai(c, 'home'),
      t: Vm('campanha'),
      x:
        'A página da ' +
        vmin('campanha') +
        ': apresentação, a próxima ' +
        vmin('sessao') +
        ' e as seções que você escreve.',
    },
    {
      a: '.tabs [data-aba="sessoes"]',
      ir: vai(c, 'sessoes'),
      t: Vm('sessoes'),
      x:
        'Onde cada ' +
        vmin('sessao') +
        ' é preparada e conduzida: ' +
        vmin('cenas') +
        ' num ' +
        vmin('quadro') +
        ', iniciativa e o que mostrar aos ' +
        vmin('jogadores') +
        '.',
    },
    {
      a: '.tabs [data-aba="elenco"]',
      ir: vai(c, 'elenco'),
      t: 'Elenco',
      x:
        'Personagens, ' +
        vmin('fichas') +
        ', NPCs, locais e ' +
        vmin('evidencias') +
        ', cadastrados uma vez e usados em qualquer ' +
        vmin('sessao') +
        '.',
    },
    {
      a: '.tabs [data-aba="biblioteca"]',
      ir: vai(c, 'biblioteca'),
      t: 'Biblioteca',
      x: 'Livros em PDF, trilha sonora e imagens.',
    },
    {
      a: '.tabs [data-aba="mesa"]',
      ir: vai(c, 'mesa', 'resumos'),
      t: rotuloDaVisao(vmin),
      x: 'Exatamente o que os ' + vmin('jogadores') + ' veem. Daqui você publica resumos e mostra conteúdo a eles.',
    },
    {
      a: '.tabs [data-aba="mapa"]',
      t: Vm('mapa'),
      x:
        'Um ' +
        vmin('mapa') +
        ' interativo, ao vivo para a ' +
        vmin('mesa') +
        ': ' +
        vmin('tokens') +
        ', régua, paredes e névoa.',
    },
    {
      a: '.acts',
      t: 'Sempre à mão',
      x: 'No alto ficam a busca (tecla /), a trilha sonora, os dados e as rolagens e as Configurações.',
    },
    passoGuias(c),
    {
      a: '[aria-labelledby="passosT"]',
      opc: true,
      ir: vai(c, 'home'),
      t: 'Por onde começar',
      x:
        'Os Primeiros passos, na página da ' +
        vmin('campanha') +
        ', mostram o que falta, com um atalho para cada um. Boa ' +
        vmin('sessao') +
        '!',
    },
  ]
}

function inicioJogador(c: Ctx): Passo[] {
  const { Vm, vmin } = c
  const m = vmin('mestre')
  return [
    {
      t: 'Bem-vindo à ' + vmin('mesa'),
      x: 'Uma volta rápida pelo Grimório. Use as setas ou os botões. A música se cala no botão ♪.',
      logo: true,
    },
    {
      a: '.brand',
      t: 'Suas ' + vmin('campanhas'),
      x:
        'A logo leva à página inicial do Grimório. De lá, a aba Campanhas mostra todas as suas ' +
        vmin('campanhas') +
        '.',
    },
    {
      a: abaJ('diario'),
      ir: vai(c, 'diario'),
      t: 'Diário',
      x:
        'O que aconteceu em cada ' +
        vmin('sessao') +
        ', escrito pelo ' +
        m +
        ', o mural de recados e quem joga com você.',
    },
    {
      a: abaJ('descobertas'),
      ir: vai(c, 'descobertas'),
      t: 'Descobertas',
      x: 'O que o grupo encontrou e as pessoas e os lugares que vocês já conhecem.',
    },
    {
      a: abaJ('personagem'),
      ir: vai(c, 'personagem'),
      t: c.Vm('meuPersonagem'),
      x: 'A sua ' + vmin('ficha') + ', que rola o dado ao clicar num número, e um caderno só seu: nem o ' + m + ' lê.',
    },
    {
      a: abaJ('mapa'),
      t: Vm('mapa'),
      x: 'O ' + vmin('mapa') + ' que o ' + m + ' mostrar, com o seu ' + vmin('token') + ' para mover.',
    },
    {
      a: abaJ('consulta'),
      ir: vai(c, 'consulta'),
      t: c.Vm('consulta'),
      x: 'O resumo das regras da ' + vmin('mesa') + ', para consultar no meio do jogo.',
    },
    {
      a: '.acts',
      ir: vai(c, 'diario'),
      t: 'Sempre à mão',
      x: 'No alto ficam a busca (tecla /), os dados e as rolagens e as Configurações.',
    },
    passoGuias(c),
    {
      a: '[aria-labelledby="passosJ"]',
      opc: true,
      ir: vai(c, 'diario'),
      t: 'Por onde começar',
      x:
        'Os primeiros passos, no Diário, levam à sua ' +
        vmin('ficha') +
        ', ao ' +
        vmin('mapa') +
        ' e aos dados. Bom jogo!',
    },
  ]
}

function guiaCampanha(c: Ctx): Passo[] {
  const ir = vai(c, 'home')
  const cp = c.vmin('campanha')
  return [
    {
      ir,
      t: 'A página da ' + cp,
      x: 'A apresentação da ' + cp + ' e o que você quer ter sempre à vista. Só você vê esta página.',
    },
    {
      a: '[data-nl-abre="cp"]',
      ir,
      t: 'Nome e apresentação',
      x: 'Clique no lápis para editar ali mesmo. Salva sozinho.',
    },
    {
      a: '.proxima',
      opc: true,
      ir,
      t: 'Próxima ' + c.vmin('sessao'),
      x: 'A próxima ' + c.vmin('sessao') + ' fica em destaque, pronta para abrir.',
    },
    {
      a: '[aria-labelledby="passosT"]',
      opc: true,
      ir,
      t: 'Primeiros passos',
      x: 'O que falta para a ' + cp + ' ficar pronta, com atalhos para cada passo.',
    },
    {
      a: '.seccols .sec-wrap[data-item]',
      opc: true,
      ir,
      t: 'Seções',
      x: 'Regras da casa, tom, o que quiser. Cada seção pode ser texto, lista ou cartões.',
    },
    { a: '.seccols .sec-wrap[data-item] .alca', opc: true, ir, t: 'Mudar a ordem', x: 'Arraste pelas três barrinhas.' },
    {
      a: '.seccols .sec-wrap[data-item] .edb',
      opc: true,
      ir,
      t: 'Editar e remover',
      x: 'O lápis edita a seção ali mesmo. Removeu sem querer? Dá para desfazer.',
    },
    { a: '#secAdd', ir, t: 'Nova seção', x: 'Escolha o tipo e a seção entra no fim.' },
    {
      a: '[aria-labelledby="idxT"]',
      opc: true,
      ir,
      t: 'Índice dos livros',
      x: 'Os capítulos dos seus livros. Clique numa página para abrir o PDF nela.',
    },
  ]
}

function guiaSessoes(c: Ctx): Passo[] {
  const { Vm, vmin } = c
  const ir = vai(c, 'sessoes')
  const s = vmin('sessao')
  const L: Passo[] = [
    { ir, t: Vm('sessoes'), x: 'Prepare cada ' + s + ' e conduza o jogo daqui.' },
    { a: '#sesNova', ir, t: 'Nova ' + s, x: 'Cria a próxima ' + s + '.' },
    { a: '.eps', opc: true, ir, t: 'A lista', x: 'Clique numa ' + s + ' para abrir.' },
  ]
  if (!c.sessoes.length) {
    L.push({ ir, t: 'Abra uma ' + s, x: 'Crie a primeira ' + s + ' e abra este tour de novo pelo botão ?.' })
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
    { a: '#sesEd, #sesMais', ir: quadro, t: 'Editar a ' + s, x: 'Título, número, resumo e data da ' + s + '.' },
    {
      a: '.cvwrap',
      ir: quadro,
      t: 'O ' + vmin('quadro'),
      x: 'As ' + vmin('cenas') + ' viram cartões, agrupados em ' + vmin('territorios') + ' do jeito que você preferir.',
    },
    {
      a: '.terr .card',
      opc: true,
      ir: quadro,
      t: 'O cartão da ' + vmin('cena'),
      x: 'Clique para abrir, arraste para mudar de lugar e marque a caixinha quando terminar.',
    },
    {
      a: '.terr .tl',
      opc: true,
      ir: quadro,
      t: Vm('territorios'),
      x: 'Arraste pelo nome para mover e use + ' + vmin('cena') + ' para criar uma dentro dele.',
    },
    {
      a: '.cvwrap .cvtools',
      ir: quadro,
      t: 'Zoom e ' + vmin('territorio') + ' novo',
      x: 'Aproximar, afastar, enquadrar tudo e ⬡ para criar um ' + vmin('territorio') + '.',
    },
    { a: '#railFloat', ir: quadro, t: 'O painel', x: 'Preparação, o elenco da ' + s + ' e as notas, sempre à mão.' },
    {
      a: '#railFloat [data-rb="obrig"]',
      ir: quadro,
      t: 'Não pode faltar',
      x: 'O que é essencial para a ' + s + ', para nada ficar para trás.',
    },
    {
      a: '#railFloat [data-rb="prep"]',
      ir: quadro,
      t: 'Preparação e eventos fixos',
      x: 'O que ter pronto e o que acontece de qualquer jeito.',
    },
    {
      a: '#railFloat [data-rb="npcs"]',
      opc: true,
      ir: quadro,
      t: 'O elenco da ' + s,
      x: 'Quem aparece nesta ' + s + '. O olho mostra aos ' + j + ' na hora; outro clique esconde.',
    },
    {
      a: '#iniBtn, #sesMais',
      ir: quadro,
      t: 'Iniciativa',
      x: 'Monte a ordem e passe a vez. Os ' + j + ' acompanham na tela deles.',
    },
    {
      a: '#momBtn, #sesMais',
      ir: quadro,
      t: 'Momentos da ' + vmin('mesa'),
      x: 'Início, combate, descanso e mais: a tela de todos reage junto.',
    },
    {
      a: '#libBtn',
      ir: quadro,
      t: 'Mostrar aos ' + j,
      x: 'Tudo o que os ' + j + ' veem, num lugar só. O olho de cada item faz o mesmo.',
    },
    {
      a: '#encBtn, #sesMais',
      ir: quadro,
      t: 'Encerrar',
      x: 'Fecha a ' + s + ', leva o que faltou para a próxima e convida a escrever o resumo.',
    },
    {
      a: '[data-vm="roteiro"]',
      ir: quadro,
      t: Vm('quadro') + ' ou ' + vmin('roteiro'),
      x: 'A mesma ' + s + ' em lista. Os dois valem para preparar e para jogar.',
    },
    { a: '.roteiro', ir: roteiro, t: 'O ' + vmin('roteiro'), x: 'Cada ' + vmin('cena') + ' abre e fecha no lugar.' },
    {
      a: '.roteiro .scn',
      opc: true,
      ir: roteiro,
      t: 'Os blocos da ' + vmin('cena'),
      x: 'Texto para ler em voz alta, quem está lá, testes, segredos, trilha, imagens e mais. Escolha o tipo e use + bloco.',
    },
    {
      ir: roteiro,
      t: 'Durante o jogo',
      x: 'Peça testes aos ' + j + ', toque a trilha com um clique e use as setas para passar de ' + vmin('cena') + '.',
    },
  )
  return L
}

function guiaElenco(c: Ctx): Passo[] {
  const ir = (k: string) => vai(c, 'elenco', k)
  const j = c.vmin('jogadores')
  return [
    { ir: ir('personagens'), t: 'Elenco', x: 'Cadastre uma vez e use em qualquer ' + c.vmin('sessao') + '.' },
    { a: '#view .mesanav', ir: ir('personagens'), t: 'As listas', x: 'Troque de lista por aqui.' },
    { a: '#elNovo', ir: ir('personagens'), t: 'Criar', x: 'Cria um item na lista aberta.' },
    {
      a: '.grid.pcs .pc',
      opc: true,
      ir: ir('personagens'),
      t: 'Personagens',
      x: 'Retrato, conceito, quem joga e notas. No ⋯, a ' + c.vmin('ficha') + ' e a página do livro.',
    },
    {
      a: '#fxNova',
      ir: ir('fichas'),
      t: c.Vm('fichas'),
      x:
        'As ' +
        c.vmin('fichas') +
        ' de jogo. O + cria em branco, de um PDF ou pelos livros. Abra uma para entregá-la a quem joga e adicionar o ' +
        c.vmin('token') +
        ' no ' +
        c.vmin('mapa') +
        '.',
    },
    {
      a: '#fxModelo',
      ir: ir('fichas'),
      t: 'Modelo',
      x:
        'A engrenagem abre o modelo, que define os campos das novas. No ⋯ de cada ' +
        c.vmin('ficha') +
        ', editar, usar como modelo ou apagar.',
    },
    {
      a: '#elNovo',
      ir: ir('pistas'),
      t: c.Vm('evidencias'),
      x: 'O que a ' + c.vmin('mesa') + ' vai descobrir. Crie aqui ou a partir de uma imagem da Biblioteca.',
    },
    {
      a: '.cadgrid .cad',
      opc: true,
      ir: ir('npcs'),
      t: 'NPCs, locais e ' + c.vmin('evidencias'),
      x: 'Clique no cartão para ver de perto. O lápis edita.',
    },
    {
      a: '.cadgrid [data-ellib]',
      opc: true,
      ir: ir('npcs'),
      t: 'Mostrar aos ' + j,
      x: 'O olho mostra o item aos ' + j + '. Outro clique esconde.',
    },
    {
      ir: ir('npcs'),
      t: 'O que a ' + c.vmin('mesa') + ' sabe',
      x:
        'No NPC, "O que a mesa pode saber" vai para os ' +
        j +
        ' quando você o mostra; "Só para você" fica só com você.',
    },
    {
      ir: ir('npcs'),
      t: 'Usar nas ' + c.vmin('sessoes'),
      x: 'Puxe do Elenco quem vai aparecer em cada ' + c.vmin('sessao') + '.',
    },
  ]
}

function guiaBiblioteca(c: Ctx): Passo[] {
  const ir = (k: string) => vai(c, 'biblioteca', k)
  const j = c.vmin('jogadores')
  return [
    {
      ir: ir('livros'),
      t: 'Biblioteca',
      x: 'Livros, trilha e imagens da ' + c.vmin('campanha') + '. Envie uma vez e abra de qualquer aparelho.',
    },
    { a: '[data-bib="livros"]', ir: ir('livros'), t: 'Livros', x: 'Os PDFs de regras e aventuras, com busca.' },
    { a: '#bbUp', ir: ir('livros'), t: 'Enviar', x: 'Escolha um ou vários arquivos.' },
    {
      a: '#bbList',
      ir: ir('livros'),
      t: 'Cada livro',
      x: 'O olho decide se os ' + j + ' podem abrir o livro. No ⋯ você renomeia, relê os capítulos ou remove.',
    },
    {
      a: '#view details > summary',
      opc: true,
      ir: ir('livros'),
      t: 'Avançado',
      x: 'Opções extras para livros muito grandes.',
    },
    {
      a: '[data-bib="trilha"]',
      ir: ir('trilha'),
      t: c.Vm('trilha'),
      x: 'Músicas e ambientes, organizados em categorias.',
    },
    {
      a: '#bbList',
      ir: ir('trilha'),
      t: 'Faixas e categorias',
      x: 'Toque cada faixa. No ⋯ dela você muda a categoria ou remove.',
    },
    { a: '[data-bib="imagens"]', ir: ir('imagens'), t: 'Imagens', x: 'Os ' + j + ' só veem as que você mostrar.' },
    {
      a: '#bbList [data-mais]',
      opc: true,
      ir: ir('imagens'),
      t: 'Criar ' + c.vmin('evidencia'),
      x: 'No ⋯ da imagem, ela vira uma ' + c.vmin('evidencia') + ' do Elenco, pronta para mostrar aos ' + j + '.',
    },
    {
      ir: ir('imagens'),
      t: 'Remover daqui não tem volta',
      x: 'Arquivo removido não volta, por isso o Grimório pergunta antes.',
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
      x: 'Exatamente o que os ' + j + ' veem. Daqui você publica os resumos.',
    },
    {
      a: '.gmstrip',
      ir: ir('resumos'),
      t: 'Mostrar aos ' + j,
      x: 'Escolhe o que aparece para eles. O olho de cada NPC, local e ' + c.vmin('evidencia') + ' faz o mesmo.',
    },
    {
      a: '#view .mesanav',
      ir: ir('resumos'),
      t: 'As partes',
      x:
        'Os ' +
        j +
        ' veem estas partes em cinco abas: Diário, Descobertas, ' +
        c.Vm('meuPersonagem') +
        ', ' +
        c.Vm('mapa') +
        ' e ' +
        c.Vm('consulta') +
        '.',
    },
    {
      a: '#mAddRes',
      ir: ir('resumos'),
      t: 'Resumos',
      x: 'Conte aos ' + j + ' o que aconteceu em cada ' + c.vmin('sessao') + '.',
    },
    {
      a: '#view [data-msec="ev"]',
      ir: ir('ev'),
      t: c.Vm('evidencias'),
      x: 'As ' + c.vmin('evidencias') + ' que você mostrou. Elas são criadas no Elenco.',
    },
    { a: '#view [data-msec="quem"]', ir: ir('quem'), t: 'Quem é quem', x: 'NPCs e locais que você mostrou.' },
    {
      a: '#view [data-msec="regras"]',
      ir: ir('regras'),
      t: c.Vm('referencia'),
      x: 'O resumo das regras, para consulta rápida.',
    },
    {
      ir: ir('resumos'),
      t: c.Vm('fichas'),
      x: 'As ' + c.vmin('fichas') + ' de todos ficam no Elenco › ' + c.Vm('fichas') + '.',
    },
    { a: '#mNotas', ir: ir('notas'), t: 'Minhas anotações', x: 'Um caderno só seu.' },
    { a: '#mPost', ir: ir('mural'), t: 'Mural', x: 'Recados para a ' + c.vmin('mesa') + ' toda.' },
    {
      a: '#view [data-msec="jogadores"]',
      ir: ir('jogadores'),
      t: c.Vm('jogadores'),
      x: 'Quem está na ' + c.vmin('mesa') + '. Clique numa pessoa para ver o perfil dela.',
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
      { a: '#mpNovo', ir, t: 'O primeiro ' + mp, x: 'Comece por um molde pronto, uma grade em branco ou uma imagem.' },
      { ir, t: 'O que dá para fazer', x: 'Depois de criar o primeiro, abra este tour de novo pelo botão ?.' },
    ]
  }
  return [
    {
      ir,
      t: Vm('mapa'),
      x: 'Um tabuleiro ao vivo. Prepare quantos ' + vmin('mapas') + ' quiser e mostre um de cada vez.',
    },
    { a: '#mpAtiva', ir, t: 'Mostrar aos ' + vmin('jogadores'), x: 'O chip ao lado do nome diz se eles estão vendo.' },
    {
      a: '#mpAjustes',
      opc: true,
      ir,
      t: 'Ajustes do ' + mp,
      x: 'Na engrenagem (no celular, em ⋯): imagem, grade e medidas, o tipo de névoa, o clima e as camadas.',
    },
    {
      a: '#mpPainelBtn',
      ir,
      t: 'O painel',
      x: 'Ele segue a ferramenta: os ' + vmin('tokens') + ' e os ' + vmin('mapas') + ', ou as opções do que você usa.',
    },
    {
      a: '#mpToken',
      opc: true,
      ir,
      t: 'Novo ' + tk,
      x:
        'No painel ou no Mais: avulso, de uma ficha ou de um NPC do elenco. Clique duas vezes num ' +
        tk +
        ' para editar.',
    },
    {
      a: '[data-mpf="selecionar"]',
      ir,
      t: 'Selecionar',
      x: 'Arraste para pegar vários itens. As ações aparecem no painel.',
    },
    {
      a: '#mpRapido',
      opc: true,
      ir,
      t: 'Ações rápidas',
      x:
        'Clique em algo do ' +
        mp +
        ' e as ações dele aparecem ao lado: dano e cura, efeitos, mostrar ou esconder, abrir e trancar portas.',
    },
    { a: '[data-mpf="ping"]', ir, t: 'Apontar', x: 'Clique num ponto para todos verem onde você quer chamar atenção.' },
    { a: '#mpRegua', ir, t: 'Régua', x: 'Meça em linha reta ou pelo caminho.' },
    { a: '#mpArea', ir, t: 'Áreas', x: 'Cone, círculo, linha ou explosão.' },
    { a: '#mpDesBtn', ir, t: 'Desenhar', x: 'Formas e desenho livre. Com uma delas, o painel mostra o estilo.' },
    {
      a: '[data-mpf="parede"]',
      ir,
      t: 'Paredes e portas',
      x: 'Um clique por ponto, Enter termina. No jogo, as portas abrem e fecham pelo painel, na parte Portas.',
    },
    {
      a: '[data-mpf="fog"]',
      ir,
      t: 'Névoa',
      x: 'Desenhe áreas para revelar ou cobrir. O tipo de névoa e o clima ficam nos ajustes.',
    },
    {
      a: '[data-mpf="pincel"]',
      ir,
      t: 'Pincel de névoa',
      x: 'Pinte para revelar ou cobrir. O tamanho e o formato aparecem no painel.',
    },
    {
      a: '#mpTranca',
      ir,
      t: 'Trancar tudo',
      x: 'O cadeado prende paredes, portas, desenhos e objetos de uma vez. Personagens e névoa continuam livres, e as portas ainda abrem pelo painel.',
    },
    { a: '#mpDesfaz', ir, t: 'Desfazer', x: 'Ctrl+Z desfaz a sua última ação.' },
    {
      a: '#mpMais',
      ir,
      t: 'Mais',
      x:
        'Novo ' +
        tk +
        ', histórico, ' +
        vmin('turno') +
        ', levar a visão de todos e outras opções. A tecla ? mostra os atalhos.',
    },
    {
      a: '#iniBtn',
      opc: true,
      ir,
      t: 'Iniciativa no ' + mp,
      x: 'A iniciativa também abre aqui, com quem está no ' + mp + '.',
    },
    {
      a: '#mpCena',
      opc: true,
      ir,
      t: Vm('mapa') + ' e ' + vmin('cena'),
      x: 'O botão leva à ' + vmin('cena') + ' ligada a este ' + mp + '.',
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
      t: 'Buscar',
      x: mestre
        ? 'Procura na ' + vmin('campanha') + ' e nos livros. Abre com / ou Ctrl+K.'
        : 'Procura em tudo o que o ' + vmin('mestre') + ' mostrou. Abre com / ou Ctrl+K.',
    },
    {
      ir,
      a: '#btnBusca',
      t: 'Ações e telas',
      x: mestre
        ? 'Digite o que quer fazer: "d20" rola, "nova ' +
          vmin('sessao') +
          '" cria, "mostrar" mostra aos ' +
          vmin('jogadores') +
          ', "vocabulário" leva às opções. Setas e Enter escolhem.'
        : 'Digite o que quer fazer: "d20" ou "2d6+3" rola, "tema" troca o visual, o nome de uma aba leva até ela. Setas e Enter escolhem.',
    },
  ]
  if (mestre) {
    L.push(
      {
        ir,
        a: '#btnBusca',
        t: 'Perguntar à IA',
        x: 'Quando disponível, a IA responde com base nos seus livros e cita a página.',
      },
      {
        ir,
        a: '#nbName, #btnTrilha',
        t: Vm('trilha'),
        x:
          'Com algo tocando, o nome da faixa ocupa o lugar do botão. Toca a trilha sonora da ' +
          vmin('sessao') +
          ' para a ' +
          vmin('mesa') +
          ' toda. Para tocar só para você, desligue "Tocar para a ' +
          vmin('mesa') +
          '" na janela.',
      },
    )
  }
  L.push({
    ir,
    a: '#nowbar',
    opc: true,
    t: 'Trilha do mundo',
    x: 'Cada tema tem um som de fundo próprio, que toca sozinho. Pause ou retome no topo ou na trilha sonora.',
  })
  if (!mestre)
    L.push({
      ir,
      t: 'A trilha do ' + vmin('mestre'),
      x: 'Quando o ' + vmin('mestre') + ' toca uma faixa, você ouve junto. O volume é só seu.',
    })
  L.push({
    ir,
    a: '#btnDados',
    t: 'Dados e rolagens',
    x:
      'Clique num dado ou escreva a rolagem, como 2d6+3. Embaixo ficam as rolagens da ' +
      vmin('mesa') +
      '; Deixar na tela as mantém num painel ao lado.' +
      (mestre ? ' Pedir teste manda um pedido aos ' + vmin('jogadores') + '.' : ''),
  })
  if (!mestre)
    L.push({ ir, t: 'Pedidos de teste', x: 'Quando o ' + vmin('mestre') + ' pedir um teste, é só clicar em Rolar.' })
  L.push(
    {
      ir,
      a: '#btnAmigos',
      t: 'Amigos',
      x: 'Os amigos, as conversas e os grupos. O número mostra mensagens e pedidos novos. Clique em você, no alto, para ver o seu perfil como os outros veem.',
    },
    {
      ir,
      a: '#btnAjustes',
      t: 'Configurações',
      x: mestre
        ? 'Tudo numa tela só, em grupos que abrem e fecham: Você (tema, sons e a sua conta) e Esta ' +
          vmin('campanha') +
          ' (geral, divulgação, ' +
          vmin('jogadores') +
          ' e convites, e o avançado). Dentro da ' +
          vmin('campanha') +
          ', o grupo dela já vem aberto.'
        : 'Tema, sons, tours e a sua conta, no grupo Você.',
    },
    {
      ir,
      a: '#btnAjustes',
      t: 'Notificações',
      x: 'Em Configurações › Notificações você escolhe o que chega como notificação e o que chega por e-mail.',
    },
    {
      ir,
      a: '#btnAmigos',
      t: 'Conquistas',
      x: 'No seu perfil, o botão Conquistas mostra o que você já fez no Grimório e deixa escolher até três insígnias. Uma conquista nova aparece num aviso no canto.',
    },
    { ir, a: '#btnAjustes', t: 'Suporte', x: 'Algum problema? Fale com a gente em Configurações › Suporte.' },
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
      { a: abaJ('diario'), ir: ir(), t: 'Diário', x: 'O que aconteceu em cada ' + vmin('sessao') + '.' },
      { a: '.reslist', opc: true, ir: ir(), t: 'Abrir um resumo', x: 'Clique no título para abrir.' },
      { a: '#mIni', opc: true, ir: ir(), t: 'Iniciativa', x: 'No combate, a ordem aparece no topo.' },
      { ir: ir(), t: 'Revelações', x: 'Quando o ' + m + ' revela algo novo, uma carta vira na sua tela.' },
      {
        a: parte('mural'),
        ir: ir('mural'),
        t: 'Mural',
        x: 'Recados para a ' + vmin('mesa') + ' toda, inclusive o ' + m + '.',
      },
      { a: '#mPost', ir: ir('mural'), t: 'Escrever', x: 'Escreva e publique. Você pode apagar os seus recados.' },
      {
        a: parte('jogadores'),
        ir: ir('jogadores'),
        t: Vm('jogadores'),
        x: 'Todo mundo da ' + vmin('mesa') + ', com a foto de cada um.',
      },
      {
        a: '#view .jogcard',
        opc: true,
        ir: ir('jogadores'),
        t: 'O perfil',
        x: 'Clique numa pessoa para ver o perfil dela e as campanhas. Dali você pede amizade.',
      },
    ],
    descobertas: [
      { a: abaJ('descobertas'), ir: ir(), t: Vm('evidencias'), x: 'Tudo o que o grupo encontrou.' },
      { a: '.evgrid', opc: true, ir: ir(), t: 'Ver de perto', x: 'Clique na imagem para ver em tela cheia.' },
      { a: '#btnBusca', ir: ir(), t: 'Procurar', x: 'A busca (tecla /) também acha as ' + vmin('evidencias') + '.' },
      {
        a: parte('quem'),
        ir: ir('quem'),
        t: 'Quem é quem',
        x: 'As pessoas e os lugares que vocês já conhecem.',
      },
      { a: '.qgrid', opc: true, ir: ir('quem'), t: 'Pessoas', x: 'O que se sabe de cada um.' },
      {
        a: '.mloc',
        opc: true,
        ir: ir('quem'),
        t: 'Lugares',
        x: 'Clique na imagem de um lugar para ver em tela cheia.',
      },
    ],
    personagem: [
      {
        a: abaJ('personagem'),
        ir: ir(),
        t: c.Vm('meuPersonagem'),
        x: 'As fichas dos seus personagens. Só você e o ' + m + ' veem.',
      },
      {
        a: '#fxNova',
        ir: ir(),
        t: 'Nova ' + vmin('ficha'),
        x: 'Em branco ou de um PDF (melhor com ficha preenchível). Dá para ter mais de uma.',
      },
      {
        a: '#fxList',
        ir: ir(),
        t: 'Usar a ' + vmin('ficha'),
        x:
          'Clique num número para rolar. O lápis de cada parte edita, e dali você põe o seu ' +
          vmin('token') +
          ' no ' +
          vmin('mapa') +
          '.',
      },
      { ir: ir(), t: 'Os campos', x: 'Textos, números, barras e caixas de marcar, organizados em seções.' },
      {
        a: parte('notas'),
        ir: ir('notas'),
        t: 'Minhas anotações',
        x: 'Um caderno só seu: nem o ' + m + ' lê.',
      },
      { a: '#mNotas', ir: ir('notas'), t: 'Escrever', x: 'Teorias, nomes, pistas soltas.' },
      { a: '#mNotaSave', ir: ir('notas'), t: 'Salvar', x: 'Guarda as suas anotações.' },
    ],
    consulta: [
      { a: abaJ('consulta'), ir: ir(), t: Vm('referencia'), x: 'O resumo das regras, para consultar durante o jogo.' },
      { a: '.reggrid', opc: true, ir: ir(), t: 'Por assunto', x: 'Regras organizadas por assunto.' },
      {
        a: '#btnBusca',
        ir: ir(),
        t: 'Achar no livro',
        x: 'A busca (tecla /) também procura nos livros que o ' + m + ' mostrou.',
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
    return [{ a: '.tabs [data-aba="mapa"]', ir, t: Vm('mapa'), x: 'O ' + m + ' ainda não mostrou nenhum ' + mp + '.' }]
  return [
    { a: '.tabs [data-aba="mapa"]', ir, t: Vm('mapa'), x: 'O ' + mp + ' que o ' + m + ' mostrar, ao vivo.' },
    { ir, t: 'Mover o seu ' + vmin('token'), x: 'Arraste o seu ' + vmin('token') + '. Ctrl + scroll dá zoom.' },
    { a: '#mpPainelBtn', ir, t: 'O painel', x: 'Os ' + vmin('tokens') + ' à vista. Clique num para centralizar.' },
    {
      a: '[data-mpf="ping"]',
      ir,
      t: 'Apontar',
      x: 'Clique num ponto para a ' + vmin('mesa') + ' toda ver onde você quer chamar atenção.',
    },
    { a: '#mpRegua', ir, t: 'Régua', x: 'Meça em linha reta ou pelo caminho.' },
    { a: '#mpArea', ir, t: 'Áreas', x: 'Cone, círculo, linha ou explosão.' },
    { a: '#mpDesfaz', ir, t: 'Desfazer', x: 'Ctrl+Z desfaz o seu último movimento.' },
    { a: '#mpMais', ir, t: 'Mais', x: 'Histórico e outras opções. A tecla ? mostra os atalhos.' },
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
  const passos = passosGuia(id, { ...v, cid, sessoes: lojaGuia.get().guia?.sessoes ?? [], mapas })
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
