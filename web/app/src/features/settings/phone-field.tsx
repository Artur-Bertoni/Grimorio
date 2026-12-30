import { t as traduz, porIdioma } from '@/shared/i18n/i18n'
import { useMemo, useRef, useState } from 'react'
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js/min'
import { janela } from '@/shared/layers/layers'
import { Campo } from '@/shared/ui/page'
import { norm } from '@/shared/lib/text'

const BANDEIRAS = import.meta.glob<string>('/node_modules/country-flag-icons/3x2/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})

type Pais = { cc: CountryCode; nome: string; ddi: string; busca: string }

const PAISES = porIdioma((l): Pais[] => {
  const NOMES = new Intl.DisplayNames([l], { type: 'region' })
  return getCountries()
    .map((cc) => {
      const nome = NOMES.of(cc) ?? cc
      const ddi = getCountryCallingCode(cc)
      return { cc, nome, ddi, busca: norm(nome + ' ' + cc + ' +' + ddi) }
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, l))
})

const MAX_DIGITOS = 15

function bandeira(cc: string): string | undefined {
  return BANDEIRAS['/node_modules/country-flag-icons/3x2/' + cc + '.svg']
}

function Bandeira({ cc }: Readonly<{ cc: string }>) {
  const src = bandeira(cc)
  return src ? <img className="bandeira" src={src} alt="" width={21} height={14} /> : null
}

function paisDoAparelho(): CountryCode {
  const lista = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const l of lista) {
    try {
      const r = new Intl.Locale(l).maximize().region
      if (r && PAISES().some((p) => p.cc === r)) return r as CountryCode
    } catch {
      continue
    }
  }
  return 'BR'
}

function inicial(guardado: string): { cc: CountryCode; numero: string } {
  const n = guardado ? parsePhoneNumberFromString(guardado) : undefined
  if (n?.country) return { cc: n.country, numero: new AsYouType(n.country).input(n.nationalNumber) }
  return { cc: paisDoAparelho(), numero: '' }
}

function soDigitos(s: string): string {
  return s.replaceAll(/\D/g, '').slice(0, MAX_DIGITOS)
}

export type Telefone = { e164: string; valido: boolean }

export function telefoneDe(cc: CountryCode, numero: string): Telefone {
  const d = soDigitos(numero)
  if (!d) return { e164: '', valido: true }
  const n = parsePhoneNumberFromString(d, cc)
  return { e164: n?.number ?? '+' + getCountryCallingCode(cc) + d, valido: !!n?.isPossible() }
}

function ListaDePaises({ atual, escolhe }: Readonly<{ atual: CountryCode; escolhe: (cc: CountryCode) => void }>) {
  const [q, setQ] = useState('')
  const lista = useMemo(() => {
    const t = norm(q.trim())
    return t ? PAISES().filter((p) => p.busca.includes(t)) : PAISES()
  }, [q])
  return (
    <div className="paises">
      <input
        className="inp"
        type="search"
        aria-label={traduz('Procurar país')}
        placeholder={traduz('Procurar pelo nome ou pelo código')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        data-foco
      />
      <ul className="paislista" aria-label={traduz('Países')}>
        {lista.map((p) => (
          <li key={p.cc}>
            <button
              type="button"
              className="paisitem"
              aria-current={p.cc === atual || undefined}
              onClick={() => escolhe(p.cc)}
            >
              <Bandeira cc={p.cc} />
              <span className="paisnome">{p.nome}</span>
              <span className="muted">+{p.ddi}</span>
            </button>
          </li>
        ))}
        {lista.length === 0 && <li className="muted sm">{traduz('Nenhum país com esse nome.')}</li>}
      </ul>
    </div>
  )
}

type Props = {
  guardado: string
  muda: (t: Telefone) => void
  erro?: string
  aoEnter?: () => void
}

export default function CampoTelefone({ guardado, muda, erro, aoEnter }: Readonly<Props>) {
  const [estado, setEstado] = useState(() => inicial(guardado))
  const botao = useRef<HTMLButtonElement>(null)
  const pais = PAISES().find((p) => p.cc === estado.cc)

  function troca(cc: CountryCode, numero: string): void {
    const formatado = soDigitos(numero) ? new AsYouType(cc).input(soDigitos(numero)) : ''
    setEstado({ cc, numero: formatado })
    muda(telefoneDe(cc, formatado))
  }

  function digita(v: string): void {
    const antes = soDigitos(estado.numero)
    let d = soDigitos(v)
    if (v.length < estado.numero.length && d === antes) d = d.slice(0, -1)
    troca(estado.cc, d)
  }

  function abreLista(): void {
    janela(
      traduz('País do número'),
      (fechar) => (
        <ListaDePaises
          atual={estado.cc}
          escolhe={(cc) => {
            fechar()
            troca(cc, estado.numero)
          }}
        />
      ),
      { origem: botao.current, foco: '[data-foco]' },
    )
  }

  return (
    <Campo
      id="cnTel"
      className="fc fc-m"
      rotulo="WhatsApp"
      tipo="tel"
      modo="tel"
      auto="tel-national"
      valor={estado.numero}
      placeholder={estado.cc === 'BR' ? '(11) 91234-5678' : ''}
      sensivel
      erro={erro}
      muda={digita}
      aoEnter={aoEnter}
      antes={
        <button type="button" className="btn sec m paisbtn" id="cnPais" ref={botao} onClick={abreLista}>
          <Bandeira cc={estado.cc} />
          <span>+{pais?.ddi ?? ''}</span>
          <span className="sr-only">{traduz(', {{nome}}: trocar o país', { nome: pais?.nome ?? estado.cc })}</span>
        </button>
      }
    />
  )
}
