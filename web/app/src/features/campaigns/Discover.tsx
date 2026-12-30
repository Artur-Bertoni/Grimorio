import { t } from '@/shared/i18n/i18n'
import { compara } from '@/shared/i18n/format'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { FundoDoMundo, useVestePele } from '@/features/social/profile-window'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { norm } from '@/shared/lib/text'
import { navega, useRota } from '@/shared/navigation/navigation'
import { useVocab } from '@/shared/state/state'
import { paginaInicial } from '@/shared/state/pages'
import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { abreCampanhaPublica, CapaPublica, CorpoDoCartao, tomaFocoDoDescobrir } from './discover-window'
import { rotaDoDescobrir, type CampanhaPublica } from './discover-data'

const POR_PAGINA = 12

function Cartao({ c, mudou }: Readonly<{ c: CampanhaPublica; mudou: () => void }>) {
  const ref = useVestePele<HTMLButtonElement>(c.tema)
  const [vivo, setVivo] = useState(false)
  return (
    <button
      ref={ref}
      type="button"
      onPointerEnter={() => setVivo(true)}
      onPointerLeave={() => setVivo(false)}
      onFocus={() => setVivo(true)}
      onBlur={() => setVivo(false)}
      className={'ccard dccard' + (c.lotada ? ' dcfora' : '')}
      data-monta
      data-publica={c.id}
      onClick={(e) => abreCampanhaPublica(c.id, e.currentTarget, mudou)}
    >
      <FundoDoMundo tema={c.tema} vivo={vivo} />
      <span className="sr-only">{t('Ver')} </span>
      <CorpoDoCartao c={c} capa={<CapaPublica c={c} />} />
    </button>
  )
}

export function Descobrir() {
  const { vmin } = useVocab()
  const [lista, setLista] = useState<CampanhaPublica[] | null>(null)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [sistema, setSistema] = useState('')
  const [foco, setFoco] = useState<number | null>(tomaFocoDoDescobrir)

  const carrega = useCallback(() => {
    setErro('')
    api<CampanhaPublica[]>(rotaDoDescobrir())
      .then(setLista)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [])
  useEffect(carrega, [carrega])

  const rota = useRota()
  const pedida = rota.tela === 'campanhas' ? (rota.id ?? 0) : 0
  const pronta = !!lista
  useEffect(() => {
    if (!pedida || !pronta) return
    navega({ tela: 'campanhas', sub: 'descobrir' }, { substitui: true })
    abreCampanhaPublica(pedida, null, carrega)
  }, [pedida, pronta, carrega])

  const sistemas = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of lista ?? []) if (c.sistema.trim()) m.set(norm(c.sistema), c.sistema.trim())
    return [...m.values()].sort((a, b) => compara(a, b))
  }, [lista])

  const filtrada = useMemo(() => {
    const q = norm(busca)
    const s = norm(sistema)
    if (foco !== null) return (lista ?? []).filter((c) => c.id === foco)
    return (lista ?? []).filter(
      (c) =>
        (!s || norm(c.sistema) === s) &&
        (!q || norm(c.nome + ' ' + c.resumo + ' ' + c.sistema + ' ' + (c.mestre?.nome ?? '')).includes(q)),
    )
  }, [lista, busca, sistema, foco])

  const pag = usePaginacao('descobrir', filtrada, POR_PAGINA, t('Páginas do Descobrir'))

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!lista)
    return <CarregandoLista linhas={4} rotulo={t('Carregando as {{campanhas}}', { campanhas: vmin('campanhas') })} />
  if (!lista.length) {
    return (
      <Vazio chave="descobrir" monta>
        {t(
          'Nenhuma {{campanha}} aberta a novos {{jogadores}} agora. Quem mestra pode abrir a sua nas Configurações da {{campanha}}, em Divulgação.',
          { campanha: vmin('campanha'), jogadores: vmin('jogadores') },
        )}
      </Vazio>
    )
  }
  if (foco !== null) {
    const achada = filtrada[0]
    return (
      <>
        <div className="dcfoco linha" data-monta>
          <span className="muted">
            {achada
              ? t('Mostrando só {{nome}}.', { nome: achada.nome })
              : t('Esta {{campanha}} não está no Descobrir agora.', { campanha: vmin('campanha') })}
          </span>
          <button type="button" className="btn sec m" id="dcTodas" onClick={() => setFoco(null)}>
            {t('Ver todas')}
          </button>
        </div>
        {achada && (
          <div className="campgrid">
            <Cartao c={achada} mudou={carrega} />
          </div>
        )}
      </>
    )
  }
  return (
    <>
      <div className="dcfiltros" data-monta>
        <label className="sr-only" htmlFor="dcBusca">
          {t('Procurar {{campanhas}}', { campanhas: vmin('campanhas') })}
        </label>
        <input
          id="dcBusca"
          className="inp"
          type="search"
          value={busca}
          placeholder={t('Procurar por nome, {{mestre}} ou tema', { mestre: vmin('mestre') })}
          onChange={(e) => {
            setBusca(e.target.value)
            paginaInicial('descobrir')
          }}
        />
        {sistemas.length > 1 && (
          <fieldset className="fchips m0">
            <legend className="sr-only">{t('Sistema')}</legend>
            <button
              type="button"
              className="fchip"
              aria-pressed={!sistema}
              onClick={() => {
                setSistema('')
                paginaInicial('descobrir')
              }}
            >
              {t('Todos')}
            </button>
            {sistemas.map((s) => (
              <button
                key={s}
                type="button"
                className="fchip"
                aria-pressed={norm(sistema) === norm(s)}
                onClick={() => {
                  setSistema(s)
                  paginaInicial('descobrir')
                }}
              >
                {s}
              </button>
            ))}
          </fieldset>
        )}
      </div>
      {filtrada.length ? (
        <div className="campgrid">
          {pag.itens.map((c) => (
            <Cartao key={c.id} c={c} mudou={carrega} />
          ))}
        </div>
      ) : (
        <p className="muted">{t('Nada encontrado com esse filtro.')}</p>
      )}
      {pag.nav}
    </>
  )
}
