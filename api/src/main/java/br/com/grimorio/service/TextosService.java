package br.com.grimorio.service;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;

/**
 * Textos de privacidade e de termos de uso (Administracao › Textos legais) e a lista de apoiadores da pagina /sobre
 * (Administracao › Apoiadores, um nome por linha, so de quem autorizou). O texto e da administracao; sem nada gravado vale o
 * padrao abaixo, que descreve o que o Grimorio de fato guarda (a lista comeca vazia, e o /sobre esconde a parte dela).
 */
@Service
public class TextosService {

    public static final String PRIVACIDADE = "privacidade";
    public static final String TERMOS = "termos";
    public static final String APOIADORES = "apoiadores";
    private static final String PREFIXO = "texto.";

    private static final Map<String, String> TITULOS = Map.of(
            PRIVACIDADE, "Privacidade",
            TERMOS, "Termos de uso",
            APOIADORES, "Apoiadores");

    private static final Map<String, String> PADRAO = Map.of(
            PRIVACIDADE, """
                Esta política explica quais dados pessoais o Grimório guarda, para quê e quais são os seus direitos pela Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018). Quem responde pelos dados (a controladora) é a administração desta instalação do Grimório. Os dados não são vendidos nem usados para propaganda.

                O que é guardado da sua conta: o login, o nome que aparece para a mesa, a senha (só como hash, nunca em texto), a data em que você aceitou estes termos e, se você informar, um e-mail, usado apenas para recuperar a senha. Também fica guardado o que você cria ou envia nas campanhas: guia, mesa, fichas, anotações, recados do mural, rolagens de dados, mapas e arquivos (imagens, PDFs, áudios), e as mensagens que você manda ao suporte.

                Para quê e com que base legal: para criar e manter a sua conta e fazer as campanhas funcionarem, que é o serviço que você pediu (execução de contrato, art. 7º, V); e para proteger as contas, por exemplo limitando tentativas de senha errada (legítimo interesse, art. 7º, IX). Para esse limite, o endereço IP fica alguns minutos na memória do servidor e não é gravado.

                Cookies: o Grimório usa só três, todos necessários para o site funcionar, e por isso não pede consentimento para eles: o de sessão (mantém você conectado enquanto usa), o de "manter conectado" (evita pedir a senha de novo por até 30 dias; é apagado quando você clica em Sair) e o de segurança contra envio forjado de formulários. Não há cookie de propaganda, de análise de terceiros nem rastreio entre sites. As preferências de aparência, som e atalhos ficam guardadas no próprio navegador e não são enviadas ao servidor.

                Contagem de uso: o servidor conta, de forma anônima e somada, quantas vezes cada tela foi aberta por dia. Não se guarda quem abriu. Dá para desligar em Configurações › Privacidade e acessibilidade.

                Com quem os dados são compartilhados: com os prestadores que fazem o serviço funcionar, que só tratam os dados para isso. A hospedagem do servidor, do banco e dos arquivos é de um provedor de nuvem (hoje o Railway, com servidores nos Estados Unidos), o que é uma transferência internacional de dados. Se a administração configurar o envio de e-mail, o provedor de e-mail recebe o endereço e a mensagem de recuperação de senha. Se configurar a inteligência artificial, as perguntas feitas a ela e os trechos de livros usados como contexto vão ao provedor da IA para gerar a resposta. O que é do mestre nunca é mostrado aos jogadores, e o jogador só vê o que o mestre liberou.

                Apoio pelo Pix ou por plataforma de apoio: o pagamento acontece fora do Grimório, no seu banco ou na plataforma, que tem a própria política de privacidade. Quem recebe vê o nome que o banco ou a plataforma informa, usa só para registrar o apoio e não o liga à sua conta. O nome de quem apoia só aparece na lista de apoiadores da página Sobre se a pessoa autorizar, e sai dela quando pedir.

                Por quanto tempo: enquanto a sua conta existir. Quando você pede a remoção, os dados da conta são apagados; o que faz parte de campanhas de outras pessoas é tratado caso a caso, para não desmontar a mesa delas.

                Seus direitos (art. 18 da LGPD): confirmar se tratamos seus dados, ter acesso a eles, corrigir (o nome e o e-mail mudam em Configurações › Conta), pedir uma cópia, a anonimização ou a remoção, saber com quem eles são compartilhados e reclamar à Autoridade Nacional de Proteção de Dados (ANPD). Para qualquer pedido, use Configurações › Suporte; quem não consegue entrar na conta pode pedir a quem mestra a sua mesa que encaminhe.

                Crianças e adolescentes: quem tem menos de 18 anos deve usar o Grimório com o conhecimento do seu responsável, e menores de 12 anos só com o consentimento dele.

                Mudanças: se esta política mudar de forma importante, o Grimório avisa antes de a mudança valer.""",
            TERMOS, """
                O Grimório é um painel para mesas de RPG. Ao criar a conta e usar o Grimório você concorda com estes termos e com a política de privacidade.

                Conta: o login e a senha são seus; não os compartilhe. Quem tem menos de 18 anos usa com o conhecimento do seu responsável.

                Conteúdo: você é responsável pelo que envia (textos, imagens, PDFs, áudios). Envie só o que você tem direito de usar, como livros que você comprou ou material que você criou. Livros e materiais ficam visíveis apenas para as pessoas da campanha, como decidir quem mestra, e nunca ficam públicos.

                Direitos autorais: se você é titular de direitos sobre algum material e acha que ele está no Grimório sem autorização, avise pela página de suporte ou a quem administra. O material é retirado enquanto o caso é avaliado.

                Convivência: respeite as pessoas da mesa. Quem administra pode desativar contas que abusem do serviço, de outras pessoas ou destes termos.

                Serviço: o Grimório é oferecido como está, sem garantia de funcionar sem interrupção. Guarde cópia do que for importante (o mestre pode exportar a campanha em pacote).

                Apoio: contribuições pelo Pix ou por plataforma de apoio são doações voluntárias para manter o serviço. Não compram recurso, espaço nem prioridade, e o Grimório é o mesmo para quem apoia e para quem não apoia.

                Encerramento: você pode sair de uma campanha a qualquer momento e pedir a remoção da sua conta pelo suporte.

                Mudanças: se estes termos mudarem de forma importante, o Grimório avisa antes de a mudança valer.""",
            APOIADORES, "");

    private final ConfigService config;

    public TextosService(ConfigService config) {
        this.config = config;
    }

    public static boolean conhecido(String chave) { return TITULOS.containsKey(chave); }

    public Map<String, Object> ler(String chave) {
        if (!conhecido(chave)) throw new IllegalArgumentException("texto desconhecido");
        String gravado = config.get(PREFIXO + chave, "");
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("chave", chave);
        r.put("titulo", TITULOS.get(chave));
        r.put("texto", gravado.isBlank() ? PADRAO.get(chave) : gravado);
        r.put("padrao", gravado.isBlank());
        return r;
    }

    /** Grava o texto do administrador; vazio volta ao padrao. */
    public void gravar(String chave, String texto) {
        if (!conhecido(chave)) throw new IllegalArgumentException("texto desconhecido");
        String t = texto == null ? "" : texto.trim();
        if (t.length() > 20000) throw new IllegalArgumentException("texto longo demais (máximo de 20 mil caracteres)");
        config.set(PREFIXO + chave, t);
    }
}
