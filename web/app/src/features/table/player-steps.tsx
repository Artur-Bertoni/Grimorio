import { t } from '@/shared/i18n/i18n'
import { useEffect, useState } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { marcaTourVisto, tourVisto, useApp, useVocab } from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { PrimeirosPassosLista, type PassoInicial } from '@/shared/ui/first-steps'
import { abrirDados } from '@/features/dice/dice-window'
import { carregaFichas, useFichas } from '@/features/sheets/sheets'

/* ---------- PRIMEIROS PASSOS DO JOGADOR ---------- */

type Feito = 'mapa' | 'dados' | 'notas'

function chaveDispensa(cid: number, uid: number | undefined): string {
  return 'grim_passos_' + cid + '_' + (uid ?? '0')
}

function chaveFeitos(cid: number, uid: number | undefined): string {
  return 'grim_passosj_' + cid + '_' + (uid ?? '0')
}

function lerFeitos(cid: number, uid: number | undefined): Feito[] {
  try {
    const l: unknown = JSON.parse(lerLocal(chaveFeitos(cid, uid)) || '[]')
    return Array.isArray(l) ? l.filter((x): x is Feito => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function PassosDoJogador({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const uid = useApp((e) => e.eu?.id)
  const nFichas = useFichas((e) => (e.cid === cid && e.carregado ? e.lista.length : 0))
  const [dispensou, setDispensou] = useState(
    () => tourVisto('passos-' + cid) || lerLocal(chaveDispensa(cid, uid)) === '1',
  )
  const [feitos, setFeitos] = useState<Feito[]>(() => lerFeitos(cid, uid))

  useEffect(() => {
    if (!dispensou) carregaFichas(cid).catch(() => undefined)
  }, [cid, dispensou])

  function fez(k: Feito): void {
    if (feitos.includes(k)) return
    const l = [...feitos, k]
    gravarLocal(chaveFeitos(cid, uid), JSON.stringify(l))
    setFeitos(l)
  }

  const passos: PassoInicial[] = [
    {
      ok: nFichas > 0,
      t: t('Abra a sua {{ficha}}', { ficha: vmin('ficha') }),
      d: t('Tudo do seu {{personagem}} num lugar só. Clicar num número rola o dado.', {
        personagem: vmin('personagem'),
      }),
      b: t('Abrir'),
      faz: () => navega({ tela: 'campanha', cid, view: 'personagem', sub: '', extra: '' }),
    },
    {
      ok: feitos.includes('mapa'),
      t: t('Veja o {{mapa}}', { mapa: vmin('mapa') }),
      d: t('Quando o {{mestre}} mostrar, é ali que você move o seu {{token}}.', {
        mestre: vmin('mestre'),
        token: vmin('token'),
      }),
      b: t('Abrir o {{mapa}}', { mapa: vmin('mapa') }),
      faz: () => {
        fez('mapa')
        navega({ tela: 'campanha', cid, view: 'mapa', sub: '', extra: '' })
      },
    },
    {
      ok: feitos.includes('dados'),
      t: t('Role os dados'),
      d: t('A qualquer hora, pelo botão de dados.'),
      b: t('Rolar'),
      faz: () => {
        fez('dados')
        abrirDados()
      },
    },
    {
      ok: feitos.includes('notas'),
      t: t('Anote o que importa'),
      d: t('Um caderno só seu: nem o {{mestre}} lê.', { mestre: vmin('mestre') }),
      b: t('Anotar'),
      faz: () => {
        fez('notas')
        navega({ tela: 'campanha', cid, view: 'personagem', sub: 'notas', extra: '' })
      },
    },
  ]

  if (dispensou || !passos.some((p) => p.ok === false)) return null

  function dispensa(): void {
    gravarLocal(chaveDispensa(cid, uid), '1')
    marcaTourVisto('passos-' + cid)
    setDispensou(true)
  }

  return (
    <div className="passosjgrade">
      <PrimeirosPassosLista id="passosJ" passos={passos} dispensa={dispensa} classe="passosj" />
    </div>
  )
}
