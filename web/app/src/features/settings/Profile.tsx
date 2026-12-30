import { corta } from '@/shared/lib/text'
import { t as traduz } from '@/shared/i18n/i18n'
import { useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { escolherArquivos, upload } from '@/shared/lib/transfer'
import { aviso } from '@/shared/layers/layers'
import { recarregaSessao, useApp } from '@/shared/state/state'
import { Avatar } from '@/shared/ui/avatar'
import { reduzFoto } from '@/features/social/photo'
import {
  CartaoDoPerfil,
  Contatar,
  FundoDoMundo,
  temContato,
  useVestePele,
  type Contato,
} from '@/features/social/profile-window'
import { opcoesDeTema, useSouAdmin } from '@/theme/season-texts'
import { insigniasEscolhidas, useConquistas } from '@/features/social/achievements-state'

const BIO_MAX = 600
const SISTEMAS_MAX = 12

export type RascunhoDoPerfil = { bio: string; sistemas: string[]; todas: boolean; tema: string }

export function usePerfilProprio() {
  const eu = useApp((e) => e.eu)
  const [r, setR] = useState<RascunhoDoPerfil>(() => ({
    bio: eu?.bio ?? '',
    sistemas: eu?.sistemas ?? [],
    todas: eu?.perfilTodas ?? false,
    tema: eu?.perfilTema ?? '',
  }))
  return { eu, r, setR }
}

function contatoProprio(eu: NonNullable<ReturnType<typeof usePerfilProprio>['eu']>): Contato {
  const c: Contato = {}
  if (eu.telefone && eu.mostraWhatsapp !== false) c.whatsapp = eu.telefone.replace('+', '')
  if (eu.discord && eu.mostraDiscord !== false) {
    c.discord = eu.discord.id ?? ''
    c.discordNome = eu.discord.nome
  }
  if (eu.google?.email && eu.mostraGoogle) c.email = eu.google.email
  return c
}

export function PreviaDoPerfil({ r }: Readonly<{ r: RascunhoDoPerfil }>) {
  const eu = useApp((e) => e.eu)
  const ref = useVestePele<HTMLDivElement>(r.tema || undefined)
  const insignias = insigniasEscolhidas(useConquistas())
  if (!eu) return null
  const contato = contatoProprio(eu)
  return (
    <div className="perfiljan colcartao" ref={ref}>
      <FundoDoMundo tema={r.tema || undefined} key={r.tema} />
      <CartaoDoPerfil
        p={{
          id: eu.id,
          nome: eu.nome || eu.login,
          login: eu.login,
          foto: eu.foto,
          selos: eu.selos,
          bio: r.bio.trim(),
          sistemas: r.sistemas,
          insignias,
        }}
      />
      {temContato(contato) && <Contatar c={contato} previa />}
    </div>
  )
}

export function PerfilDaConta({
  r,
  setR,
}: Readonly<{ r: RascunhoDoPerfil; setR: (fn: (r: RascunhoDoPerfil) => RascunhoDoPerfil) => void }>) {
  const eu = useApp((e) => e.eu)
  const [novo, setNovo] = useState('')
  const [ocupado, setOcupado] = useState('')
  const temas = opcoesDeTema(useSouAdmin(), eu?.perfilTema ?? '')

  if (!eu) return null

  function trocaFoto(): void {
    escolherArquivos({ aceita: 'image/png,image/jpeg,image/webp', um: true })
      .then(async ([f]) => {
        if (!f) return
        setOcupado('foto')
        const blob = await reduzFoto(f)
        const fd = new FormData()
        fd.append('arquivo', blob, blob.type === 'image/webp' ? 'foto.webp' : 'foto.jpg')
        await upload('/api/perfil/foto', fd)
        await recarregaSessao()
        aviso(traduz('Foto trocada'), 'ok')
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(''))
  }

  function tiraFoto(): void {
    setOcupado('foto')
    api('/api/perfil/foto', { method: 'DELETE' })
      .then(() => recarregaSessao())
      .then(() => aviso(traduz('Foto tirada'), 'ok'))
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(''))
  }

  function poeSistema(): void {
    const s = corta(novo.trim(), 40)
    if (!s) return
    setR((x) =>
      x.sistemas.some((y) => y.toLowerCase() === s.toLowerCase()) || x.sistemas.length >= SISTEMAS_MAX
        ? x
        : { ...x, sistemas: [...x.sistemas, s] },
    )
    setNovo('')
  }

  function salva(): void {
    setOcupado('perfil')
    api('/api/perfil', {
      method: 'PUT',
      body: { bio: r.bio, sistemas: r.sistemas, perfilTodas: r.todas, perfilTema: r.tema },
    })
      .then(() => recarregaSessao())
      .then(() => aviso(traduz('Perfil salvo'), 'ok'))
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(''))
  }

  return (
    <section className="fld form" aria-labelledby="cnPerfilT" data-monta>
      <h3 className="flb" id="cnPerfilT">
        {traduz('Perfil')}
      </h3>
      <div className="pffoto">
        <Avatar p={{ id: eu.id, nome: eu.nome || eu.login, foto: eu.foto }} tam="g" />
        <div className="linha">
          <button
            type="button"
            className="btn sec m"
            id="cnFoto"
            disabled={ocupado === 'foto'}
            aria-busy={ocupado === 'foto' || undefined}
            onClick={trocaFoto}
          >
            {eu.foto ? traduz('Trocar a foto') : traduz('Adicionar uma foto')}
          </button>
          {eu.foto && (
            <button type="button" className="btn fant m" disabled={ocupado === 'foto'} onClick={tiraFoto}>
              {traduz('Tirar a foto')}
            </button>
          )}
        </div>
      </div>
      <div className="fc">
        <label className="flb" htmlFor="cnBio">
          {traduz('Sobre você')}
        </label>
        <textarea
          id="cnBio"
          className="inp"
          rows={4}
          maxLength={BIO_MAX}
          value={r.bio}
          placeholder={traduz('Como você gosta de jogar, há quanto tempo, o que procura numa mesa')}
          onChange={(e) => {
            const bio = e.target.value
            setR((x) => ({ ...x, bio }))
          }}
        />
        <span className="sm muted">
          {r.bio.length}/{BIO_MAX}
        </span>
      </div>
      <div className="fc">
        <label className="flb" htmlFor="cnSis">
          {traduz('Sistemas que conheço')}
        </label>
        {r.sistemas.length > 0 && (
          <ul className="chips pfsis" aria-label={traduz('Sistemas que conheço')}>
            {r.sistemas.map((s) => (
              <li key={s} className="chip">
                {s}
                <button
                  type="button"
                  className="chipx"
                  aria-label={traduz('Tirar {{s}}', { s })}
                  onClick={() => setR((x) => ({ ...x, sistemas: x.sistemas.filter((y) => y !== s) }))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="linha nowrap">
          <input
            id="cnSis"
            className="inp"
            maxLength={40}
            value={novo}
            disabled={r.sistemas.length >= SISTEMAS_MAX}
            placeholder={
              r.sistemas.length >= SISTEMAS_MAX
                ? traduz('Até {{SISTEMAS_MAX}} sistemas', { SISTEMAS_MAX })
                : traduz('Escreva e aperte Enter')
            }
            onChange={(e) => setNovo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault()
                poeSistema()
              }
            }}
          />
          <button type="button" className="btn fant m" disabled={!novo.trim()} onClick={poeSistema}>
            {traduz('Adicionar')}
          </button>
        </div>
      </div>
      <div className="fc">
        <label className="flb" htmlFor="cnTema">
          {traduz('Tema do perfil')}
        </label>
        <select
          id="cnTema"
          className="inp"
          value={r.tema}
          aria-describedby="cnTemaD"
          onChange={(e) => {
            const tema = e.target.value
            setR((x) => ({ ...x, tema }))
          }}
        >
          <option value="">{traduz('O de quem abre o perfil')}</option>
          {temas.map((t) => (
            <option key={t.id} value={t.id} disabled={t.trancado}>
              {t.nome}
            </option>
          ))}
        </select>
        <span className="dica" id="cnTemaD">
          {traduz('As cores com que os outros veem o seu perfil.')}
        </span>
      </div>
      <label className="sw">
        <input
          type="checkbox"
          role="switch"
          id="cnTodas"
          checked={r.todas}
          aria-describedby="cnTodasD"
          onChange={(e) => {
            const todas = e.target.checked
            setR((x) => ({ ...x, todas }))
          }}
        />
        <span>{traduz('Mostrar todas as minhas campanhas no perfil')}</span>
        <span className="dica" id="cnTodasD">
          {r.todas
            ? traduz('Quem abre o seu perfil vê todas as campanhas em que você está.')
            : traduz('Desligado, aparecem só as campanhas abertas e as que vocês dividem.')}
        </span>
      </label>
      <div className="linha">
        <button
          type="button"
          className="btn sec m"
          id="cnPerfilOk"
          disabled={ocupado === 'perfil'}
          aria-busy={ocupado === 'perfil' || undefined}
          onClick={salva}
        >
          {traduz('Salvar o perfil')}
        </button>
      </div>
    </section>
  )
}
