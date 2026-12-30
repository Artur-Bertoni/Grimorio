import { useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso } from '@/shared/layers/layers'
import {
  guardaCanal,
  useCanalDoDiscord,
  type AvisoDoCanal,
  type CanalDoDiscord as Canal,
} from '@/shared/state/discord-channel'
import { useVocab } from '@/shared/state/state'
import { Campo } from '@/shared/ui/page'
import { t, traduzDaApi } from '@/shared/i18n/i18n'

/* ---------- AVISOS NO DISCORD ---------- */

const AVISOS: { k: AvisoDoCanal; rot: () => string }[] = [
  { k: 'agenda', rot: () => t('Data marcada, remarcada ou desmarcada') },
  { k: 'lembrete', rot: () => t('Lembrete na véspera') },
  { k: 'resumo', rot: () => t('Resumos que eu mandar') },
]

export function CanalDoDiscord({ cid }: Readonly<{ cid: number }>) {
  const canal = useCanalDoDiscord(cid)
  const { vmin } = useVocab()
  const [endereco, setEndereco] = useState('')
  const [troca, setTroca] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  if (!canal) return null
  const rota = '/api/c/' + cid + '/discord'

  function faz(p: Promise<Canal>, ok: string): Promise<void> {
    setOcupado(true)
    return p
      .then((c) => {
        guardaCanal(cid, c)
        setEndereco('')
        setTroca(false)
        aviso(ok, 'ok')
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(false))
  }

  const grava = (avisos: AvisoDoCanal[], ok: string) =>
    faz(api<Canal>(rota, { method: 'PUT', body: { endereco: endereco.trim(), avisos } }), ok)

  function testa(): void {
    setOcupado(true)
    api<{ ok: boolean; canal: Canal }>(rota + '/teste', { method: 'POST' })
      .then((r) => {
        guardaCanal(cid, r.canal)
        if (r.ok) aviso(t('Mandei uma mensagem no canal'), 'ok')
        else aviso(traduzDaApi(r.canal.falha) || t('Não consegui falar com o Discord'), 'erro')
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(false))
  }

  const pede = !canal.ligado || troca
  return (
    <section className="fld form" aria-labelledby="caDiscT" data-monta>
      <h3 className="flb" id="caDiscT">
        {t('Avisos no Discord')}
      </h3>
      <p className="sm muted m0">
        {t('O Grimório escreve num canal do seu servidor quando a {{mesa}} tem novidade.', { mesa: vmin('mesa') })}
      </p>
      {canal.falha && (
        <p className="sm agfalha" role="status">
          {traduzDaApi(canal.falha)}
        </p>
      )}
      {pede && (
        <>
          <Campo
            id="caDisc"
            rotulo={t('Endereço do webhook')}
            valor={endereco}
            muda={setEndereco}
            placeholder="https://discord.com/api/webhooks/…"
            dica={t('No Discord: Editar canal › Integrações › Webhooks › Novo webhook › Copiar URL do webhook.')}
          />
          <div className="linha">
            <button
              type="button"
              className="btn sec m"
              id="caDiscOk"
              disabled={ocupado || !endereco.trim()}
              onClick={() => void grava(canal.avisos, t('Canal ligado'))}
            >
              {t('Ligar o canal')}
            </button>
            {troca && (
              <button type="button" className="btn fant m" onClick={() => setTroca(false)}>
                {t('Cancelar')}
              </button>
            )}
          </div>
        </>
      )}
      {canal.ligado && !troca && (
        <>
          {AVISOS.map((a) => (
            <label key={a.k} className="sw">
              <input
                type="checkbox"
                role="switch"
                data-canal={a.k}
                checked={canal.avisos.includes(a.k)}
                disabled={ocupado}
                onChange={(e) => {
                  const liga = e.target.checked
                  void grava(
                    AVISOS.map((x) => x.k).filter((k) => (k === a.k ? liga : canal.avisos.includes(k))),
                    t('Avisos atualizados'),
                  )
                }}
              />
              <span>{a.rot()}</span>
            </label>
          ))}
          <div className="linha">
            <button type="button" className="btn sec m" id="caDiscTeste" disabled={ocupado} onClick={testa}>
              {t('Mandar um teste')}
            </button>
            <button type="button" className="btn fant m" onClick={() => setTroca(true)}>
              {t('Trocar o canal')}
            </button>
            <button
              type="button"
              className="tbtn d"
              id="caDiscSai"
              disabled={ocupado}
              onClick={() => void faz(api<Canal>(rota, { method: 'DELETE' }), t('Canal desligado'))}
            >
              {t('Desligar')}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
