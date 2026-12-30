import { t } from '@/shared/i18n/i18n'
import type { ReactNode } from 'react'
import { criaVocab } from '@/shared/lib/vocab'

/* ---------- CATALOGO ---------- */

export type InsigniaDoPerfil = { id: string; nivel: number }

export type InfoConquista = { nome: string; oque: string; traco: ReactNode; unica?: boolean }

export const NIVEIS = () => ['', t('Bronze'), t('Prata'), t('Ouro')] as const

const TRACOS: Record<string, ReactNode> = {
  sessoes: (
    <>
      <path d="M5.5 4.5h10a2 2 0 0 1 2 2V20h-10a2 2 0 0 1-2-2z" />
      <path d="M5.5 18a2 2 0 0 1 2-2h10M9.5 8.5h4.5M9.5 11.5h3" />
    </>
  ),
  mestra: (
    <>
      <path d="M4.5 17 3.5 8l4.8 3.4L12 5.5l3.7 5.9L20.5 8l-1 9z" />
      <path d="M5 20h14" />
    </>
  ),
  joga: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </>
  ),
  dados: (
    <>
      <rect x="4.5" y="4.5" width="15" height="15" rx="2.5" />
      <path d="M9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01" strokeWidth="2.6" />
    </>
  ),
  mapas: (
    <>
      <path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" />
      <path d="M9 4.5v13M15 6.5v13" />
    </>
  ),
  fichas: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="1.5" />
      <circle cx="12" cy="9.5" r="2.5" />
      <path d="M8.5 16.5c.5-2 1.8-3 3.5-3s3 1 3.5 3" />
    </>
  ),
  amigos: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8" />
      <circle cx="16.5" cy="9" r="2.3" />
      <path d="M15.6 14.3c2.3-.2 4.2 1.3 4.9 4.2" />
    </>
  ),
  mensagens: (
    <>
      <path d="M4.5 5.5h15v10h-8L7 19v-3.5H4.5z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </>
  ),
  guias: (
    <>
      <path d="M12 3.5v17" />
      <path d="M5 5.5h10.5L18 8l-2.5 2.5H5zM19 13H8.5L6 15.5 8.5 18H19z" />
    </>
  ),
  apoio: (
    <>
      <path d="M12 19.5s-7-4.3-7-9.3A3.7 3.7 0 0 1 12 8.4a3.7 3.7 0 0 1 7 1.8c0 5-7 9.3-7 9.3z" />
      <path d="M12 2.5v2.2M7.2 4.2l1 1.6M16.8 4.2l-1 1.6" />
    </>
  ),
}

export function catalogoDeConquistas(): Record<string, InfoConquista> {
  const { Vm, vmin } = criaVocab(undefined)
  return {
    sessoes: {
      nome: t('Crônicas'),
      oque: t('{{sessoes}} encerradas como {{mestre}}', { sessoes: Vm('sessoes'), mestre: vmin('mestre') }),
      traco: TRACOS.sessoes,
    },
    mestra: {
      nome: t('Mundos'),
      oque: t('{{campanhas}} que você mestra', { campanhas: Vm('campanhas') }),
      traco: TRACOS.mestra,
    },
    joga: {
      nome: t('Jornadas'),
      oque: t('{{campanhas}} em que você joga', { campanhas: Vm('campanhas') }),
      traco: TRACOS.joga,
    },
    dados: { nome: t('Sorte lançada'), oque: t('Rolagens de dados'), traco: TRACOS.dados },
    mapas: {
      nome: t('Cartografia'),
      oque: t('{{mapas}} nas {{campanhas}} que você mestra', { mapas: Vm('mapas'), campanhas: vmin('campanhas') }),
      traco: TRACOS.mapas,
    },
    fichas: { nome: t('Galeria'), oque: t('{{fichas}} que são suas', { fichas: Vm('fichas') }), traco: TRACOS.fichas },
    amigos: { nome: t('Companhia'), oque: t('Amigos no Grimório'), traco: TRACOS.amigos },
    mensagens: { nome: t('Boa prosa'), oque: t('Mensagens enviadas a amigos e grupos'), traco: TRACOS.mensagens },
    guias: { nome: t('Estudo'), oque: t('Guias vistos'), traco: TRACOS.guias },
    apoio: { nome: t('Apoiador'), oque: t('Apoia o Grimório'), traco: TRACOS.apoio, unica: true },
    admin: { nome: t('Administração'), oque: t('Cuida do Grimório'), traco: TRACOS.apoio, unica: true },
  }
}

export function nomeDoNivel(nivel: number, unica = false): string {
  if (unica) return nivel > 0 ? t('Conquistada') : t('Ainda não')
  return NIVEIS()[Math.max(0, Math.min(3, nivel))] || t('Ainda não')
}

/* ---------- INSIGNIA ---------- */

export function Insignia({
  id,
  nivel,
  tam = 'm',
  rotulo = true,
}: Readonly<{ id: string; nivel: number; tam?: 'p' | 'm' | 'g'; rotulo?: boolean }>) {
  const info = catalogoDeConquistas()[id]
  if (!info) return null
  let nome = info.nome + (nivel > 0 ? ', ' + nomeDoNivel(nivel).toLowerCase() : t(', ainda não conquistada'))
  if (info.unica) nome = info.nome + (nivel > 0 ? '' : t(', ainda não conquistada'))
  return (
    <span className={'insig ' + tam + ' n' + nivel + (info.unica ? ' unica' : '')} title={rotulo ? nome : undefined}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path className="insmold" d="M16 2.5 27.7 9.25v13.5L16 29.5 4.3 22.75V9.25z" />
        {info.unica && <path className="insaro" d="M16 5.4 25.2 10.7v10.6L16 26.6 6.8 21.3V10.7z" />}
        <g
          className="insico"
          transform="translate(7 7) scale(.75)"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {info.traco}
        </g>
      </svg>
      {rotulo && <span className="sr-only">{nome}</span>}
    </span>
  )
}

export function Pontos({ nivel }: Readonly<{ nivel: number }>) {
  return (
    <span className={'inspips n' + nivel} aria-hidden="true">
      <i className={nivel >= 1 ? 'on' : ''} />
      <i className={nivel >= 2 ? 'on' : ''} />
      <i className={nivel >= 3 ? 'on' : ''} />
    </span>
  )
}
