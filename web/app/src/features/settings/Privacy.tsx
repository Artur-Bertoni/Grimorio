import { useEffect, useState } from 'react'
import { lerLocal } from '@/shared/state/store'
import { aviso } from '@/shared/layers/layers'
import { desligaPush, estadoPush, ligaPush, type EstadoPush } from '@/features/social/push'

function Interruptor({
  id,
  ligado,
  muda,
  rotulo,
  dica,
}: Readonly<{ id: string; ligado: boolean; muda: (v: boolean) => void; rotulo: string; dica: string }>) {
  return (
    <label className="sw">
      <input
        type="checkbox"
        role="switch"
        id={id}
        checked={ligado}
        aria-describedby={id + 'D'}
        onChange={(e) => muda(e.target.checked)}
      />
      <span>{rotulo}</span>
      <span className="dica" id={id + 'D'}>
        {dica}
      </span>
    </label>
  )
}

const DICA_PUSH: Record<EstadoPush, string> = {
  'sem-suporte': 'Este navegador não mostra notificações. No iPhone, instale o Grimório na tela de início primeiro.',
  negado: 'As notificações estão bloqueadas para este site. Libere nas permissões do navegador e volte aqui.',
  ligado: 'Pedidos para entrar nas suas campanhas, pedidos de amizade e mensagens chegam mesmo com o site fechado.',
  desligado: 'Pedidos para entrar nas suas campanhas, pedidos de amizade e mensagens chegam mesmo com o site fechado.',
}

function Notificacoes() {
  const [estado, setEstado] = useState<EstadoPush | null>(null)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    estadoPush()
      .then(setEstado)
      .catch(() => setEstado('sem-suporte'))
  }, [])
  if (!estado) return null
  return (
    <label className="sw">
      <input
        type="checkbox"
        role="switch"
        id="pvPush"
        checked={estado === 'ligado'}
        disabled={ocupado || estado === 'sem-suporte' || estado === 'negado'}
        aria-describedby="pvPushD"
        onChange={(e) => {
          const liga = e.target.checked
          const faz = liga ? ligaPush : desligaPush
          setOcupado(true)
          faz()
            .then((novo) => {
              setEstado(novo)
              if (novo === 'ligado') aviso('Notificações ligadas neste aparelho', 'ok')
              else if (novo === 'negado') aviso('O navegador bloqueou as notificações.', 'aviso')
              else if (!liga) aviso('Notificações desligadas neste aparelho', 'ok')
            })
            .catch(() => aviso('Não consegui ligar as notificações agora.', 'erro'))
            .finally(() => setOcupado(false))
        }}
      />
      <span>Notificações neste aparelho</span>
      <span className="dica" id="pvPushD">
        {DICA_PUSH[estado]}
      </span>
    </label>
  )
}

export function Privacidade() {
  const [metricas, setMetricas] = useState(() => lerLocal('grim_metricas') !== '0')
  const [atalhos, setAtalhos] = useState(() => lerLocal('grim_atalhos') !== '0')

  function grava(chave: string, ligado: boolean): void {
    try {
      localStorage.setItem(chave, ligado ? '1' : '0')
    } catch {
      aviso('Não consegui guardar a escolha neste aparelho.', 'erro')
    }
  }

  return (
    <>
      <div className="form" data-monta>
        <Notificacoes />
        <Interruptor
          id="pvMetricas"
          ligado={metricas}
          rotulo="Contar meu uso de forma anônima"
          dica="Ajuda a saber o que é mais usado. Ninguém é identificado."
          muda={(v) => {
            setMetricas(v)
            grava('grim_metricas', v)
            aviso(v ? 'Contagem de uso ligada' : 'Contagem de uso desligada', 'ok')
          }}
        />
        <Interruptor
          id="pvAtalhos"
          ligado={atalhos}
          rotulo="Atalhos de uma tecla (a tecla / abre a busca)"
          dica="Desligue se usa leitor de tela ou comando de voz. Ctrl+K continua abrindo a busca."
          muda={(v) => {
            setAtalhos(v)
            grava('grim_atalhos', v)
            aviso(v ? 'Atalhos de uma tecla ligados' : 'Atalhos de uma tecla desligados', 'ok')
          }}
        />
      </div>
      <p className="sm muted mt-4" data-monta>
        Vale para este aparelho. Veja a{' '}
        <a className="dourado" href="/privacidade" target="_blank" rel="noopener">
          política de privacidade
        </a>{' '}
        e os{' '}
        <a className="dourado" href="/termos" target="_blank" rel="noopener">
          termos de uso
        </a>
        .
      </p>
    </>
  )
}
