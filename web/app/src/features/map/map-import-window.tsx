import { useEffect, useRef, useState } from 'react'
import { t } from '@/shared/i18n/i18n'
import { mensagemDeErro } from '@/shared/lib/api'
import { aviso, janela } from '@/shared/layers/layers'
import { tarefaLonga } from '@/shared/layers/task'
import { vocabAgora } from '@/shared/state/state'
import { criaMapa } from './map-actions'
import { enviaImagemDoMapa } from './map-image'
import { EXTENSOES_VTT, leVtt, tipoDaImagem, type MapaImportado } from './map-import'

/* ---------- A IMAGEM DE DENTRO DO ARQUIVO ---------- */

const GRANDE = 6 * 1024 * 1024

async function imagemDoArquivo(m: MapaImportado): Promise<Blob> {
  const tipo = tipoDaImagem(m.imagem)
  if (!tipo) throw new Error(t('Não reconheci a imagem que vem dentro desse arquivo.'))
  const bruto = atob(m.imagem)
  const bytes = Uint8Array.from(bruto, (c) => c.codePointAt(0) ?? 0)
  const b = new Blob([bytes], { type: tipo })
  if (b.size < GRANDE) return b
  const bmp = await createImageBitmap(b)
  const cv = document.createElement('canvas')
  cv.width = bmp.width
  cv.height = bmp.height
  cv.getContext('2d')?.drawImage(bmp, 0, 0)
  bmp.close()
  const menor = await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/webp', 0.88))
  return menor && menor.size < b.size ? menor : b
}

/* ---------- CRIAR ---------- */

function contagem(m: MapaImportado): string {
  const paredes = m.paredes === 1 ? t('1 parede') : t('{{n}} paredes', { n: m.paredes })
  const portas = m.portas === 1 ? t('1 porta') : t('{{n}} portas', { n: m.portas })
  return t('{{paredes}} e {{portas}}', { paredes, portas })
}

async function cria(m: MapaImportado, imagem: Blob, nome: string): Promise<boolean> {
  const { Vm, vmin } = vocabAgora()
  const tarefa = tarefaLonga(t('Importando o {{mapa}}', { mapa: vmin('mapa') }), t('Enviando a imagem…'))
  try {
    const caminho = await enviaImagemDoMapa(imagem, nome, tarefa.envio(t('Enviando a imagem…')))
    tarefa.passo(t('Levantando as paredes…'), null)
    await criaMapa({
      nome,
      imagem: caminho,
      grid: { tipo: 'quadrado', tam: m.casa, ox: 0, oy: 0, opac: 0.2 },
      regras: { fog: 'visao' },
      elementos: m.elementos,
    })
    tarefa.fim(t('{{mapa}} pronto. {{contagem}}.', { mapa: Vm('mapa'), contagem: contagem(m) }), 'ok')
    return true
  } catch (e) {
    tarefa.fim(mensagemDeErro(e), 'erro')
    return false
  }
}

/* ---------- A JANELA ---------- */

function Importar({ fechar }: Readonly<{ fechar: () => void }>) {
  const { vmin } = vocabAgora()
  const campo = useRef<HTMLInputElement>(null)
  const [mapa, setMapa] = useState<{ m: MapaImportado; imagem: Blob; url: string } | null>(null)
  const [nome, setNome] = useState('')
  const [lendo, setLendo] = useState(false)
  const [sobre, setSobre] = useState(false)
  const url = mapa?.url

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  const le = async (f: File | undefined) => {
    if (!f) return
    setLendo(true)
    try {
      const m = leVtt(await f.text())
      if (!m) {
        aviso(t('Esse arquivo não é um mapa .dd2vtt ou .uvtt com imagem.'), 'erro')
        return
      }
      const imagem = await imagemDoArquivo(m)
      setMapa({ m, imagem, url: URL.createObjectURL(imagem) })
      setNome((n) => n || f.name.replace(/\.[^.]+$/, '').replaceAll(/[-_]+/g, ' '))
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    } finally {
      setLendo(false)
    }
  }
  const salva = () => {
    const n = nome.trim()
    if (!mapa || !n) {
      aviso(t('Dê um nome ao {{mapa}}.', { mapa: vmin('mapa') }), 'aviso')
      return
    }
    fechar()
    void cria(mapa.m, mapa.imagem, n)
  }

  return (
    <div className="mmpasso">
      <button
        type="button"
        id="mmArquivo"
        className={'mmsolta' + (sobre ? ' sobre' : '') + (mapa ? ' tem' : '')}
        aria-busy={lendo}
        onClick={() => campo.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setSobre(true)
        }}
        onDragLeave={() => setSobre(false)}
        onDrop={(e) => {
          e.preventDefault()
          setSobre(false)
          void le(e.dataTransfer.files[0])
        }}
      >
        {mapa ? <img src={mapa.url} alt="" /> : <b>{lendo ? t('Lendo o arquivo…') : t('Escolher o arquivo')}</b>}
        <span>{mapa ? t('Trocar o arquivo') : t('Ou solte ele aqui: .dd2vtt ou .uvtt')}</span>
      </button>
      <input
        ref={campo}
        type="file"
        hidden
        id="mmVtt"
        accept={EXTENSOES_VTT.join(',')}
        onChange={(e) => {
          void le(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {!mapa && (
        <p className="sm muted m0">
          {t('É o formato que Dungeondraft, Dungeon Alchemist e outros exportam. As paredes e as portas vêm prontas.')}
        </p>
      )}
      {mapa && (
        <>
          <p className="sm muted m0" id="mmResumo">
            {t('{{colunas}} por {{linhas}} casas. {{contagem}}.', {
              colunas: mapa.m.colunas,
              linhas: mapa.m.linhas,
              contagem: contagem(mapa.m),
            })}
            {mapa.m.cortadas > 0 &&
              ' ' +
                (mapa.m.cortadas === 1
                  ? t('1 parede a mais não coube.')
                  : t('{{n}} paredes a mais não couberam.', { n: mapa.m.cortadas }))}
          </p>
          <div className="form">
            <label>
              <span className="frotx">{t('Nome')}</span>
              <input
                className="inp"
                id="mmNome"
                value={nome}
                maxLength={120}
                autoComplete="off"
                onChange={(e) => setNome(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    salva()
                  }
                }}
              />
            </label>
          </div>
          <div className="linha">
            <button type="button" className="btn" id="mmCria" onClick={salva}>
              {t('Criar o {{mapa}}', { mapa: vmin('mapa') })}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export function importaMapa(voltar?: () => void): void {
  janela(
    t('Importar um {{mapa}} pronto', { mapa: vocabAgora().vmin('mapa') }),
    (fechar) => <Importar fechar={fechar} />,
    {
      voltar,
      foco: '#mmArquivo',
    },
  )
}
