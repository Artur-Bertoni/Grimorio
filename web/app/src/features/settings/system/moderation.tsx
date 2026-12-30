import { useCallback, useEffect, useState } from 'react'
import { t } from '@/shared/i18n/i18n'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { formulario, type CampoForm } from '@/shared/forms/form'
import { janela } from '@/shared/layers/layers'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { abrePerfil } from '@/features/social/profile-window'
import { dataHora, emLista, falhou, useCarga } from './common'

/* ---------- MENSAGENS LIDAS ---------- */

type Lida = { id: number; de: number; nome?: string; texto: string; original?: string; em: number }

function ListaLida({ l }: Readonly<{ l: readonly Lida[] }>) {
  if (!l.length) return <p className="empty">{t('Nenhuma mensagem.')}</p>
  return (
    <ol className="modmsgs">
      {l.map((m) => (
        <li key={m.id}>
          <span className="modquem">
            <b>{m.nome ?? '?'}</b> <time className="sm muted">{dataHora(m.em)}</time>
          </span>
          <span className="modtexto">{m.texto}</span>
          {m.original && (
            <span className="sm muted modtexto">{t('Antes de editar: {{texto}}', { texto: m.original })}</span>
          )}
        </li>
      ))}
    </ol>
  )
}

/* ---------- DENUNCIA ---------- */

type Trecho = { tipo: string; texto: string; quem: Pessoa | null; alvo: Pessoa | null; mensagens?: Lida[] }

function Envolvido({ rotulo, p }: Readonly<{ rotulo: string; p: Pessoa | null }>) {
  return (
    <div className="modpessoa">
      <span className="flb">{rotulo}</span>
      {p ? (
        <button type="button" className="perfilamigo" onClick={(e) => abrePerfil(p.id, e.currentTarget)}>
          <Avatar p={p} tam="p" />
          <span>{p.nome}</span>
        </button>
      ) : (
        <span className="muted sm">{t('Conta apagada')}</span>
      )}
    </div>
  )
}

function CorpoDaDenuncia({ id }: Readonly<{ id: number }>) {
  const [d, setD] = useState<Trecho | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    setErro('')
    api<Trecho>('/api/admin/denuncias/' + id)
      .then(setD)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [id])
  useEffect(carrega, [carrega])
  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!d) return <CarregandoLista linhas={4} />
  return (
    <div className="modjan">
      <div className="linha">
        <Envolvido rotulo={t('Denunciado')} p={d.alvo} />
        <Envolvido rotulo={t('Quem denunciou')} p={d.quem} />
      </div>
      <div>
        <span className="flb">{t('Motivo')}</span>
        <p className="m0">{d.tipo}</p>
        {d.texto && <p className="modtexto m0">{d.texto}</p>}
      </div>
      <div>
        <span className="flb">{t('Mensagens anexadas')}</span>
        {d.mensagens ? <ListaLida l={d.mensagens} /> : <p className="muted sm m0">{t('Nenhuma foi anexada.')}</p>}
      </div>
    </div>
  )
}

export function abreDenunciaRecebida(id: number, origem: Element): void {
  janela(t('Denúncia'), () => <CorpoDaDenuncia id={id} />, { origem })
}

/* ---------- LEITURA COM MOTIVO ---------- */

type Leitura = { alvo: string; mais: boolean; mensagens: Lida[] }

type PedidoDeLeitura = { a?: string; b?: string; grupo?: number; motivo: string; senha: string }

function JanelaLida({ inicial, pedido }: Readonly<{ inicial: Leitura; pedido: PedidoDeLeitura }>) {
  const [r, setR] = useState(inicial)
  const [ocupado, setOcupado] = useState(false)
  function anteriores(): void {
    setOcupado(true)
    api<Leitura>('/api/admin/conversas/ler', { method: 'POST', body: { ...pedido, antes: r.mensagens[0]?.id } })
      .then((x) => setR({ ...x, mensagens: [...x.mensagens, ...r.mensagens] }))
      .catch(falhou)
      .finally(() => setOcupado(false))
  }
  return (
    <div className="modjan">
      <p className="sm muted m0">{t('Esta leitura ficou no registro, com o seu nome e o motivo.')}</p>
      {r.mais && (
        <button type="button" className="btn fant m" disabled={ocupado} onClick={anteriores}>
          {t('Mensagens anteriores')}
        </button>
      )}
      <ListaLida l={r.mensagens} />
    </div>
  )
}

const DO_MOTIVO: CampoForm = {
  k: 'motivo',
  get rot() {
    return t('Motivo')
  },
  tipo: 'area',
  linhas: 3,
  obrig: true,
  get dica() {
    return t('Por exemplo, o pedido da polícia ou da Justiça. Fica no registro.')
  },
  valida: (v) => (String(v ?? '').trim().length < 20 ? t('Escreva pelo menos 20 letras.') : ''),
}

const DA_SENHA: CampoForm = {
  k: 'senha',
  get rot() {
    return t('Sua senha')
  },
  tipo: 'senha',
  obrig: true,
  larg: 'g',
  auto: 'current-password',
}

function pedeLeitura(campos: CampoForm[], base: { grupo?: number }, origem: Element, depois: () => void): void {
  formulario(
    t('Ler uma conversa'),
    [...campos, DO_MOTIVO, DA_SENHA],
    { a: '', b: '', motivo: '', senha: '' },
    {
      espera: true,
      origem,
      intro: (
        <p className="sm muted m0">
          {t('Só para um caso formal. Quem leu, quando e por quê fica guardado e não dá para apagar.')}
        </p>
      ),
      rotSalvar: t('Ler e registrar'),
      rotOcupado: t('Abrindo…'),
      salvar: async (w) => {
        const pedido = { ...w, ...base }
        const r = await api<Leitura>('/api/admin/conversas/ler', { method: 'POST', body: pedido })
        janela(r.alvo, () => <JanelaLida inicial={r} pedido={pedido} />)
        depois()
      },
    },
  )
}

function lerConversa(origem: Element, depois: () => void): void {
  pedeLeitura(
    [
      { k: 'a', rot: t('Login de uma pessoa'), obrig: true },
      { k: 'b', rot: t('Login da outra'), obrig: true },
    ],
    {},
    origem,
    depois,
  )
}

function lerGrupo(origem: Element, depois: () => void): void {
  formulario(
    t('Ler um grupo'),
    [{ k: 'login', rot: t('Login de alguém do grupo'), obrig: true, larg: 'g' }],
    { login: '' },
    {
      espera: true,
      origem,
      rotSalvar: t('Ver os grupos'),
      rotOcupado: t('Procurando…'),
      salvar: async (w) => {
        const l = await api<{ id: number; nome: string }[]>(
          '/api/admin/conversas/grupos?login=' + encodeURIComponent(w.login.trim()),
        )
        if (!l.length) throw new Error(t('Essa pessoa não está em nenhum grupo.'))
        janela(t('Grupos de {{login}}', { login: w.login.trim() }), (fechar) => (
          <ul className="modgrupos">
            {l.map((g) => (
              <li key={g.id}>
                <span>{g.nome}</span>
                <button
                  type="button"
                  className="btn sec m"
                  onClick={() => {
                    fechar()
                    pedeLeitura([], { grupo: g.id }, origem, depois)
                  }}
                >
                  {t('Ler')}
                </button>
              </li>
            ))}
          </ul>
        ))
      },
    },
  )
}

/* ---------- REGISTRO ---------- */

type Registro = { id: number; quem: string; acao: string; alvo: string; motivo: string; em: number }

function nomeDaAcao(a: string): string {
  if (a === 'ver-segredo') return t('viu um segredo')
  return a === 'ler-conversa' ? t('leu uma conversa') : t('abriu o trecho de uma denúncia')
}

export function CasosFormais() {
  const { dado, erro, recarrega } = useCarga<Registro[]>('/api/admin/registro', emLista)
  return (
    <section className="fld form mt-4" aria-labelledby="modCasosT" data-monta>
      <h3 className="flb" id="modCasosT">
        {t('Casos formais')}
      </h3>
      <p className="sm muted m0">
        {t('Sem denúncia, uma conversa só pode ser lida com motivo escrito e a sua senha.')}
      </p>
      <div className="linha">
        <button
          type="button"
          className="btn sec m"
          id="modLer"
          onClick={(e) => lerConversa(e.currentTarget, recarrega)}
        >
          {t('Ler uma conversa')}
        </button>
        <button type="button" className="btn sec m" id="modLerG" onClick={(e) => lerGrupo(e.currentTarget, recarrega)}>
          {t('Ler um grupo')}
        </button>
      </div>
      {erro && !dado && <ErroAoCarregar texto={t('Não consegui ler o registro.')} tentar={recarrega} />}
      {dado && (
        <details className="favanc" id="modReg">
          <summary>{t('Registro de leituras ({{n}})', { n: dado.length })}</summary>
          {dado.length ? (
            <ul className="modreg">
              {dado.map((x) => (
                <li key={x.id}>
                  <span>
                    <b>{x.quem}</b> {nomeDaAcao(x.acao)}: {x.alvo}
                  </span>
                  <time className="sm muted">{dataHora(x.em)}</time>
                  {x.motivo && <span className="sm muted">{x.motivo}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="sm muted">{t('Nada foi lido até agora.')}</p>
          )}
        </details>
      )}
    </section>
  )
}
