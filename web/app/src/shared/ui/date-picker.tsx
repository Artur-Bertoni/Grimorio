import { hora12, horaCurta, segundaPrimeiro } from '@/shared/i18n/format'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { localeAgora, t } from '@/shared/i18n/i18n'
import { janela } from '@/shared/layers/layers'
import {
  chaveDoDia,
  diaDe,
  escreveQuando,
  gradeDoMes,
  instante,
  leQuando,
  somaDias,
  somaMeses,
  type Dia,
} from '@/shared/lib/calendar'

/* ---------- FORMATOS ---------- */

const emData = (d: Dia): Date => new Date(d.ano, d.mes - 1, d.dia)

export function dataPorExtenso(v: string): string {
  const q = leQuando(v)
  if (!q) return v
  const data = new Intl.DateTimeFormat(localeAgora(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(emData(q.dia))
  return data + (q.hora ? ', ' + horaCurta(instante(v) ?? 0) : '')
}

const MINUTOS = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))
const HORAS = Array.from({ length: 24 }, (_, i) => i)
const dois = (n: number): string => String(n).padStart(2, '0')
const diaDaSemana = (d: Dia): number => (emData(d).getDay() + (segundaPrimeiro() ? 6 : 0)) % 7

/* ---------- CALENDARIO ---------- */

type PropsCalendario = {
  valor: string
  comHora: boolean
  minimo?: number
  escolhe: (v: string) => void
  fechar: () => void
}

function deslocamento(tecla: string, d: Dia): Dia | null {
  switch (tecla) {
    case 'ArrowLeft':
      return somaDias(d, -1)
    case 'ArrowRight':
      return somaDias(d, 1)
    case 'ArrowUp':
      return somaDias(d, -7)
    case 'ArrowDown':
      return somaDias(d, 7)
    case 'PageUp':
      return somaMeses(d, -1)
    case 'PageDown':
      return somaMeses(d, 1)
    case 'Home':
      return somaDias(d, -diaDaSemana(d))
    case 'End':
      return somaDias(d, 6 - diaDaSemana(d))
    default:
      return null
  }
}

function Calendario({ valor, comHora, minimo, escolhe, fechar }: Readonly<PropsCalendario>) {
  const inicial = leQuando(valor)
  const hoje = diaDe(new Date())
  const [dia, setDia] = useState<Dia>(inicial?.dia ?? hoje)
  const [escolhido, setEscolhido] = useState<Dia | null>(inicial?.dia ?? null)
  const [hora, setHora] = useState(inicial?.hora || (comHora ? '19:00' : ''))
  const grade = useRef<HTMLTableElement>(null)
  const comFoco = useRef(false)
  const locale = localeAgora()
  const primeiroPermitido = minimo === undefined ? null : chaveDoDia(diaDe(new Date(minimo)))
  const foraDoPrazo = (d: Dia) => primeiroPermitido !== null && chaveDoDia(d) < primeiroPermitido
  const semanas = gradeDoMes(dia.ano, dia.mes, segundaPrimeiro())
  const mes = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(emData(dia))
  const semana = new Intl.DateTimeFormat(locale, { weekday: 'long' })
  const extenso = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const chave = chaveDoDia(dia)
  const doze = hora12()
  const h24 = Number(hora.split(':')[0] || 19)
  const pronto = escolhido ? escreveQuando({ dia: escolhido, hora }) : ''
  const passou = minimo !== undefined && comHora && pronto !== '' && (instante(pronto) ?? 0) < minimo

  useEffect(() => {
    if (!comFoco.current) return
    grade.current?.querySelector<HTMLButtonElement>('[data-dia="' + chave + '"]')?.focus()
  }, [chave])

  function tecla(e: KeyboardEvent): void {
    const novo = deslocamento(e.key, dia)
    if (!novo) return
    e.preventDefault()
    comFoco.current = true
    setDia(novo)
  }

  function vaiMes(n: number): void {
    comFoco.current = false
    setDia(somaMeses(dia, n))
  }

  function parteDaHora(qual: 0 | 1, v: string): void {
    const p = (hora || '19:00').split(':')
    p[qual] = v
    setHora(p.join(':'))
  }

  return (
    <div className="calend">
      <div className="calcab">
        <button type="button" className="tbtn ico" aria-label={t('Mês anterior')} onClick={() => vaiMes(-1)}>
          ‹
        </button>
        <b className="calmes" aria-live="polite">
          {mes}
        </b>
        <button type="button" className="tbtn ico" aria-label={t('Próximo mês')} onClick={() => vaiMes(1)}>
          ›
        </button>
      </div>
      <table ref={grade} className="calgrade" role="grid" aria-label={mes} onKeyDown={tecla}>
        <thead>
          <tr>
            {(semanas[0] ?? []).map((d) => {
              const nome = semana.format(emData(d))
              return (
                <th key={chaveDoDia(d)} scope="col">
                  <span aria-hidden="true">{nome.slice(0, 3)}</span>
                  <span className="sr-only">{nome}</span>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {semanas.map((s) => (
            <tr key={chaveDoDia(s[0] ?? hoje)}>
              {s.map((d) => {
                const k = chaveDoDia(d)
                const marcado = escolhido !== null && chaveDoDia(escolhido) === k
                return (
                  <td key={k} aria-selected={marcado}>
                    <button
                      type="button"
                      className={
                        'caldia' +
                        (d.mes === dia.mes ? '' : ' fora') +
                        (marcado ? ' on' : '') +
                        (k === chaveDoDia(hoje) ? ' hoje' : '')
                      }
                      data-dia={k}
                      tabIndex={k === chave ? 0 : -1}
                      disabled={foraDoPrazo(d)}
                      aria-label={extenso.format(emData(d))}
                      aria-pressed={marcado}
                      onClick={() => {
                        setDia(d)
                        setEscolhido(d)
                      }}
                    >
                      {d.dia}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {comHora && (
        <fieldset className="calhora">
          <legend className="flb">{t('Horário')}</legend>
          <label>
            <span className="sr-only">{t('Hora')}</span>
            <select
              className="inp"
              id="calH"
              value={doze ? h24 % 12 : h24}
              onChange={(e) => parteDaHora(0, dois(Number(e.target.value) + (doze && h24 > 11 ? 12 : 0)))}
            >
              {(doze ? HORAS.slice(0, 12) : HORAS).map((h) => (
                <option key={h} value={h}>
                  {doze ? h || 12 : dois(h)}
                </option>
              ))}
            </select>
          </label>
          <span aria-hidden="true">:</span>
          <label>
            <span className="sr-only">{t('Minutos')}</span>
            <select
              className="inp"
              id="calM"
              value={hora.split(':')[1] ?? '00'}
              onChange={(e) => parteDaHora(1, e.target.value)}
            >
              {[...new Set([...MINUTOS, hora.split(':')[1] ?? '00'])].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          {doze && (
            <label>
              <span className="sr-only">AM / PM</span>
              <select
                className="inp"
                id="calAP"
                value={h24 > 11 ? 12 : 0}
                onChange={(e) => parteDaHora(0, dois((h24 % 12) + Number(e.target.value)))}
              >
                <option value={0}>AM</option>
                <option value={12}>PM</option>
              </select>
            </label>
          )}
        </fieldset>
      )}
      {passou && <p className="sm perigo-tx m0">{t('Esse horário já passou.')}</p>}
      <div className="linha calpe">
        <button
          type="button"
          className="btn m"
          id="calOk"
          disabled={!pronto || passou}
          onClick={() => {
            escolhe(pronto)
            fechar()
          }}
        >
          {t('Usar esta data')}
        </button>
        {valor && (
          <button
            type="button"
            className="btn fant m"
            onClick={() => {
              escolhe('')
              fechar()
            }}
          >
            {t('Tirar a data')}
          </button>
        )}
      </div>
    </div>
  )
}

export function escolheData(
  o: Readonly<{
    titulo: string
    valor: string
    comHora: boolean
    minimo?: number
    origem?: Element | null
    escolhe: (v: string) => void
  }>,
): void {
  janela(
    o.titulo,
    (fechar) => (
      <Calendario valor={o.valor} comHora={o.comHora} minimo={o.minimo} escolhe={o.escolhe} fechar={fechar} />
    ),
    { origem: o.origem, classe: 'calendjan', foco: '.caldia[tabindex="0"]:not(:disabled)' },
  )
}

/* ---------- CAMPO ---------- */

export function IconeCalendario() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.8h17M8 2.8v4M16 2.8v4" />
    </svg>
  )
}

export function CampoData({
  id,
  rotulo,
  valor,
  muda,
  comHora = false,
  minimo,
  descr,
  p,
}: Readonly<{
  id: string
  rotulo: string
  valor: string
  muda: (v: string) => void
  comHora?: boolean
  minimo?: number
  descr?: string
  p?: string
}>) {
  return (
    <button
      type="button"
      id={id}
      data-f={p}
      className="inp campodata"
      aria-haspopup="dialog"
      aria-describedby={descr}
      onClick={(e) => escolheData({ titulo: rotulo, valor, comHora, minimo, origem: e.currentTarget, escolhe: muda })}
    >
      <IconeCalendario />
      <span className={valor ? '' : 'muted'}>{valor ? dataPorExtenso(valor) : t('Escolher a data')}</span>
    </button>
  )
}
