import { t } from '@/shared/i18n/i18n'
import type { Guia } from '@/shared/state/guide'

/* ---------- O FAROL QUE ACENDE SOZINHO ---------- */

export type IdsDoExemplo = {
  mapa: string
  bilhete: string
  carta: string
  fichas: Record<'nina' | 'tadeu' | 'ilda' | 'anselmo', string>
}

export const tituloDoExemplo = () => t('O farol que acende sozinho')

export const bilheteDoExemplo = () => t('Não suba depois das onze.\nEla não gosta de ser vista acordando.\n\nA.')

const CORES = { vila: '#c9a227', farol: '#4a8fa8' }

export function guiaDoExemplo(x: IdsDoExemplo): Guia {
  return {
    versao: 3,
    trilhaCategorias: [],
    campanha: {
      titulo: tituloDoExemplo(),
      sistema: t('Qualquer sistema'),
      apresentacao: t(
        'Faz três noites que o farol abandonado de Porto Raso acende às onze. Ninguém na vila tem a chave, e ninguém quer falar do faroleiro.',
      ),
      vocab: {},
      sinonimos: {},
      canonicas: {},
      categoriasBusca: [],
      indiceAS: [],
      secoes: [
        {
          id: 'qex1',
          titulo: t('Como usar esta aventura'),
          tipo: 'lista',
          texto: '',
          itens: [
            t('Ela é sua: mude, apague e quebre o que quiser.'),
            t('Em Sessões está uma noite inteira de jogo, em quatro cenas.'),
            t('No Elenco, abra a Nina para ver uma história e uma ficha juntas.'),
            t('No Mapa, aperte “Mostrar aos jogadores” e veja o que acontece com a névoa.'),
          ],
        },
        {
          id: 'qex2',
          titulo: t('A verdade'),
          tipo: 'texto',
          texto: t(
            'Anselmo não morreu. Ele se esconde no alto do farol e acende a luz para o barco que levou a filha dele, há vinte anos. O barco nunca voltou. O que responde à luz, do outro lado da água, não é um barco.',
          ),
          itens: [],
        },
        {
          id: 'qex3',
          titulo: t('O tom'),
          tipo: 'cartoes',
          texto: '',
          itens: [
            { t: t('Mar'), d: t('Sempre presente: no vento, no sal da mesa, no fim de toda conversa.') },
            { t: t('Silêncio'), d: t('A vila sabe mais do que diz. Deixe as pausas trabalharem.') },
            { t: t('Escolha'), d: t('No fim, apagar a luz é tão difícil quanto deixá-la acesa.') },
          ],
        },
      ],
      referencia: [
        {
          t: t('Testes'),
          itens: [
            t('Fácil: quase todo mundo consegue.'),
            t('Difícil: só quem é bom nisso.'),
            t('Falhou? A história anda, mas custa tempo ou barulho.'),
          ],
        },
        { t: t('O relógio'), itens: [t('A luz acende às onze.'), t('Meia-noite: algo chega à praia.')] },
      ],
    },
    elenco: {
      personagens: [
        {
          id: 'pex1',
          nome: t('Nina Valente'),
          subtitulo: t('Cartógrafa sem paciência'),
          img: '',
          imgAlt: '',
          etiquetas: t('curiosa, míope, corajosa demais'),
          notas: t('Veio desenhar a costa e achou um farol que não está em mapa nenhum desde 1998.'),
          ref: '',
          fichas: [],
          fichaId: x.fichas.nina,
        },
        {
          id: 'pex2',
          nome: t('Tadeu Rocha'),
          subtitulo: t('Mergulhador aposentado'),
          img: '',
          imgAlt: '',
          etiquetas: t('calmo, forte, supersticioso'),
          notas: t('Conhecia Anselmo. Os dois brigaram na noite em que o barco saiu.'),
          ref: '',
          fichas: [],
          fichaId: x.fichas.tadeu,
        },
      ],
      npcs: [
        {
          id: 'nex1',
          nome: t('Dona Ilda'),
          img: '',
          desc: t('Dona da taverna Rede Seca. Serve bem, responde pouco.'),
          segredo: t('Leva comida ao farol toda quinta. Sabe que Anselmo está vivo.'),
          fichaId: x.fichas.ilda,
        },
        {
          id: 'nex2',
          nome: t('Anselmo'),
          img: '',
          desc: t('O velho faroleiro. Dizem que se afogou.'),
          segredo: t('Vive no alto do farol e jura que a filha responde à luz.'),
          fichaId: x.fichas.anselmo,
        },
      ],
      locais: [
        {
          id: 'lex1',
          nome: t('Taverna Rede Seca'),
          img: '',
          desc: t('Teto baixo, lampiões e um relógio parado às onze.'),
          mapaId: x.mapa,
        },
        { id: 'lex2', nome: t('O farol'), img: '', desc: t('Cento e doze degraus. A porta está trancada por dentro.') },
      ],
      pistas: [
        {
          id: 'kex1',
          nome: t('Bilhete debaixo do copo'),
          img: x.bilhete,
          texto: t('Letra tremida, papel ainda úmido.'),
        },
        {
          id: 'kex2',
          nome: t('Carta náutica riscada'),
          img: x.carta,
          texto: t('Uma rota até o farol, repetida vinte vezes por cima dela mesma.'),
        },
      ],
    },
    sessoes: [
      {
        id: 'sex1',
        numero: 1,
        titulo: t('Às onze em ponto'),
        status: 'planejada',
        resumo: t('O grupo chega a Porto Raso, descobre quem acende a luz e decide se ela continua acesa.'),
        territorios: [
          { id: 'tex1', nome: t('A vila'), cor: CORES.vila, padrao: true },
          { id: 'tex2', nome: t('O farol'), cor: CORES.farol },
        ],
        prep: { terPronto: [t('O bilhete, para mostrar na hora certa')], mecanicas: [] },
        eventosFixos: { intro: '', lista: [t('Às onze, a luz acende'), t('À meia-noite, algo chega à praia')] },
        plantado: t('O relógio da taverna está parado às onze: a mesma hora em que o barco saiu.'),
        npcIds: ['nex1', 'nex2'],
        localIds: ['lex1', 'lex2'],
        pistaIds: ['kex1', 'kex2'],
        cenas: [
          {
            id: 'cex1',
            n: t('Cena 1'),
            titulo: t('A Rede Seca'),
            territorio: 'tex1',
            feito: false,
            blocos: [
              {
                tipo: 'leitura',
                rotulo: t('PARA LER'),
                nota: '',
                texto: t(
                  'O ônibus vai embora antes de vocês pegarem as malas. A única janela acesa é a da taverna.\nLá dentro, a conversa para. Um relógio na parede marca onze horas. Ainda são oito.',
                ),
              },
              {
                tipo: 'quem',
                rotulo: t('QUEM ESTÁ LÁ'),
                itens: [{ t: t('Dona Ilda, atrás do balcão'), motiva: t('que ninguém suba ao farol') }],
              },
              {
                tipo: 'testes',
                rotulo: t('TESTES'),
                itens: [
                  {
                    p: t('Atenção'),
                    t: t('Notar o bilhete debaixo do copo'),
                    f: [t('Fácil · acham o papel'), t('Difícil · veem que Ilda também notou')],
                  },
                ],
              },
              {
                tipo: 'avancar',
                rotulo: t('PARA AVANÇAR'),
                itens: [{ t: t('Alguém lê o bilhete'), tipo: 'pista', sub: [] }],
              },
            ],
          },
          {
            id: 'cex2',
            n: t('Cena 2'),
            titulo: t('O que a vila não diz'),
            territorio: 'tex1',
            feito: false,
            blocos: [
              {
                tipo: 'lista',
                rotulo: t('QUEM FALA, FALA ISTO'),
                itens: [
                  t('O faroleiro se afogou. Ninguém achou o corpo.'),
                  t('A filha dele saiu de barco numa noite sem lua.'),
                  t('Ilda compra comida para dois.'),
                ],
              },
              {
                tipo: 'nota',
                rotulo: t('SÓ PARA VOCÊ'),
                texto: t('Se pressionarem Ilda com carinho, ela entrega a chave.'),
              },
            ],
          },
          {
            id: 'cex3',
            n: t('Cena 3'),
            titulo: t('Cento e doze degraus'),
            territorio: 'tex2',
            feito: false,
            forcado: true,
            blocos: [
              {
                tipo: 'leitura',
                rotulo: t('PARA LER'),
                nota: '',
                texto: t(
                  'A escada sobe em caracol. A cada volta, o mar fica mais baixo e a respiração lá em cima, mais alta.\nSão onze horas. A luz acende.',
                ),
              },
              {
                tipo: 'testes',
                rotulo: t('TESTES'),
                itens: [
                  {
                    p: t('Fôlego'),
                    t: t('Subir antes que a porta feche'),
                    f: [t('Falhou · chegam, mas fazendo barulho')],
                  },
                ],
              },
            ],
          },
          {
            id: 'cex4',
            n: t('Cena 4'),
            titulo: t('A resposta'),
            territorio: 'tex2',
            feito: false,
            blocos: [
              {
                tipo: 'dialogo',
                rotulo: t('ANSELMO'),
                itens: [
                  { quem: t('Anselmo'), fala: t('Contem comigo. Um, dois, três…') },
                  { quem: t('Anselmo'), fala: t('Viram? Ela pisca de volta.') },
                ],
              },
              {
                tipo: 'avancar',
                rotulo: t('A ESCOLHA'),
                itens: [
                  { t: t('Apagar a luz'), tipo: 'gancho', sub: [t('A praia fica em silêncio. Anselmo nunca perdoa.')] },
                  { t: t('Deixar acesa'), tipo: 'gancho', sub: [t('Algo encalha na areia. Tem o vestido da menina.')] },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'sex2',
        numero: 2,
        titulo: t('O que veio na maré'),
        status: 'planejada',
        resumo: t('Escreva aqui o que acontece depois da escolha da primeira sessão.'),
        territorios: [{ id: 'tex3', nome: t('A praia'), cor: CORES.farol, padrao: true }],
        prep: { terPronto: [], mecanicas: [] },
        eventosFixos: { intro: '', lista: [] },
        plantado: '',
        npcIds: ['nex2'],
        localIds: [],
        pistaIds: [],
        cenas: [],
      },
    ],
  }
}

/* ---------- FICHAS ---------- */

type CampoExemplo = {
  sec: string
  rot: string
  tipo: 'texto' | 'num' | 'barra' | 'area' | 'inv'
  val: string
  max: string
}

export type FichaExemplo = { chave: keyof IdsDoExemplo['fichas']; nome: string; campos: CampoExemplo[] }

function ficha(
  chave: FichaExemplo['chave'],
  nome: string,
  conceito: string,
  n: Readonly<{ vida: number; corpo: number; mente: number; labia: number }>,
  itens: string,
): FichaExemplo {
  const num = (rot: string, v: number): CampoExemplo => ({
    sec: t('Atributos'),
    rot,
    tipo: 'num',
    val: String(v),
    max: '',
  })
  return {
    chave,
    nome,
    campos: [
      { sec: t('Identidade'), rot: t('Conceito'), tipo: 'texto', val: conceito, max: '' },
      { sec: t('Recursos'), rot: t('Vida'), tipo: 'barra', val: String(n.vida), max: String(n.vida) },
      num(t('Corpo'), n.corpo),
      num(t('Mente'), n.mente),
      num(t('Lábia'), n.labia),
      { sec: t('Equipamento'), rot: t('Itens'), tipo: 'inv', val: itens, max: '' },
    ],
  }
}

export const fichasDoExemplo = (): FichaExemplo[] => [
  ficha(
    'nina',
    t('Nina Valente'),
    t('Cartógrafa sem paciência'),
    { vida: 10, corpo: 1, mente: 4, labia: 2 },
    t('Bússola\nLápis\nLanterna fraca'),
  ),
  ficha(
    'tadeu',
    t('Tadeu Rocha'),
    t('Mergulhador aposentado'),
    { vida: 14, corpo: 4, mente: 1, labia: 2 },
    t('Faca de mergulho\nCorda\nMedalha de santo'),
  ),
  ficha('ilda', t('Dona Ilda'), t('Dona da taverna'), { vida: 8, corpo: 1, mente: 3, labia: 4 }, t('Chave do farol')),
  ficha(
    'anselmo',
    t('Anselmo'),
    t('Faroleiro'),
    { vida: 9, corpo: 2, mente: 3, labia: 1 },
    t('Óleo de lamparina\nCaderno'),
  ),
]
