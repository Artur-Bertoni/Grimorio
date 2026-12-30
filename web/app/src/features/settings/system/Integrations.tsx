import { useEffect, useState, type ReactNode } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { lojaApp } from '@/shared/state/state'
import { aviso } from '@/shared/layers/layers'
import { LogoDiscord, LogoGoogle } from '@/shared/ui/icons'
import { EntradaSecreta } from '@/shared/ui/secret-field'
import { formulario } from '@/shared/forms/form'
import { t } from '@/shared/i18n/i18n'
import { MASCARA, falhou } from './common'

type Config = {
  iaConfigurada?: boolean
  iaModelo?: string
  suporteEmail?: string
  emailProvedor?: string
  smtpHost?: string
  smtpPorta?: string | number
  smtpUsuario?: string
  smtpRemetente?: string
  smtpSenhaSalva?: boolean
  emailChaveSalva?: boolean
  emailConfigurado?: boolean
  discordId?: string
  discordSegredoSalvo?: boolean
  discordVolta?: string
  googleId?: string
  googleSegredoSalvo?: boolean
  googleVolta?: string
  iaLigada?: boolean
  emailLigado?: boolean
  discordLigado?: boolean
  googleLigado?: boolean
}

type ChaveDeLigar = 'iaLigada' | 'emailLigado' | 'discordLigado' | 'googleLigado'

function useLigada(c: Config, chave: ChaveDeLigar, rotulo: string, aoMudar?: (v: boolean) => void) {
  const [ligada, setLigada] = useState(c[chave] !== false)
  const muda = async (v: boolean): Promise<void> => {
    setLigada(v)
    try {
      await api('/api/admin/config', { method: 'PUT', body: { [chave]: v ? '1' : '0' } })
      aoMudar?.(v)
      aviso(rotulo + (v ? ' ' + t('ligado') : ' ' + t('desligado')), 'ok')
    } catch (e) {
      setLigada(!v)
      falhou(e)
    }
  }
  return [ligada, muda] as const
}

type PropsCabeca = {
  id: string
  titulo: ReactNode
  rotulo: string
  ligada: boolean
  muda: (v: boolean) => Promise<void>
}

function CabecaDaIntegracao({ id, titulo, rotulo, ligada, muda }: Readonly<PropsCabeca>) {
  return (
    <div className="sis-intcab">
      <h3 className="flb fora-tit" id={id}>
        {titulo}
      </h3>
      <label className="sw">
        <input
          type="checkbox"
          role="switch"
          data-intliga={id}
          checked={ligada}
          onChange={(e) => {
            void muda(e.target.checked)
          }}
        />
        <span>
          {ligada ? t('Ligado') : t('Desligado')}
          <span className="sr-only"> · {rotulo}</span>
        </span>
      </label>
    </div>
  )
}

const DICAS_EMAIL: Record<string, string> = {
  get smtp() {
    return t(
      'Gmail: smtp.gmail.com, porta 587, com senha de app. Se der "Couldn\'t connect", a hospedagem bloqueia SMTP: use Resend ou Brevo.',
    )
  },
  get resend() {
    return t(
      'Em resend.com › Domains, adicione o domínio com o rastreio de cliques e aberturas desligado e crie no DNS os registros que ele mostrar. Depois, API Keys › Create API Key (Sending access) e, no remetente, Grimório <nao-responda@seu-domínio>. Sem domínio, deixe o remetente vazio: os e-mails só chegam ao endereço da conta do Resend.',
    )
  },
  get brevo() {
    return t('brevo.com › SMTP e API › Chaves de API. Verifique o remetente em Remetentes e use o mesmo e-mail aqui.')
  },
}

function segredo(v: string): string | null {
  return v === MASCARA ? null : v
}

type QualSegredo = 'ia' | 'smtp' | 'email' | 'discord' | 'google'

function pedeOSegredo(qual: QualSegredo, rotulo: string): Promise<string | null> {
  return new Promise((pronto) => {
    let valor: string | null = null
    formulario(
      t('Ver {{segredo}}', { segredo: rotulo.toLowerCase() }),
      [
        {
          k: 'senha',
          rot: t('Sua senha'),
          tipo: 'senha',
          obrig: true,
          larg: 'g',
          auto: 'current-password',
          dica: t('Quem viu e quando ficam registrados em Mensagens de suporte.'),
        },
      ],
      { senha: '' },
      {
        espera: true,
        rotSalvar: t('Mostrar'),
        rotOcupado: t('Conferindo…'),
        aoFechar: () => pronto(valor),
        salvar: async (w) => {
          const r = await api<{ valor: string }>('/api/admin/segredo', {
            method: 'POST',
            body: { qual, senha: w.senha },
          })
          valor = r.valor
        },
      },
    )
  })
}

type PropsSecreto = {
  qual: QualSegredo
  id: string
  idRotulo?: string
  rotulo: string
  valor: string
  muda: (v: string) => void
  placeholder?: string
  className?: string
  hidden?: boolean
}

function CampoSecreto({
  qual,
  id,
  idRotulo,
  rotulo,
  valor,
  muda,
  placeholder,
  className,
  hidden,
}: Readonly<PropsSecreto>) {
  return (
    <label className={className ?? 'rotulo cresce'} id={idRotulo} hidden={hidden}>
      <span>{rotulo}</span>
      <EntradaSecreta
        id={id}
        rotulo={rotulo}
        autoComplete="new-password"
        placeholder={placeholder}
        valor={valor}
        muda={muda}
        revela={valor === MASCARA ? () => pedeOSegredo(qual, rotulo) : undefined}
        onFocus={(e) => {
          if (e.currentTarget.value === MASCARA) e.currentTarget.select()
        }}
      />
    </label>
  )
}

function Ia({ c }: Readonly<{ c: Config }>) {
  const [chave, setChave] = useState(c.iaConfigurada ? MASCARA : '')
  const [modelo, setModelo] = useState(c.iaModelo ?? '')
  const [salva, setSalva] = useState(!!c.iaConfigurada)
  const poeNaConta = (tem: boolean) => lojaApp.set((e) => ({ eu: e.eu ? { ...e.eu, iaConfigurada: tem } : e.eu }))
  const [ligada, liga] = useLigada(c, 'iaLigada', 'IA', (v) => poeNaConta(v && salva))

  async function grava(): Promise<void> {
    const k = segredo(chave)
    const corpo: Record<string, string> = { iaModelo: modelo }
    if (k !== null) corpo.iaApiKey = k
    try {
      await api('/api/admin/config', { method: 'PUT', body: corpo })
      if (k !== null) {
        const tem = !!k.trim()
        setSalva(tem)
        poeNaConta(tem && ligada)
      }
      aviso(t('IA salva'), 'ok')
    } catch (e) {
      falhou(e)
    }
  }

  return (
    <section className={'fld sis-sec' + (ligada ? '' : ' desligada')} aria-labelledby="sisIaT">
      <CabecaDaIntegracao id="sisIaT" titulo={t('IA (Anthropic)')} rotulo="IA" ligada={ligada} muda={liga} />
      <div className="addrow">
        <CampoSecreto
          qual="ia"
          id="iaK"
          rotulo={t('Chave da API da Anthropic')}
          placeholder="sk-ant-..."
          valor={chave}
          muda={setChave}
        />
        <label className="rotulo cresce">
          <span>{t('Modelo')}</span>
          <input
            className="inp"
            id="iaM"
            placeholder={t('o padrão da versão')}
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn sec m"
          id="iaKs"
          onClick={() => {
            void grava()
          }}
        >
          {t('Salvar')}
        </button>
      </div>
      <p className="sm muted" id="iaKst">
        {salva ? t('Chave salva.') : t('Nenhuma chave salva.')}
        {!ligada && ' ' + t('Desligada: ninguém usa a IA.')}
      </p>
    </section>
  )
}

type Fora = { p: 'discord' | 'google'; rotulo: string; sigla: string; numerico: boolean; como: string }

const FORAS: Fora[] = [
  {
    p: 'discord',
    rotulo: 'Discord',
    sigla: 'dc',
    numerico: true,
    get como() {
      return t(
        'Em discord.com/developers › Applications, crie um app; em OAuth2, copie o Client ID e o Client Secret e acrescente este endereço em Redirects:',
      )
    },
  },
  {
    p: 'google',
    rotulo: 'Google',
    sigla: 'gg',
    numerico: false,
    get como() {
      return t(
        'No Google Cloud Console, em APIs e serviços › Credenciais, crie um ID do cliente OAuth do tipo Aplicativo da Web e acrescente este endereço em URIs de redirecionamento autorizados:',
      )
    },
  },
]

function EntradaDeFora({ c, f }: Readonly<{ c: Config; f: Fora }>) {
  const salvo = !!c[`${f.p}SegredoSalvo`]
  const [id, setId] = useState(c[`${f.p}Id`] ?? '')
  const [chave, setChave] = useState(salvo ? MASCARA : '')
  const [pronto, setPronto] = useState(!!c[`${f.p}Id`] && salvo)
  const [ligada, liga] = useLigada(c, `${f.p}Ligado`, f.rotulo)

  async function grava(): Promise<void> {
    const k = segredo(chave)
    const corpo: Record<string, string> = { [f.p + 'Id']: id.trim() }
    if (k !== null) corpo[f.p + 'Segredo'] = k
    try {
      await api('/api/admin/config', { method: 'PUT', body: corpo })
      setPronto(!!id.trim() && (k === null ? salvo : !!k.trim()))
      aviso(t('{{rotulo}} salvo', { rotulo: f.rotulo }), 'ok')
    } catch (e) {
      falhou(e)
    }
  }

  const idT = 'sis' + f.rotulo + 'T'
  return (
    <section className={'fld sis-sec' + (ligada ? '' : ' desligada')} aria-labelledby={idT}>
      <CabecaDaIntegracao
        id={idT}
        titulo={
          <>
            {f.p === 'google' ? <LogoGoogle /> : <LogoDiscord />}
            {f.rotulo}
          </>
        }
        rotulo={f.rotulo}
        ligada={ligada}
        muda={liga}
      />
      <p className="sm muted m0">
        {t('Para entrar com o {{rotulo}} e ligar a conta a ele. {{como}}', { rotulo: f.rotulo, como: f.como })}
      </p>
      <p className="sm m0">
        <code id={f.sigla + 'Volta'}>{c[`${f.p}Volta`]}</code>
      </p>
      <div className="addrow">
        <label className="rotulo cresce">
          <span>{t('Client ID')}</span>
          <input
            className="inp"
            id={f.sigla + 'Id'}
            inputMode={f.numerico ? 'numeric' : undefined}
            value={id}
            onChange={(e) => setId(e.target.value)}
          />
        </label>
        <CampoSecreto qual={f.p} id={f.sigla + 'Segredo'} rotulo={t('Client Secret')} valor={chave} muda={setChave} />
        <button
          type="button"
          className="btn sec m"
          id={f.sigla + 'Salva'}
          onClick={() => {
            void grava()
          }}
        >
          {t('Salvar')}
        </button>
      </div>
      <p className="sm muted" id={f.sigla + 'Estado'}>
        {estadoDaEntrada(f.rotulo, ligada, pronto)}
      </p>
    </section>
  )
}

function estadoDaEntrada(rotulo: string, ligada: boolean, pronto: boolean): string {
  if (!ligada) return t('Desligado: ninguém entra pelo {{rotulo}}.', { rotulo })
  return pronto
    ? t('Entrar com o {{rotulo}} está ligado.', { rotulo })
    : t('Desligado: falta o Client ID ou o Client Secret.')
}

function situacaoDoEmail(c: Config): string {
  const smtp = (c.emailProvedor ?? 'smtp') === 'smtp'
  const temSegredo = smtp ? c.smtpSenhaSalva : c.emailChaveSalva
  const base = c.emailConfigurado ? t('Envio configurado.') + ' ' : t('Envio não configurado.') + ' '
  if (!temSegredo) return base
  return smtp ? t('{{base}}Já há uma senha salva.', { base }) : t('{{base}}Já há uma chave salva.', { base })
}

function Email({ c }: Readonly<{ c: Config }>) {
  const [f, setF] = useState({
    suporteEmail: c.suporteEmail ?? '',
    emailProvedor: c.emailProvedor || 'smtp',
    smtpHost: c.smtpHost ?? '',
    smtpPorta: String(c.smtpPorta ?? ''),
    smtpUsuario: c.smtpUsuario ?? '',
    smtpRemetente: c.smtpRemetente ?? '',
  })
  const [senha, setSenha] = useState(c.smtpSenhaSalva ? MASCARA : '')
  const [chave, setChave] = useState(c.emailChaveSalva ? MASCARA : '')
  const [estado, setEstado] = useState(situacaoDoEmail(c))
  const [testando, setTestando] = useState(false)
  const [ligada, liga] = useLigada(c, 'emailLigado', t('E-mail'))
  const muda = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }))
  const smtp = f.emailProvedor === 'smtp'

  async function grava(): Promise<void> {
    const corpo: Record<string, string> = { ...f }
    const sn = segredo(senha)
    const ch = segredo(chave)
    if (sn !== null) corpo.smtpSenha = sn
    if (ch !== null) corpo.emailChave = ch
    try {
      await api('/api/admin/config', { method: 'PUT', body: corpo })
      aviso(t('E-mail salvo'), 'ok')
    } catch (e) {
      falhou(e)
    }
  }

  async function testa(): Promise<void> {
    setTestando(true)
    setEstado(t('Enviando o teste…'))
    try {
      const r = await api<{ para?: string }>('/api/admin/suporte/teste', { method: 'POST' })
      setEstado(t('Teste enviado para {{para}}. Confira também o spam.', { para: r.para ?? '' }))
    } catch (e) {
      setEstado(mensagemDeErro(e) || t('Não deu.'))
    } finally {
      setTestando(false)
    }
  }

  return (
    <section className={'fld sis-sec' + (ligada ? '' : ' desligada')} aria-labelledby="sisMailT">
      <CabecaDaIntegracao id="sisMailT" titulo={t('E-mail')} rotulo={t('E-mail')} ligada={ligada} muda={liga} />
      <p className="sm muted m0">{t('Para as mensagens de suporte e a redefinição de senha.')}</p>
      <div className="fgrid">
        <label className="rotulo fc fc-m">
          <span>{t('E-mail que recebe o suporte')}</span>
          <input
            className="inp"
            id="smD"
            type="email"
            value={f.suporteEmail}
            onChange={(e) => muda('suporteEmail')(e.target.value)}
          />
        </label>
        <label className="rotulo fc fc-m">
          <span>{t('Envio por')}</span>
          <select
            id="smV"
            className="inp"
            value={f.emailProvedor}
            onChange={(e) => muda('emailProvedor')(e.target.value)}
          >
            <option value="smtp">{t('SMTP (Gmail, Outlook…)')}</option>
            <option value="resend">{t('Resend (HTTPS, grátis)')}</option>
            <option value="brevo">{t('Brevo (HTTPS, grátis)')}</option>
          </select>
        </label>
        <CampoSecreto
          qual="email"
          id="smK"
          idRotulo="smKey"
          rotulo={t('Chave de API do provedor')}
          className="rotulo fc fc-m"
          hidden={smtp}
          valor={chave}
          muda={setChave}
        />
        <div className="fgrid fc fc-g" id="smSmtp" hidden={!smtp}>
          <label className="rotulo fc fc-mg">
            <span>{t('Servidor SMTP')}</span>
            <input
              className="inp"
              id="smH"
              placeholder={t('ex.: smtp.gmail.com')}
              value={f.smtpHost}
              onChange={(e) => muda('smtpHost')(e.target.value)}
            />
          </label>
          <label className="rotulo fc fc-p">
            <span>{t('Porta')}</span>
            <input
              className="inp"
              id="smP"
              type="number"
              value={f.smtpPorta}
              onChange={(e) => muda('smtpPorta')(e.target.value)}
            />
          </label>
          <label className="rotulo fc fc-m">
            <span>{t('Usuário do SMTP')}</span>
            <input
              className="inp"
              id="smU"
              autoComplete="off"
              value={f.smtpUsuario}
              onChange={(e) => muda('smtpUsuario')(e.target.value)}
            />
          </label>
          <CampoSecreto
            qual="smtp"
            id="smS"
            rotulo={t('Senha do SMTP')}
            className="rotulo fc fc-m"
            valor={senha}
            muda={setSenha}
          />
        </div>
        <label className="rotulo fc fc-m">
          <span>{t('Remetente')}</span>
          <input
            className="inp"
            id="smR"
            value={f.smtpRemetente}
            onChange={(e) => muda('smtpRemetente')(e.target.value)}
          />
        </label>
      </div>
      <div className="addrow">
        <button
          type="button"
          className="btn sec m"
          id="smOk"
          onClick={() => {
            void grava()
          }}
        >
          {t('Salvar')}
        </button>
        <button
          type="button"
          className="btn fant m"
          id="smT"
          disabled={testando || !ligada}
          onClick={() => {
            void testa()
          }}
        >
          {t('Enviar e-mail de teste')}
        </button>
      </div>
      <p className="sm muted" id="smDica">
        {DICAS_EMAIL[f.emailProvedor] ?? ''}
      </p>
      <p className="sm muted" id="smSt" aria-live="polite">
        {ligada ? estado : t('Desligado: nenhum e-mail sai.')}
      </p>
    </section>
  )
}

export function Integracoes() {
  const [c, setC] = useState<Config | null>(null)
  const [erro, setErro] = useState('')
  const [vez, setVez] = useState(0)

  useEffect(() => {
    api<Config>('/api/admin/config')
      .then(setC)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [vez])

  return (
    <>
      <p className="lead" data-monta>
        {t('Serviços externos usados pelo Grimório. As chaves ficam só no servidor.')}
      </p>
      {erro && !c && (
        <ErroAoCarregar
          texto={t('Não consegui ler: {{erro}}', { erro })}
          tentar={() => {
            setErro('')
            setVez((v) => v + 1)
          }}
        />
      )}
      {!erro && !c && <CarregandoLista />}
      {c && (
        <div data-monta>
          <Ia c={c} />
          <Email c={c} />
          {FORAS.map((f) => (
            <EntradaDeFora key={f.p} c={c} f={f} />
          ))}
        </div>
      )}
    </>
  )
}
